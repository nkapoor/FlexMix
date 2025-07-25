import { type Video, type InsertVideo, type Workout, type InsertWorkout, type WorkoutClip, type InsertWorkoutClip, type WorkoutWithClips, videos, workouts, workoutClips } from "@shared/schema";
import { db } from "./db";
import { eq, sql } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // Video operations
  getVideo(id: string): Promise<Video | undefined>;
  getVideoByYoutubeId(youtubeId: string): Promise<Video | undefined>;
  getAllVideos(): Promise<Video[]>;
  createVideo(video: InsertVideo): Promise<Video>;
  deleteVideo(id: string): Promise<boolean>;

  // Workout operations
  getWorkout(id: string): Promise<Workout | undefined>;
  getWorkoutWithClips(id: string): Promise<WorkoutWithClips | undefined>;
  getAllWorkouts(): Promise<Workout[]>;
  getAllWorkoutsWithClips(): Promise<WorkoutWithClips[]>;
  createWorkout(workout: InsertWorkout): Promise<Workout>;
  updateWorkout(id: string, workout: Partial<Workout>): Promise<Workout | undefined>;
  deleteWorkout(id: string): Promise<boolean>;

  // Workout clip operations
  getWorkoutClips(workoutId: string): Promise<(WorkoutClip & { video: Video })[]>;
  createWorkoutClip(clip: InsertWorkoutClip): Promise<WorkoutClip>;
  updateWorkoutClip(id: string, clip: Partial<WorkoutClip>): Promise<WorkoutClip | undefined>;
  deleteWorkoutClip(id: string): Promise<boolean>;
  deleteWorkoutClips(workoutId: string): Promise<boolean>;

  // Stats operations
  getWorkoutStats(): Promise<{
    totalWorkouts: number;
    totalDuration: string;
    totalClips: number;
    lastActivity: string;
  }>;
}

export class DatabaseStorage implements IStorage {
  // Video operations
  async getVideo(id: string): Promise<Video | undefined> {
    const [video] = await db.select().from(videos).where(eq(videos.id, id));
    return video || undefined;
  }

  async getVideoByYoutubeId(youtubeId: string): Promise<Video | undefined> {
    const [video] = await db.select().from(videos).where(eq(videos.youtubeId, youtubeId));
    return video || undefined;
  }

  async getAllVideos(): Promise<Video[]> {
    return await db.select().from(videos);
  }

  async createVideo(insertVideo: InsertVideo): Promise<Video> {
    const [video] = await db
      .insert(videos)
      .values(insertVideo)
      .returning();
    return video;
  }

  async deleteVideo(id: string): Promise<boolean> {
    const result = await db.delete(videos).where(eq(videos.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Workout operations
  async getWorkout(id: string): Promise<Workout | undefined> {
    const [workout] = await db.select().from(workouts).where(eq(workouts.id, id));
    return workout || undefined;
  }

  async getWorkoutWithClips(id: string): Promise<WorkoutWithClips | undefined> {
    const workout = await this.getWorkout(id);
    if (!workout) return undefined;

    const clips = await this.getWorkoutClips(id);
    return { ...workout, clips };
  }

  async getAllWorkouts(): Promise<Workout[]> {
    return await db.select().from(workouts);
  }

  async getAllWorkoutsWithClips(): Promise<WorkoutWithClips[]> {
    const allWorkouts = await db.select().from(workouts);
    const workoutsWithClips: WorkoutWithClips[] = [];

    for (const workout of allWorkouts) {
      const clips = await this.getWorkoutClips(workout.id);
      workoutsWithClips.push({ ...workout, clips });
    }

    return workoutsWithClips;
  }

  async createWorkout(insertWorkout: InsertWorkout): Promise<Workout> {
    const [workout] = await db
      .insert(workouts)
      .values({ ...insertWorkout, totalDuration: 0 })
      .returning();
    return workout;
  }

  async updateWorkout(id: string, workoutUpdate: Partial<Workout>): Promise<Workout | undefined> {
    const [workout] = await db
      .update(workouts)
      .set(workoutUpdate)
      .where(eq(workouts.id, id))
      .returning();
    return workout || undefined;
  }

  async deleteWorkout(id: string): Promise<boolean> {
    await this.deleteWorkoutClips(id);
    const result = await db.delete(workouts).where(eq(workouts.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Workout clip operations
  async getWorkoutClips(workoutId: string): Promise<(WorkoutClip & { video: Video })[]> {
    const result = await db
      .select({
        id: workoutClips.id,
        workoutId: workoutClips.workoutId,
        videoId: workoutClips.videoId,
        startTime: workoutClips.startTime,
        endTime: workoutClips.endTime,
        order: workoutClips.order,
        video: videos,
      })
      .from(workoutClips)
      .innerJoin(videos, eq(workoutClips.videoId, videos.id))
      .where(eq(workoutClips.workoutId, workoutId))
      .orderBy(workoutClips.order);

    return result;
  }

  async createWorkoutClip(insertClip: InsertWorkoutClip): Promise<WorkoutClip> {
    const [clip] = await db
      .insert(workoutClips)
      .values(insertClip)
      .returning();

    // Update workout total duration
    await this.updateWorkoutDuration(insertClip.workoutId);

    return clip;
  }

  async updateWorkoutClip(id: string, clipUpdate: Partial<WorkoutClip>): Promise<WorkoutClip | undefined> {
    const [clip] = await db
      .update(workoutClips)
      .set(clipUpdate)
      .where(eq(workoutClips.id, id))
      .returning();

    if (clip) {
      await this.updateWorkoutDuration(clip.workoutId);
    }

    return clip || undefined;
  }

  async deleteWorkoutClip(id: string): Promise<boolean> {
    const [clip] = await db.select().from(workoutClips).where(eq(workoutClips.id, id));
    if (!clip) return false;

    const result = await db.delete(workoutClips).where(eq(workoutClips.id, id));
    if (result.rowCount && result.rowCount > 0) {
      await this.updateWorkoutDuration(clip.workoutId);
      return true;
    }
    return false;
  }

  async deleteWorkoutClips(workoutId: string): Promise<boolean> {
    const result = await db.delete(workoutClips).where(eq(workoutClips.workoutId, workoutId));
    return result.rowCount ? result.rowCount >= 0 : true;
  }

  private async updateWorkoutDuration(workoutId: string): Promise<void> {
    const clips = await this.getWorkoutClips(workoutId);
    const totalDuration = clips.reduce((sum, clip) => sum + (clip.endTime - clip.startTime), 0);
    await this.updateWorkout(workoutId, { totalDuration });
  }

  async getWorkoutStats(): Promise<{
    totalWorkouts: number;
    totalDuration: string;
    totalClips: number;
    lastActivity: string;
  }> {
    const allWorkouts = await db.select().from(workouts);
    const totalDurationSeconds = allWorkouts.reduce((sum, workout) => sum + (workout.totalDuration || 0), 0);
    
    const hours = Math.floor(totalDurationSeconds / 3600);
    const minutes = Math.floor((totalDurationSeconds % 3600) / 60);
    const totalDuration = `${hours}h ${minutes}m`;

    const [{ count: clipCount }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(workoutClips);

    return {
      totalWorkouts: allWorkouts.length,
      totalDuration,
      totalClips: Number(clipCount),
      lastActivity: allWorkouts.length > 0 ? "2 days ago" : "Never"
    };
  }
}

export const storage = new DatabaseStorage();
