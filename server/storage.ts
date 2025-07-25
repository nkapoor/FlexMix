import { type Video, type InsertVideo, type Workout, type InsertWorkout, type WorkoutClip, type InsertWorkoutClip, type WorkoutWithClips } from "@shared/schema";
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

export class MemStorage implements IStorage {
  private videos: Map<string, Video>;
  private workouts: Map<string, Workout>;
  private workoutClips: Map<string, WorkoutClip>;

  constructor() {
    this.videos = new Map();
    this.workouts = new Map();
    this.workoutClips = new Map();
  }

  // Video operations
  async getVideo(id: string): Promise<Video | undefined> {
    return this.videos.get(id);
  }

  async getVideoByYoutubeId(youtubeId: string): Promise<Video | undefined> {
    return Array.from(this.videos.values()).find(video => video.youtubeId === youtubeId);
  }

  async getAllVideos(): Promise<Video[]> {
    return Array.from(this.videos.values());
  }

  async createVideo(insertVideo: InsertVideo): Promise<Video> {
    const id = randomUUID();
    const video: Video = { ...insertVideo, id };
    this.videos.set(id, video);
    return video;
  }

  async deleteVideo(id: string): Promise<boolean> {
    return this.videos.delete(id);
  }

  // Workout operations
  async getWorkout(id: string): Promise<Workout | undefined> {
    return this.workouts.get(id);
  }

  async getWorkoutWithClips(id: string): Promise<WorkoutWithClips | undefined> {
    const workout = this.workouts.get(id);
    if (!workout) return undefined;

    const clips = await this.getWorkoutClips(id);
    return { ...workout, clips };
  }

  async getAllWorkouts(): Promise<Workout[]> {
    return Array.from(this.workouts.values());
  }

  async getAllWorkoutsWithClips(): Promise<WorkoutWithClips[]> {
    const workouts = Array.from(this.workouts.values());
    const workoutsWithClips: WorkoutWithClips[] = [];

    for (const workout of workouts) {
      const clips = await this.getWorkoutClips(workout.id);
      workoutsWithClips.push({ ...workout, clips });
    }

    return workoutsWithClips;
  }

  async createWorkout(insertWorkout: InsertWorkout): Promise<Workout> {
    const id = randomUUID();
    const workout: Workout = { ...insertWorkout, id, totalDuration: 0 };
    this.workouts.set(id, workout);
    return workout;
  }

  async updateWorkout(id: string, workoutUpdate: Partial<Workout>): Promise<Workout | undefined> {
    const workout = this.workouts.get(id);
    if (!workout) return undefined;

    const updatedWorkout = { ...workout, ...workoutUpdate };
    this.workouts.set(id, updatedWorkout);
    return updatedWorkout;
  }

  async deleteWorkout(id: string): Promise<boolean> {
    await this.deleteWorkoutClips(id);
    return this.workouts.delete(id);
  }

  // Workout clip operations
  async getWorkoutClips(workoutId: string): Promise<(WorkoutClip & { video: Video })[]> {
    const clips = Array.from(this.workoutClips.values())
      .filter(clip => clip.workoutId === workoutId)
      .sort((a, b) => a.order - b.order);

    const clipsWithVideos: (WorkoutClip & { video: Video })[] = [];
    for (const clip of clips) {
      const video = this.videos.get(clip.videoId);
      if (video) {
        clipsWithVideos.push({ ...clip, video });
      }
    }

    return clipsWithVideos;
  }

  async createWorkoutClip(insertClip: InsertWorkoutClip): Promise<WorkoutClip> {
    const id = randomUUID();
    const clip: WorkoutClip = { ...insertClip, id };
    this.workoutClips.set(id, clip);

    // Update workout total duration
    await this.updateWorkoutDuration(insertClip.workoutId);

    return clip;
  }

  async updateWorkoutClip(id: string, clipUpdate: Partial<WorkoutClip>): Promise<WorkoutClip | undefined> {
    const clip = this.workoutClips.get(id);
    if (!clip) return undefined;

    const updatedClip = { ...clip, ...clipUpdate };
    this.workoutClips.set(id, updatedClip);

    // Update workout total duration
    await this.updateWorkoutDuration(clip.workoutId);

    return updatedClip;
  }

  async deleteWorkoutClip(id: string): Promise<boolean> {
    const clip = this.workoutClips.get(id);
    if (!clip) return false;

    const deleted = this.workoutClips.delete(id);
    if (deleted) {
      await this.updateWorkoutDuration(clip.workoutId);
    }
    return deleted;
  }

  async deleteWorkoutClips(workoutId: string): Promise<boolean> {
    const clips = Array.from(this.workoutClips.values()).filter(clip => clip.workoutId === workoutId);
    for (const clip of clips) {
      this.workoutClips.delete(clip.id);
    }
    return true;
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
    const workouts = Array.from(this.workouts.values());
    const totalDurationSeconds = workouts.reduce((sum, workout) => sum + (workout.totalDuration || 0), 0);
    
    const hours = Math.floor(totalDurationSeconds / 3600);
    const minutes = Math.floor((totalDurationSeconds % 3600) / 60);
    const totalDuration = `${hours}h ${minutes}m`;

    return {
      totalWorkouts: workouts.length,
      totalDuration,
      totalClips: this.workoutClips.size,
      lastActivity: workouts.length > 0 ? "2 days ago" : "Never"
    };
  }
}

export const storage = new MemStorage();
