import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, json, timestamp, index, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for authentication
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: json("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Users table with email/password and Google OAuth support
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

export const workouts = pgTable("workouts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  category: text("category").notNull(),
  difficulty: text("difficulty").notNull(),
  totalDuration: integer("total_duration").default(0), // in seconds
});

export const workoutClips = pgTable("workout_clips", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  workoutId: varchar("workout_id").notNull().references(() => workouts.id, { onDelete: "cascade" }),
  videoId: varchar("video_id").notNull().references(() => videos.id, { onDelete: "cascade" }),
  startTime: integer("start_time").notNull(), // in seconds
  endTime: integer("end_time").notNull(), // in seconds
  order: integer("order").notNull(),
});

export const insertVideoSchema = createInsertSchema(videos).omit({
  id: true,
  userId: true,
});

export const insertWorkoutSchema = createInsertSchema(workouts).omit({
  id: true,
  userId: true,
  totalDuration: true,
});

export const insertWorkoutClipSchema = createInsertSchema(workoutClips).omit({
  id: true,
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

export type Video = typeof videos.$inferSelect;
export type InsertVideo = z.infer<typeof insertVideoSchema>;

export type Workout = typeof workouts.$inferSelect;
export type InsertWorkout = z.infer<typeof insertWorkoutSchema>;

export type WorkoutClip = typeof workoutClips.$inferSelect;
export type InsertWorkoutClip = z.infer<typeof insertWorkoutClipSchema>;

export type WorkoutWithClips = Workout & {
  clips: (WorkoutClip & { video: Video })[];
};

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  videos: many(videos),
  workouts: many(workouts),
}));

export const videosRelations = relations(videos, ({ one, many }) => ({
  user: one(users, {
    fields: [videos.userId],
    references: [users.id],
  }),
  workoutClips: many(workoutClips),
}));

export const workoutsRelations = relations(workouts, ({ one, many }) => ({
  user: one(users, {
    fields: [workouts.userId],
    references: [users.id],
  }),
  clips: many(workoutClips),
}));

export const workoutClipsRelations = relations(workoutClips, ({ one }) => ({
  workout: one(workouts, {
    fields: [workoutClips.workoutId],
    references: [workouts.id],
  }),
  video: one(videos, {
    fields: [workoutClips.videoId],
    references: [videos.id],
  }),
}));
