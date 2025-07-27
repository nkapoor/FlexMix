import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { X, Plus, Trash2 } from "lucide-react";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isValidYouTubeUrl, extractYouTubeId } from "@/lib/youtube";
import type { WorkoutWithClips, Video } from "@shared/schema";

const editWorkoutSchema = z.object({
  name: z.string().min(1, "Workout name is required"),
  description: z.string().optional(),
  category: z.string().min(1, "Category is required"),
  difficulty: z.string().min(1, "Difficulty is required"),
  clips: z.array(z.object({
    videoId: z.string().min(1, "Video is required"),
    startTime: z.number().min(0, "Start time must be positive"),
    endTime: z.number().min(1, "End time must be positive"),
    order: z.number(),
  })).refine((clips) => {
    return clips.every(clip => clip.endTime > clip.startTime);
  }, {
    message: "End time must be greater than start time for all clips",
  }),
});

type EditWorkoutForm = z.infer<typeof editWorkoutSchema>;

interface EditWorkoutModalProps {
  workoutId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function EditWorkoutModal({ workoutId, open, onOpenChange }: EditWorkoutModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: workout } = useQuery<WorkoutWithClips>({
    queryKey: ["/api/workouts", workoutId],
    enabled: !!workoutId && open,
  });

  const { data: videos = [] } = useQuery<Video[]>({
    queryKey: ["/api/videos"],
    enabled: open,
  });

  const form = useForm<EditWorkoutForm>({
    resolver: zodResolver(editWorkoutSchema),
    defaultValues: {
      name: "",
      description: "",
      category: "",
      difficulty: "",
      clips: [],
    },
  });

  // Update form when workout data loads
  useEffect(() => {
    if (workout) {
      form.reset({
        name: workout.name,
        description: workout.description || "",
        category: workout.category,
        difficulty: workout.difficulty,
        clips: workout.clips.map(clip => ({
          videoId: clip.videoId,
          startTime: clip.startTime,
          endTime: clip.endTime,
          order: clip.order,
        })),
      });
    }
  }, [workout, form]);

  const updateWorkoutMutation = useMutation({
    mutationFn: async (data: EditWorkoutForm) => {
      const response = await apiRequest("PUT", `/api/workouts/${workoutId}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workouts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/workouts", workoutId] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Success",
        description: "Workout updated successfully!",
      });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: "Failed to update workout. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EditWorkoutForm) => {
    updateWorkoutMutation.mutate(data);
  };

  const addClip = () => {
    const currentClips = form.getValues("clips");
    form.setValue("clips", [
      ...currentClips,
      {
        videoId: "",
        startTime: 0,
        endTime: 30,
        order: currentClips.length,
      },
    ]);
  };

  const removeClip = (index: number) => {
    const currentClips = form.getValues("clips");
    const updatedClips = currentClips.filter((_, i) => i !== index);
    // Reorder clips
    const reorderedClips = updatedClips.map((clip, i) => ({ ...clip, order: i }));
    form.setValue("clips", reorderedClips);
  };

  const clips = form.watch("clips");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-gray-800 border-gray-700">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-white">Edit Workout</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-300">Category</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-gray-800 border-gray-600">
                        <SelectItem value="cardio">Cardio</SelectItem>
                        <SelectItem value="strength">Strength</SelectItem>
                        <SelectItem value="yoga">Yoga</SelectItem>
                        <SelectItem value="hiit">HIIT</SelectItem>
                        <SelectItem value="flexibility">Flexibility</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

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
                      placeholder="Describe your workout"
                      rows={3}
                    />
                  </FormControl>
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
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                        <SelectValue placeholder="Select difficulty" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="bg-gray-800 border-gray-600">
                      <SelectItem value="beginner">Beginner</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="advanced">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div>
              <div className="flex justify-between items-center mb-4">
                <label className="text-gray-300 font-medium">Workout Clips</label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addClip}
                  className="border-gray-600 text-gray-300 hover:bg-gray-700"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Clip
                </Button>
              </div>

              {clips.map((clip, index) => {
                const video = videos.find(v => v.id === clip.videoId);
                return (
                  <div key={index} className="bg-gray-700 rounded-lg p-4 mb-4 border border-gray-600">
                    <div className="flex justify-between items-start mb-4">
                      <h4 className="text-white font-medium">Clip {index + 1}</h4>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeClip(index)}
                        className="text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name={`clips.${index}.videoId`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-300">Video</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger className="bg-gray-600 border-gray-500 text-white">
                                  <SelectValue placeholder="Select video" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className="bg-gray-800 border-gray-600">
                                {videos.map((video) => (
                                  <SelectItem key={video.id} value={video.id}>
                                    {video.title}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name={`clips.${index}.startTime`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-300">Start Time (seconds)</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                type="number"
                                min="0"
                                onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                className="bg-gray-600 border-gray-500 text-white"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name={`clips.${index}.endTime`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-300">End Time (seconds)</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                type="number"
                                min="1"
                                onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                                className="bg-gray-600 border-gray-500 text-white"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {video && (
                      <div className="mt-3 text-sm text-gray-400">
                        Selected: {video.title} ({Math.floor(video.duration / 60)}:{(video.duration % 60).toString().padStart(2, '0')})
                        {video.isShorts && <span className="ml-2 text-red-400">[SHORTS]</span>}
                      </div>
                    )}
                  </div>
                );
              })}

              {clips.length === 0 && (
                <div className="text-center py-8 text-gray-400">
                  <p>No clips added yet. Click "Add Clip" to start building your workout.</p>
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
                disabled={updateWorkoutMutation.isPending}
              >
                {updateWorkoutMutation.isPending ? "Updating..." : "Update Workout"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}