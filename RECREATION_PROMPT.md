# WorkoutCurator Application - Complete Recreation Prompt

Create a comprehensive personal workout curation application that allows users to create custom fitness routines by combining clips from YouTube workout videos and YouTube Shorts. This is a full-stack application with multi-user authentication and persistent data storage.

## 🎯 Application Overview

WorkoutCurator enables fitness enthusiasts to:
- Build personal video libraries from YouTube videos and Shorts
- Create custom workout routines by selecting time segments from videos
- Play structured workouts with seamless clip transitions
- Manage multiple workouts with comprehensive CRUD operations
- Track workout statistics and personal fitness data

## 🏗️ Technical Architecture

### Stack Requirements
- **Frontend**: React 18 with TypeScript, Vite build tool
- **Backend**: Node.js with Express.js and TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: Dual system (Email/Password + Google OAuth)
- **UI Framework**: Radix UI components with shadcn/ui and Tailwind CSS
- **State Management**: TanStack Query (React Query) for server state
- **Form Handling**: React Hook Form with Zod validation
- **Routing**: Wouter for lightweight client-side routing

### Project Structure
```
/
├── client/src/
│   ├── components/
│   ├── pages/
│   ├── hooks/
│   ├── lib/
│   └── App.tsx
├── server/
│   ├── index.ts
│   ├── routes.ts
│   ├── storage.ts
│   ├── auth.ts
│   └── db.ts
├── shared/
│   └── schema.ts
└── package.json
```

## 🗄️ Database Schema

Create these PostgreSQL tables with Drizzle ORM:

### Users Table
```typescript
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique().notNull(),
  passwordHash: varchar("password_hash"), // null for OAuth users
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  googleId: varchar("google_id").unique(), // for Google OAuth
  emailVerified: timestamp("email_verified"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
```

### Videos Table
```typescript
export const videos = pgTable("videos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  youtubeId: text("youtube_id").notNull(),
  title: text("title").notNull(),
  channel: text("channel").notNull(),
  duration: integer("duration").notNull(), // in seconds
  thumbnailUrl: text("thumbnail_url"),
  isShorts: boolean("is_shorts").default(false), // YouTube Shorts flag
});
```

### Workouts Table
```typescript
export const workouts = pgTable("workouts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  category: text("category").notNull(), // "cardio", "strength", "yoga", "hiit", "flexibility"
  difficulty: text("difficulty").notNull(), // "beginner", "intermediate", "advanced"
  totalDuration: integer("total_duration").default(0), // in seconds
});
```

### Workout Clips Table
```typescript
export const workoutClips = pgTable("workout_clips", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  workoutId: varchar("workout_id").notNull().references(() => workouts.id, { onDelete: "cascade" }),
  videoId: varchar("video_id").notNull().references(() => videos.id, { onDelete: "cascade" }),
  startTime: integer("start_time").notNull(), // in seconds
  endTime: integer("end_time").notNull(), // in seconds
  order: integer("order").notNull(), // sequence order in workout
});
```

### Sessions Table (for authentication)
```typescript
export const sessions = pgTable("sessions", {
  sid: varchar("sid").primaryKey(),
  sess: json("sess").notNull(),
  expire: timestamp("expire").notNull(),
}, (table) => [index("IDX_session_expire").on(table.expire)]);
```

## 🔐 Authentication System

Implement dual authentication supporting both traditional email/password and Google OAuth:

### Email/Password Authentication
- User registration with email verification
- Secure password hashing with bcryptjs
- Session-based authentication with PostgreSQL storage
- Login/logout functionality

### Google OAuth Integration
- OAuth 2.0 flow with Google Identity Platform
- Automatic user profile creation from Google data
- Profile image import from Google accounts
- Seamless switching between auth methods

### Session Management
- Express sessions with PostgreSQL store using connect-pg-simple
- Secure session cookies with proper security headers
- Session timeout and renewal handling
- Cross-tab authentication state synchronization

## 🎥 YouTube Integration Features

### Video Management
- **URL Support**: Regular YouTube videos, YouTube Shorts, mobile URLs, YouTube Music
- **YouTube Shorts Detection**: Automatic detection and special handling for Shorts
- **Visual Indicators**: Red "SHORTS" badges on thumbnails for easy identification
- **Metadata Extraction**: Video ID extraction from various YouTube URL formats
- **Thumbnail Integration**: Automatic thumbnail fetching from YouTube CDN
- **Duplicate Prevention**: Check for existing videos before adding to library

