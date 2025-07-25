import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./auth";
import { insertVideoSchema, insertWorkoutSchema, insertWorkoutClipSchema } from "@shared/schema";
import { z } from "zod";

const youtubeUrlSchema = z.object({
  url: z.string().url()
});

function extractYouTubeId(url: string): string | null {
  const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
  const match = url.match(regex);
  return match ? match[1] : null;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication
  await setupAuth(app);
  // Video routes
  app.get("/api/videos", isAuthenticated, async (req: any, res) => {
    try {
      const videos = await storage.getAllVideos(req.user.id);
      res.json(videos);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch videos" });
    }
  });

  app.post("/api/videos", isAuthenticated, async (req: any, res) => {
    try {
      const { url } = youtubeUrlSchema.parse(req.body);
      const youtubeId = extractYouTubeId(url);
      
      if (!youtubeId) {
        return res.status(400).json({ message: "Invalid YouTube URL" });
      }

      // Check if video already exists for this user
      const existing = await storage.getVideoByYoutubeId(youtubeId, req.user.id);
      if (existing) {
        return res.status(409).json({ message: "Video already exists in library" });
      }

      // For now, create with basic info - in real app would fetch from YouTube API
      const videoData = {
        youtubeId,
        title: `Video ${youtubeId}`,
        channel: "Unknown Channel",
        duration: 600, // 10 minutes default
        thumbnailUrl: `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`
      };

      const video = await storage.createVideo(videoData, req.user.id);
      res.status(201).json(video);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid request data" });
      }
      res.status(500).json({ message: "Failed to add video" });
    }
  });

  app.delete("/api/videos/:id", isAuthenticated, async (req: any, res) => {
    try {
      const deleted = await storage.deleteVideo(req.params.id, req.user.id);
      if (!deleted) {
        return res.status(404).json({ message: "Video not found" });
      }
      res.json({ message: "Video deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete video" });
    }
  });

  // Workout routes
  app.get("/api/workouts", isAuthenticated, async (req: any, res) => {
    try {
      const workouts = await storage.getAllWorkoutsWithClips(req.user.id);
      res.json(workouts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch workouts" });
    }
  });

  app.get("/api/workouts/:id", isAuthenticated, async (req: any, res) => {
    try {
      const workout = await storage.getWorkoutWithClips(req.params.id, req.user.id);
      if (!workout) {
        return res.status(404).json({ message: "Workout not found" });
      }
      res.json(workout);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch workout" });
    }
  });

  app.post("/api/workouts", isAuthenticated, async (req: any, res) => {
    try {
      const workoutData = insertWorkoutSchema.parse(req.body);
      const workout = await storage.createWorkout(workoutData, req.user.id);
      res.status(201).json(workout);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid workout data" });
      }
      res.status(500).json({ message: "Failed to create workout" });
    }
  });

  app.put("/api/workouts/:id", isAuthenticated, async (req: any, res) => {
    try {
      const workoutData = insertWorkoutSchema.partial().parse(req.body);
      const workout = await storage.updateWorkout(req.params.id, workoutData, req.user.id);
      if (!workout) {
        return res.status(404).json({ message: "Workout not found" });
      }
      res.json(workout);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid workout data" });
      }
      res.status(500).json({ message: "Failed to update workout" });
    }
  });

  app.delete("/api/workouts/:id", isAuthenticated, async (req: any, res) => {
    try {
      const deleted = await storage.deleteWorkout(req.params.id, req.user.id);
      if (!deleted) {
        return res.status(404).json({ message: "Workout not found" });
      }
      res.json({ message: "Workout deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete workout" });
    }
  });

  // Workout clip routes
  app.get("/api/workouts/:workoutId/clips", isAuthenticated, async (req: any, res) => {
    try {
      const clips = await storage.getWorkoutClips(req.params.workoutId, req.user.id);
      res.json(clips);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch workout clips" });
    }
  });

  app.post("/api/workouts/:workoutId/clips", isAuthenticated, async (req: any, res) => {
    try {
      const clipData = insertWorkoutClipSchema.parse({
        ...req.body,
        workoutId: req.params.workoutId
      });
      const clip = await storage.createWorkoutClip(clipData, req.user.id);
      res.status(201).json(clip);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid clip data" });
      }
      res.status(500).json({ message: "Failed to add clip to workout" });
    }
  });

  app.delete("/api/workout-clips/:id", isAuthenticated, async (req: any, res) => {
    try {
      const deleted = await storage.deleteWorkoutClip(req.params.id, req.user.id);
      if (!deleted) {
        return res.status(404).json({ message: "Workout clip not found" });
      }
      res.json({ message: "Workout clip deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete workout clip" });
    }
  });

  // Stats route
  app.get("/api/stats", isAuthenticated, async (req: any, res) => {
    try {
      const stats = await storage.getWorkoutStats(req.user.id);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
