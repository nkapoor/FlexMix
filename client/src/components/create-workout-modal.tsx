import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { X, Plus } from "lucide-react";
import { z } from "zod";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { apiRequest } from "@/lib/queryClient";
import { parseTimeString } from "@/lib/time-utils";
import { isValidYouTubeUrl, extractYouTubeId } from "@/lib/youtube";
import { useToast } from "@/hooks/use-toast";
import type { Video, WorkoutWithClips } from "@shared/schema";

const createWorkoutSchema = z.object({
  name: z.string().min(1, "Workout name is required"),
  description: z.string().optional(),
  category: z.string().min(1, "Category is required"),
  difficulty: z.string().min(1, "Difficulty is required"),
});

const addClipSchema = z.object({
  videoUrl: z.string().url("Please enter a valid URL"),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
});

type CreateWorkoutForm = z.infer<typeof createWorkoutSchema>;
type AddClipForm = z.infer<typeof addClipSchema>;

interface CreateWorkoutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CreateWorkoutModal({ open, onOpenChange }: CreateWorkoutModalProps) {
  const [clips, setClips] = useState<Array<{ videoId: string; startTime: number; endTime: number; video: Video }>>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<CreateWorkoutForm>({
    resolver: zodResolver(createWorkoutSchema),
    defaultValues: {
      name: "",
      description: "",
      category: "",
      difficulty: "",
    },
  });

  const clipForm = useForm<AddClipForm>({
    resolver: zodResolver(addClipSchema),
    defaultValues: {
      videoUrl: "",
      startTime: "",
      endTime: "",
    },
  });

  const { data: videos = [] } = useQuery<Video[]>({
    queryKey: ["/api/videos"],
  });

  const createWorkoutMutation = useMutation({
    mutationFn: async (data: CreateWorkoutForm) => {
      const response = await apiRequest("POST", "/api/workouts", data);
      return response.json();
    },
    onSuccess: async (workout) => {
      // Add clips to the workout
      for (let i = 0; i < clips.length; i++) {
        const clip = clips[i];
        await apiRequest("POST", `/api/workouts/${workout.id}/clips`, {
          videoId: clip.videoId,
          startTime: clip.startTime,
          endTime: clip.endTime,
          order: i,
        });
      }
      
      queryClient.invalidateQueries({ queryKey: ["/api/workouts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Success",
        description: "Workout created successfully!",
      });
      onOpenChange(false);
      form.reset();
      setClips([]);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create workout. Please try again.",
        variant: "destructive",
      });
    },
  });

  const addVideoMutation = useMutation({
    mutationFn: async (url: string) => {
      const response = await apiRequest("POST", "/api/videos", { url });
      return response.json();
    },
  });

  const onSubmit = (data: CreateWorkoutForm) => {
    createWorkoutMutation.mutate(data);
  };

  const addClip = async (data: AddClipForm) => {
    if (!isValidYouTubeUrl(data.videoUrl)) {
      toast({
        title: "Error", 
        description: "Please enter a valid YouTube URL",
        variant: "destructive",
      });
      return;
    }

    const youtubeId = extractYouTubeId(data.videoUrl);
    if (!youtubeId) return;

    const startTime = parseTimeString(data.startTime);
    const endTime = parseTimeString(data.endTime);

    if (endTime <= startTime) {
      toast({
        title: "Error",
        description: "End time must be after start time",
        variant: "destructive",
      });
      return;
    }

    // Check if video exists in library
    let video = videos.find(v => v.youtubeId === youtubeId);
    
    if (!video) {
      try {
        video = await addVideoMutation.mutateAsync(data.videoUrl);
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to add video to library",
          variant: "destructive",
        });
        return;
      }
    }

    setClips(prev => [...prev, {
      videoId: video!.id,
      startTime,
      endTime,
      video: video!,
    }]);

    clipForm.reset();
  };

  const removeClip = (index: number) => {
    setClips(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-gray-800 border-gray-700">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-white">Create New Workout</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-gray-300">Workout Name</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      className="bg-gray-700 border-gray-600 text-white"
                      placeholder="Enter workout name"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-gray-300">Description</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      className="bg-gray-700 border-gray-600 text-white"
                      placeholder="Describe your workout..."
                      rows={3}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-300">Category</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-gray-700 border-gray-600">
                        <SelectItem value="Cardio">Cardio</SelectItem>
                        <SelectItem value="Strength">Strength</SelectItem>
                        <SelectItem value="Yoga">Yoga</SelectItem>
                        <SelectItem value="HIIT">HIIT</SelectItem>
                        <SelectItem value="Flexibility">Flexibility</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="difficulty"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-300">Difficulty</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                          <SelectValue placeholder="Select difficulty" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-gray-700 border-gray-600">
                        <SelectItem value="Beginner">Beginner</SelectItem>
                        <SelectItem value="Intermediate">Intermediate</SelectItem>
                        <SelectItem value="Advanced">Advanced</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="bg-gray-700 rounded-lg p-4">
              <h3 className="text-lg font-medium text-white mb-3">Add Video Clips</h3>
              
              <Form {...clipForm}>
                <div className="space-y-3">
                  <FormField
                    control={clipForm.control}
                    name="videoUrl"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex space-x-3">
                          <FormControl>
                            <Input
                              {...field}
                              className="flex-1 bg-gray-600 border-gray-500 text-white"
                              placeholder="YouTube video URL"
                            />
                          </FormControl>
                          <Button
                            type="button"
                            onClick={clipForm.handleSubmit(addClip)}
                            className="bg-primary hover:bg-blue-700"
                            disabled={addVideoMutation.isPending}
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Add
                          </Button>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <FormField
                      control={clipForm.control}
                      name="startTime"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              {...field}
                              className="bg-gray-600 border-gray-500 text-white"
                              placeholder="Start time (mm:ss)"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={clipForm.control}
                      name="endTime"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              {...field}
                              className="bg-gray-600 border-gray-500 text-white"
                              placeholder="End time (mm:ss)"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </Form>

              {clips.length > 0 && (
                <div className="mt-4 space-y-2">
                  <h4 className="text-sm font-medium text-gray-300">Added Clips:</h4>
                  {clips.map((clip, index) => (
                    <div key={index} className="flex items-center justify-between bg-gray-600 rounded p-2">
                      <div className="flex-1">
                        <p className="text-white text-sm">{clip.video.title}</p>
                        <p className="text-gray-400 text-xs">
                          {Math.floor(clip.startTime / 60)}:{(clip.startTime % 60).toString().padStart(2, '0')} - {Math.floor(clip.endTime / 60)}:{(clip.endTime % 60).toString().padStart(2, '0')}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeClip(index)}
                        className="text-gray-400 hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <Button
                type="button"
                variant="ghost"
                onClick={() => onOpenChange(false)}
                className="text-gray-300 hover:text-white"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-primary hover:bg-blue-700"
                disabled={createWorkoutMutation.isPending}
              >
                Create Workout
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
