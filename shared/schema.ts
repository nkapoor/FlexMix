import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const videos = pgTable("videos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  youtubeId: text("youtube_id").notNull().unique(),
  title: text("title").notNull(),
  channel: text("channel").notNull(),
  duration: integer("duration").notNull(), // in seconds
  thumbnailUrl: text("thumbnail_url"),
});

export const workouts = pgTable("workouts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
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
});

export const insertWorkoutSchema = createInsertSchema(workouts).omit({
  id: true,
  totalDuration: true,
});

export const insertWorkoutClipSchema = createInsertSchema(workoutClips).omit({
  id: true,
});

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
export const videosRelations = relations(videos, ({ many }) => ({
  workoutClips: many(workoutClips),
}));

export const workoutsRelations = relations(workouts, ({ many }) => ({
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
