import { type Video, type InsertVideo, type Workout, type InsertWorkout, type WorkoutClip, type InsertWorkoutClip, type WorkoutWithClips, type User, type UpsertUser, videos, workouts, workoutClips, users } from "@shared/schema";
import { db } from "./db";
import { eq, sql, and } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: Omit<typeof users.$inferInsert, 'id' | 'createdAt' | 'updatedAt'>): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  upsertUserByGoogle(user: { googleId: string; email: string; firstName: string | null; lastName: string | null; profileImageUrl: string | null }): Promise<User>;

  // Video operations
  getVideo(id: string, userId: string): Promise<Video | undefined>;
  getVideoByYoutubeId(youtubeId: string, userId: string): Promise<Video | undefined>;
  getAllVideos(userId: string): Promise<Video[]>;
  createVideo(video: InsertVideo, userId: string): Promise<Video>;
  deleteVideo(id: string, userId: string): Promise<boolean>;

  // Workout operations
  getWorkout(id: string, userId: string): Promise<Workout | undefined>;
  getWorkoutWithClips(id: string, userId: string): Promise<WorkoutWithClips | undefined>;
  getAllWorkouts(userId: string): Promise<Workout[]>;
  getAllWorkoutsWithClips(userId: string): Promise<WorkoutWithClips[]>;
  createWorkout(workout: InsertWorkout, userId: string): Promise<Workout>;
  updateWorkout(id: string, workout: Partial<Workout>, userId: string): Promise<Workout | undefined>;
  deleteWorkout(id: string, userId: string): Promise<boolean>;

  // Workout clip operations
  getWorkoutClips(workoutId: string, userId: string): Promise<(WorkoutClip & { video: Video })[]>;
  createWorkoutClip(clip: InsertWorkoutClip, userId: string): Promise<WorkoutClip>;
  updateWorkoutClip(id: string, clip: Partial<WorkoutClip>, userId: string): Promise<WorkoutClip | undefined>;
  deleteWorkoutClip(id: string, userId: string): Promise<boolean>;
  deleteWorkoutClips(workoutId: string, userId: string): Promise<boolean>;

  // Stats operations
  getWorkoutStats(userId: string): Promise<{
    totalWorkouts: number;
    totalDuration: string;
    totalClips: number;
    lastActivity: string;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(userData: Omit<typeof users.$inferInsert, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          profileImageUrl: userData.profileImageUrl,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async upsertUserByGoogle(userData: { googleId: string; email: string; firstName: string | null; lastName: string | null; profileImageUrl: string | null }): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        googleId: userData.googleId,
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        profileImageUrl: userData.profileImageUrl,
        passwordHash: null,
        emailVerified: new Date(),
      })
      .onConflictDoUpdate({
        target: users.googleId,
        set: {
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          profileImageUrl: userData.profileImageUrl,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Video operations
  async getVideo(id: string, userId: string): Promise<Video | undefined> {
    const [video] = await db.select().from(videos).where(and(eq(videos.id, id), eq(videos.userId, userId)));
    return video || undefined;
  }

  async getVideoByYoutubeId(youtubeId: string, userId: string): Promise<Video | undefined> {
    const [video] = await db.select().from(videos).where(and(eq(videos.youtubeId, youtubeId), eq(videos.userId, userId)));
    return video || undefined;
  }

  async getAllVideos(userId: string): Promise<Video[]> {
    return await db.select().from(videos).where(eq(videos.userId, userId));
  }

  async createVideo(insertVideo: InsertVideo, userId: string): Promise<Video> {
    const [video] = await db
      .insert(videos)
      .values({ ...insertVideo, userId })
      .returning();
    return video;
  }

  async deleteVideo(id: string, userId: string): Promise<boolean> {
    const result = await db.delete(videos).where(and(eq(videos.id, id), eq(videos.userId, userId)));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Workout operations
  async getWorkout(id: string, userId: string): Promise<Workout | undefined> {
    const [workout] = await db.select().from(workouts).where(and(eq(workouts.id, id), eq(workouts.userId, userId)));
    return workout || undefined;
  }

  async getWorkoutWithClips(id: string, userId: string): Promise<WorkoutWithClips | undefined> {
    const workout = await this.getWorkout(id, userId);
    if (!workout) return undefined;

    const clips = await this.getWorkoutClips(id, userId);
    return { ...workout, clips };
  }

  async getAllWorkouts(userId: string): Promise<Workout[]> {
    return await db.select().from(workouts).where(eq(workouts.userId, userId));
  }

  async getAllWorkoutsWithClips(userId: string): Promise<WorkoutWithClips[]> {
    const allWorkouts = await db.select().from(workouts).where(eq(workouts.userId, userId));
    const workoutsWithClips: WorkoutWithClips[] = [];

    for (const workout of allWorkouts) {
      const clips = await this.getWorkoutClips(workout.id, userId);
      workoutsWithClips.push({ ...workout, clips });
    }

    return workoutsWithClips;
  }

  async createWorkout(insertWorkout: InsertWorkout, userId: string): Promise<Workout> {
    const [workout] = await db
      .insert(workouts)
      .values({ ...insertWorkout, userId, totalDuration: 0 })
      .returning();
    return workout;
  }

  async updateWorkout(id: string, workoutUpdate: Partial<Workout>, userId: string): Promise<Workout | undefined> {
    const [workout] = await db
      .update(workouts)
      .set(workoutUpdate)
      .where(and(eq(workouts.id, id), eq(workouts.userId, userId)))
      .returning();
    return workout || undefined;
  }

  async updateWorkoutClips(workoutId: string, clips: Array<{ videoId: string; startTime: number; endTime: number; order: number }>, userId: string): Promise<void> {
    // First verify the workout belongs to the user
    const workout = await this.getWorkout(workoutId, userId);
    if (!workout) {
      throw new Error("Workout not found");
    }

    // Delete existing clips
    await db.delete(workoutClips).where(eq(workoutClips.workoutId, workoutId));

    // Insert new clips
    if (clips.length > 0) {
      await db.insert(workoutClips).values(
        clips.map(clip => ({
          workoutId,
          videoId: clip.videoId,
          startTime: clip.startTime,
          endTime: clip.endTime,
          order: clip.order,
        }))
      );

      // Calculate and update total duration
      const totalDuration = clips.reduce((sum, clip) => sum + (clip.endTime - clip.startTime), 0);
      await db
        .update(workouts)
        .set({ totalDuration })
        .where(eq(workouts.id, workoutId));
    }
  }

  async deleteWorkout(id: string, userId: string): Promise<boolean> {
    await this.deleteWorkoutClips(id, userId);
    const result = await db.delete(workouts).where(and(eq(workouts.id, id), eq(workouts.userId, userId)));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Workout clip operations
  async getWorkoutClips(workoutId: string, userId: string): Promise<(WorkoutClip & { video: Video })[]> {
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
      .innerJoin(workouts, eq(workoutClips.workoutId, workouts.id))
      .where(and(eq(workoutClips.workoutId, workoutId), eq(workouts.userId, userId)))
      .orderBy(workoutClips.order);

    return result;
  }

  async createWorkoutClip(insertClip: InsertWorkoutClip, userId: string): Promise<WorkoutClip> {
    const [clip] = await db
      .insert(workoutClips)
      .values(insertClip)
      .returning();

    // Update workout total duration
    await this.updateWorkoutDuration(insertClip.workoutId, userId);

    return clip;
  }

  async updateWorkoutClip(id: string, clipUpdate: Partial<WorkoutClip>, userId: string): Promise<WorkoutClip | undefined> {
    const [clip] = await db
      .update(workoutClips)
      .set(clipUpdate)
      .where(eq(workoutClips.id, id))
      .returning();

    if (clip) {
      await this.updateWorkoutDuration(clip.workoutId, userId);
    }

    return clip || undefined;
  }

  async deleteWorkoutClip(id: string, userId: string): Promise<boolean> {
    const [clip] = await db.select().from(workoutClips).where(eq(workoutClips.id, id));
    if (!clip) return false;

    const result = await db.delete(workoutClips).where(eq(workoutClips.id, id));
    if (result.rowCount && result.rowCount > 0) {
      await this.updateWorkoutDuration(clip.workoutId, userId);
      return true;
    }
    return false;
  }

  async deleteWorkoutClips(workoutId: string, userId: string): Promise<boolean> {
    const result = await db.delete(workoutClips).where(eq(workoutClips.workoutId, workoutId));
    return result.rowCount ? result.rowCount >= 0 : true;
  }

  private async updateWorkoutDuration(workoutId: string, userId: string): Promise<void> {
    const clips = await this.getWorkoutClips(workoutId, userId);
    const totalDuration = clips.reduce((sum, clip) => sum + (clip.endTime - clip.startTime), 0);
    await this.updateWorkout(workoutId, { totalDuration }, userId);
  }

  async getWorkoutStats(userId: string): Promise<{
    totalWorkouts: number;
    totalDuration: string;
    totalClips: number;
    lastActivity: string;
  }> {
    const allWorkouts = await db.select().from(workouts).where(eq(workouts.userId, userId));
    const totalDurationSeconds = allWorkouts.reduce((sum, workout) => sum + (workout.totalDuration || 0), 0);
    
    const hours = Math.floor(totalDurationSeconds / 3600);
    const minutes = Math.floor((totalDurationSeconds % 3600) / 60);
    const totalDuration = `${hours}h ${minutes}m`;

    const [{ count: clipCount }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(workoutClips)
      .innerJoin(workouts, eq(workoutClips.workoutId, workouts.id))
      .where(eq(workouts.userId, userId));

    return {
      totalWorkouts: allWorkouts.length,
      totalDuration,
      totalClips: Number(clipCount),
      lastActivity: allWorkouts.length > 0 ? "2 days ago" : "Never"
    };
  }
}

export const storage = new DatabaseStorage();