### Supported URL Patterns
```javascript
const patterns = [
  // Regular YouTube URLs
  /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/,
  // YouTube Shorts URLs
  /youtube\.com\/shorts\/([^"&?\/\s]{11})/,
  // Mobile YouTube URLs
  /m\.youtube\.com\/watch\?v=([^"&?\/\s]{11})/,
  // YouTube Music URLs
  /music\.youtube\.com\/watch\?v=([^"&?\/\s]{11})/
];
```

## 🏋️ Core Application Features

### 1. Dashboard Page
**Location**: Main landing page for authenticated users

**Features**:
- **Statistics Cards**: Total workouts, total duration, total clips, last activity
- **Workout Grid**: Visual cards showing all user workouts
- **Search and Filter**: Real-time search by name/description, filter by category
- **Workout Actions**: Start workout, edit workout, delete workout
- **Category Icons**: Visual icons for different workout categories (HIIT, Yoga, Strength, Cardio)
- **Progress Indicators**: Visual difficulty badges and duration displays

**UI Components**:
- Search input with live filtering
- Category dropdown filter (All, Cardio, Strength, Yoga, HIIT, Flexibility)
- Workout cards with thumbnails, metadata, and action buttons
- Stats dashboard with icon-based metrics
- Responsive grid layout for different screen sizes

### 2. Video Library Page
**Location**: `/library` route

**Features**:
- **Add Videos**: YouTube URL input with validation and duplicate checking
- **Video Grid**: Thumbnail view of all user videos
- **YouTube Shorts Support**: Special handling and visual indicators for Shorts
- **Video Actions**: Play video, remove from library
- **Visual Indicators**: "SHORTS" badges, play icons, duration displays
- **Search and Sort**: Find videos by title or channel

**UI Components**:
- Add video modal with URL input and validation
- Video grid with hover effects and action buttons
- Confirmation dialogs for destructive actions
- Loading states and error handling

### 3. Workout Creation System
**Features**:
- **Workout Metadata**: Name, description, category, difficulty level
- **Clip Management**: Add multiple video clips with precise timing
- **Time Selection**: Start and end time inputs for each clip
- **Clip Ordering**: Drag-and-drop or manual ordering of workout segments
- **Duration Calculation**: Automatic total workout duration calculation
- **Form Validation**: Comprehensive validation with Zod schemas

**Modal Components**:
- Create workout modal with multi-step form
- Edit workout modal with full CRUD operations
- Video selection dropdowns
- Time input controls with validation

### 4. Workout Editing System
**Features**:
- **Full Edit Capability**: Modify all workout properties
- **Clip Management**: Add, remove, reorder clips within existing workouts
- **Real-time Updates**: Live duration calculation as clips are modified
- **Video Selection**: Dropdown menus populated with user's video library
- **Form Persistence**: Save partial edits and handle validation errors

**UI Components**:
- Comprehensive edit modal matching create workflow
- Dynamic clip addition/removal
- Video preview information
- Validation feedback and error handling

### 5. Workout Player
**Features**:
- **Full-Screen Player**: Immersive workout experience
- **Seamless Transitions**: Automatic progression between clips
- **Playback Controls**: Play, pause, stop, seek functionality
- **Progress Tracking**: Current clip, elapsed time, remaining time
- **YouTube Integration**: Embedded YouTube player with custom controls
- **Clip Navigation**: Skip to next/previous clip manually

**Player Components**:
- YouTube player integration with react-youtube
- Custom control overlay
- Progress bars and time displays
- Clip transition handling
- Error handling for unavailable videos

## 🎨 UI/UX Design System

