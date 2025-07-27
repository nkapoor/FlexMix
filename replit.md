# WorkoutCurator Application

## Overview

WorkoutCurator is a full-stack web application that allows users to create custom workout routines by combining clips from YouTube videos. Users can build their own workout library by adding YouTube videos and then creating structured workouts by selecting specific time segments from those videos. The application features a workout player that can play these custom workout sequences seamlessly.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized production builds
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management
- **UI Framework**: Radix UI components with shadcn/ui styling system
- **Styling**: Tailwind CSS with CSS variables for theming
- **Form Handling**: React Hook Form with Zod validation
- **Authentication**: Custom session-based authentication with PostgreSQL storage

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ES modules
- **API Pattern**: RESTful API with JSON responses
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Database**: PostgreSQL (configured for Neon Database)
- **Session Management**: Express sessions with PostgreSQL store
- **Authentication**: Simple name-based authentication without OAuth complexity
- **Development**: Hot reloading with tsx and Vite middleware integration

### Project Structure
- **Monorepo Layout**: Single repository with separate client, server, and shared directories
- **Shared Code**: Common types and schemas in `/shared` directory
- **Type Safety**: End-to-end TypeScript with shared interfaces

## Key Components

### Data Models
- **Users**: User accounts with basic profile information (ID, name, email, profile image)
- **Videos**: YouTube video metadata (ID, title, channel, duration, thumbnail) - user-specific
- **Workouts**: Custom workout routines with metadata (name, description, category, difficulty) - user-specific
- **Workout Clips**: Time-segmented clips from videos that make up workouts
- **Sessions**: User session storage for authentication persistence

### Frontend Components
- **Layout**: Navigation header with routing between workouts and video library
- **Dashboard**: Main workout listing with search, filtering, and workout launching
- **Library**: Video management interface for adding/removing YouTube videos
- **Workout Player**: Full-screen YouTube video player with custom controls for workout sequences
- **Modals**: Create workout modal and add video modal with form validation

### Backend Services
- **Storage Layer**: Abstracted storage interface with PostgreSQL database implementation
- **Database**: PostgreSQL with Drizzle ORM for persistent data storage
- **Route Handlers**: RESTful endpoints for videos, workouts, and workout clips
- **YouTube Integration**: URL parsing and video ID extraction utilities

## Data Flow

### Video Management
1. User inputs YouTube URL in add video modal
2. Client validates URL format and extracts video ID
3. Server checks for duplicates and creates video record
4. Video appears in library with thumbnail and metadata

### Workout Creation
1. User fills out workout details (name, category, difficulty)
2. User adds clips by specifying YouTube URLs and time ranges
3. Client validates time formats and video URLs
4. Server creates workout with associated clips
5. Total duration is calculated from clip segments

### Workout Playback
1. User selects workout from dashboard
2. Workout player fetches workout with clips
3. YouTube player loads first video at specified start time
4. Player automatically transitions between clips in sequence
5. Progress tracking shows elapsed time and current clip

## External Dependencies

### Frontend Dependencies
- **UI Components**: Comprehensive Radix UI component library
- **YouTube Integration**: react-youtube for embedded video playback
- **Form Management**: React Hook Form with Zod resolvers
- **Date Handling**: date-fns for time formatting utilities
- **Icons**: Lucide React for consistent iconography

### Backend Dependencies
- **Database**: @neondatabase/serverless for PostgreSQL connection
- **ORM**: Drizzle ORM with Zod integration for type safety
- **Session Management**: connect-pg-simple for PostgreSQL session storage
- **Development Tools**: tsx for TypeScript execution, esbuild for production builds

### Development Dependencies
- **Replit Integration**: Custom Vite plugins for Replit development environment
- **Code Quality**: TypeScript strict mode with comprehensive type checking

## Deployment Strategy

### Development Environment
- **Hot Reloading**: Vite dev server with HMR for frontend changes
- **Backend Reloading**: tsx watch mode for automatic server restarts
- **Database Migrations**: Drizzle Kit for schema management with `db:push` command
- **Environment Variables**: DATABASE_URL required for PostgreSQL connection

### Production Build
- **Frontend**: Vite production build with optimized assets
- **Backend**: esbuild bundling for Node.js deployment
- **Static Assets**: Served from Express with Vite-built client files
- **Database**: PostgreSQL with Drizzle ORM for production data persistence

### Build Commands
- `npm run dev`: Development server with hot reloading
- `npm run build`: Production build for both client and server
- `npm start`: Production server startup
- `npm run db:push`: Database schema synchronization

The application is designed with a clear separation between development and production environments, utilizing modern tooling for efficient development workflows while maintaining production-ready deployment capabilities.

## Recent Updates (January 27, 2025)

✅ **YouTube Shorts Integration Completed**
- Full support for YouTube Shorts URLs and playback
- Visual "SHORTS" badges on video thumbnails
- Proper URL parsing for Shorts vs regular videos
- Correct duration defaults (60s for Shorts, 600s for regular)

✅ **Workout Editing System Implemented**
- Complete edit workout modal with full CRUD operations
- Add/remove clips with video selection dropdowns
- Real-time duration calculation during editing
- Form validation with Zod schemas
- Dropdown menu integration in dashboard for edit access

✅ **Application Stabilization**
- Fixed React TooltipProvider errors and component crashes
- Resolved all LSP diagnostics and type issues
- Added proper error handling and loading states
- Complete authentication system working with both email/password and Google OAuth

✅ **Comprehensive Documentation Created**
- Full recreation prompt documenting entire application architecture
- Complete feature list with implementation details
- Database schema documentation with all relationships
- API endpoint specifications and request/response examples
- UI/UX design system and component specifications

## Current Application Status
The WorkoutCurator application is now fully functional with all major features implemented:
- Multi-user authentication (email/password + Google OAuth)
- YouTube video and Shorts library management
- Custom workout creation with video clip segments
- Full workout editing capabilities
- Immersive workout player with seamless transitions
- Responsive dashboard with search and filtering
- Complete CRUD operations for all entities
- PostgreSQL persistence with Drizzle ORM