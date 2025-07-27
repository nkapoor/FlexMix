import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { apiRequest } from "@/lib/queryClient";
import { isValidYouTubeUrl } from "@/lib/youtube";
import { useToast } from "@/hooks/use-toast";

const addVideoSchema = z.object({
  url: z.string().url("Please enter a valid URL").refine(isValidYouTubeUrl, {
    message: "Please enter a valid YouTube URL or YouTube Shorts URL",
  }),
});

type AddVideoForm = z.infer<typeof addVideoSchema>;

interface AddVideoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function AddVideoModal({ open, onOpenChange }: AddVideoModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<AddVideoForm>({
    resolver: zodResolver(addVideoSchema),
    defaultValues: {
      url: "",
    },
  });

  const addVideoMutation = useMutation({
    mutationFn: async (data: AddVideoForm) => {
      const response = await apiRequest("POST", "/api/videos", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/videos"] });
      toast({
        title: "Success",
        description: "Video added to library successfully!",
      });
      onOpenChange(false);
      form.reset();
    },
    onError: (error: any) => {
      const message = error.message.includes("409") 
        ? "Video already exists in library"
        : "Failed to add video. Please try again.";
      
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: AddVideoForm) => {
    addVideoMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-gray-800 border-gray-700">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-white">Add Video to Library</DialogTitle>
          <p className="text-sm text-gray-400">Supports YouTube videos and YouTube Shorts</p>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-gray-300">YouTube URL</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      className="bg-gray-700 border-gray-600 text-white"
                      placeholder="https://www.youtube.com/watch?v=... or https://youtube.com/shorts/..."
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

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
                disabled={addVideoMutation.isPending}
              >
                Add Video
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