### Color Scheme
- **Primary**: Blue (#3b82f6)
- **Background**: Dark theme with gray gradients
- **Cards**: Dark gray (#374151) with subtle borders
- **Text**: White primary, gray secondary
- **Accents**: Category-specific colors (Green for Yoga, Red for Strength, Orange for Cardio)

### Component Library
Use shadcn/ui components with Radix UI primitives:
- **Forms**: Input, Textarea, Select, Button with proper validation states
- **Layout**: Dialog, Sheet, Popover, Dropdown Menu
- **Navigation**: Command palette, breadcrumbs
- **Feedback**: Toast notifications, loading spinners, progress bars
- **Data Display**: Tables, cards, badges, avatars

### Responsive Design
- **Mobile First**: Progressive enhancement for larger screens
- **Breakpoints**: sm (640px), md (768px), lg (1024px), xl (1280px)
- **Grid Layouts**: CSS Grid and Flexbox for complex layouts
- **Touch Targets**: Minimum 44px touch targets for mobile
- **Typography**: Responsive font sizing with Tailwind typography plugin

## 🔧 Backend API Design

### Authentication Endpoints
```
POST /api/auth/register - User registration
POST /api/auth/login - Email/password login
POST /api/auth/logout - User logout
GET /api/auth/user - Get current user
GET /api/auth/google - Initiate Google OAuth
GET /api/auth/google/callback - Handle OAuth callback
```

### Video Management Endpoints
```
GET /api/videos - Get user's video library
POST /api/videos - Add video from YouTube URL
DELETE /api/videos/:id - Remove video from library
```

### Workout Management Endpoints
```
GET /api/workouts - Get user's workouts with clips
GET /api/workouts/:id - Get specific workout with clips
POST /api/workouts - Create new workout
PUT /api/workouts/:id - Update workout and clips
DELETE /api/workouts/:id - Delete workout and all clips
```

### Statistics Endpoints
```
GET /api/stats - Get user workout statistics
```

### Request/Response Examples

**Add Video Request**:
```json
{
  "url": "https://youtube.com/shorts/abcd1234567"
}
```

**Create Workout Request**:
```json
{
  "name": "Morning HIIT",
  "description": "High intensity morning routine",
  "category": "hiit",
  "difficulty": "intermediate",
  "clips": [
    {
      "videoId": "uuid-1",
      "startTime": 30,
      "endTime": 90,
      "order": 0
    },
    {
      "videoId": "uuid-2", 
      "startTime": 0,
      "endTime": 60,
      "order": 1
    }
  ]
}
```

## 📱 Frontend Implementation Details

### State Management
Use TanStack Query for all server state:
- **Caching**: Automatic caching with smart invalidation
- **Background Updates**: Stale-while-revalidate pattern
- **Optimistic Updates**: Immediate UI updates with rollback on error
- **Loading States**: Consistent loading and error handling

### Form Handling
React Hook Form with Zod validation:
- **Schema Validation**: Type-safe forms with runtime validation
- **Error Handling**: Field-level and form-level error display
- **Form State**: Dirty state tracking and unsaved changes warnings
- **Accessibility**: Proper ARIA labels and error associations

### Routing Strategy
Wouter for lightweight routing:
- **Protected Routes**: Authentication-based route protection
- **Nested Layouts**: Shared layouts with route-specific content
- **URL State**: Search params for filters and pagination
- **Navigation Guards**: Prevent navigation with unsaved changes

## 🚀 Development Setup

### Environment Variables
```env
DATABASE_URL=postgresql://user:pass@host:port/db
SESSION_SECRET=your-session-secret
GOOGLE_CLIENT_ID=your-google-oauth-client-id
GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
```

### Package Dependencies
```json
{
  "dependencies": {
    "@hookform/resolvers": "latest",
    "@neondatabase/serverless": "latest",
    "@radix-ui/react-*": "latest",
    "@tanstack/react-query": "latest",
    "bcryptjs": "latest",
    "connect-pg-simple": "latest",
    "drizzle-orm": "latest",
    "drizzle-zod": "latest",
    "express": "latest",
    "express-session": "latest",
    "google-auth-library": "latest",
    "lucide-react": "latest",
    "react": "^18.0.0",
    "react-dom": "^18.0.0",
    "react-hook-form": "latest",
    "react-youtube": "latest",
    "tailwindcss": "latest",
    "typescript": "latest",
    "wouter": "latest",
    "zod": "latest"
  }
}
```

### Build Scripts
```json
{
  "scripts": {
    "dev": "NODE_ENV=development tsx server/index.ts",
    "build": "vite build && tsc server/index.ts --outDir dist",
    "start": "NODE_ENV=production node dist/index.js",
    "db:push": "drizzle-kit push",
    "db:migrate": "drizzle-kit migrate"
  }
}
```

## 🎯 Key Features Implementation Notes

### YouTube Shorts Handling
- **Detection**: Check URL patterns for `/shorts/` path
- **Visual Indicators**: Red "SHORTS" badge overlay on thumbnails
- **Duration Defaults**: Default to 60 seconds for Shorts vs 600 for regular videos
- **Player Behavior**: Same player component but different default controls

### Workout Duration Calculation
```typescript
const calculateWorkoutDuration = (clips: WorkoutClip[]): number => {
  return clips.reduce((total, clip) => {
    return total + (clip.endTime - clip.startTime);
  }, 0);
};
```

### Real-time Search and Filtering
```typescript
const filteredWorkouts = workouts.filter(workout => {
  const matchesSearch = workout.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       workout.description?.toLowerCase().includes(searchTerm.toLowerCase());
  const matchesCategory = categoryFilter === "all" || 
                         workout.category.toLowerCase() === categoryFilter.toLowerCase();
  return matchesSearch && matchesCategory;
});
```

### Error Handling Strategy
- **Form Validation**: Zod schemas with custom error messages
- **API Errors**: Structured error responses with status codes
- **User Feedback**: Toast notifications for success/error states
- **Fallback UI**: Graceful degradation for failed operations
- **Loading States**: Skeleton components and spinners

## 🔒 Security Considerations

### Authentication Security
- **Password Hashing**: bcryptjs with proper salt rounds
- **Session Security**: HttpOnly cookies with CSRF protection
- **OAuth Security**: Proper state validation and token handling
- **Rate Limiting**: Prevent brute force attacks on auth endpoints

### Data Security
- **SQL Injection**: Parameterized queries with Drizzle ORM
- **XSS Prevention**: Input sanitization and CSP headers
- **Data Validation**: Server-side validation for all inputs
- **User Isolation**: Strict user-based data access controls

## 📊 Testing Strategy

### Unit Testing
- **Form Validation**: Test Zod schemas and validation logic
- **Utility Functions**: YouTube URL parsing and time calculations
- **Component Logic**: React component behavior and state management

### Integration Testing
- **API Endpoints**: Test all CRUD operations with test database
- **Authentication Flow**: Complete auth workflows including OAuth
- **Database Operations**: Test complex queries and transactions

### E2E Testing
- **User Journeys**: Complete workflows from registration to workout creation
- **Cross-browser**: Ensure compatibility across major browsers
- **Mobile Testing**: Touch interactions and responsive design

## 🚀 Deployment Considerations

### Production Environment
- **Database**: PostgreSQL with connection pooling
- **File Storage**: Static assets served from CDN
- **Session Storage**: Redis for production session management
- **Environment Secrets**: Secure secret management
- **HTTPS**: SSL certificates and secure headers

### Performance Optimization
- **Code Splitting**: Lazy loading for route components
- **Image Optimization**: Responsive images with proper sizing
- **Caching**: Browser and server-side caching strategies
- **Bundle Analysis**: Monitor and optimize bundle sizes

## 🎨 Visual Design Requirements

### Landing Page (Unauthenticated)
- Hero section with app description and benefits
- Feature highlights with screenshots
- Call-to-action buttons for registration and login
- Social proof and testimonials if available

### Authentication Pages
- Clean, minimal design with clear form layouts
- Social login buttons prominently displayed
- Error handling with inline validation feedback
- Responsive design for mobile and desktop

### Dashboard Layout
- Sidebar navigation with clear sections
- Header with user profile and logout option
- Main content area with statistics and workout grid
- Quick action buttons for common tasks

### Workout Player
- Full-screen immersive experience
- Minimal UI during playback with hidden controls
- Progress indicators and time remaining
- Easy access to pause/stop and clip navigation

Remember to implement proper loading states, error boundaries, and accessibility features throughout the application. The final product should be a professional-grade fitness application that rivals commercial workout platforms.

## 🎯 Success Criteria

The completed application should allow a user to:
1. ✅ Register/login with email or Google OAuth
2. ✅ Add YouTube videos and Shorts to personal library
3. ✅ Create workouts by combining video clips with timing
4. ✅ Edit existing workouts with full CRUD operations
5. ✅ Play workouts with seamless clip transitions
6. ✅ Search and filter workouts by category
7. ✅ View personal fitness statistics and progress
8. ✅ Experience responsive design across all devices
9. ✅ Handle errors gracefully with user-friendly feedback
10. ✅ Maintain data persistence and user session state

This prompt should create a fully functional WorkoutCurator application matching the original implementation with all features and functionality intact.