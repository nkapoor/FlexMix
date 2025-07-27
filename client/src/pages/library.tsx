import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Video, Plus, PlusCircle, Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Video as VideoType } from "@shared/schema";

interface LibraryProps {
  onAddVideo: () => void;
}

export default function Library({ onAddVideo }: LibraryProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: videos = [], isLoading } = useQuery<VideoType[]>({
    queryKey: ["/api/videos"],
  });

  const deleteVideoMutation = useMutation({
    mutationFn: async (videoId: string) => {
      const response = await apiRequest("DELETE", `/api/videos/${videoId}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/videos"] });
      toast({
        title: "Success",
        description: "Video removed from library",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to remove video",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="bg-gray-700 rounded-xl border border-gray-600 p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold">Video Library</h2>
          <Button onClick={onAddVideo} className="bg-primary hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            Add Video
          </Button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-gray-800 rounded-lg overflow-hidden border border-gray-600 animate-pulse">
              <div className="w-full h-32 bg-gray-600"></div>
              <div className="p-4">
                <div className="h-4 bg-gray-600 rounded mb-2"></div>
                <div className="h-3 bg-gray-600 rounded w-2/3 mb-3"></div>
                <div className="flex justify-between">
                  <div className="h-3 bg-gray-600 rounded w-12"></div>
                  <div className="h-3 bg-gray-600 rounded w-6"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-700 rounded-xl border border-gray-600 p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold">Video Library</h2>
        <Button onClick={onAddVideo} className="bg-primary hover:bg-blue-700">
          <Plus className="w-4 h-4 mr-2" />
          Add Video
        </Button>
      </div>
      
      {videos.length === 0 ? (
        <div className="text-center py-12">
          <Video className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">No videos in library</h3>
          <p className="text-gray-400 text-sm mb-6">
            Start building your video library by adding YouTube workout videos
          </p>
          <Button onClick={onAddVideo} className="bg-primary hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            Add Your First Video
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {videos.map((video) => (
            <Card key={video.id} className="bg-gray-800 border-gray-600 overflow-hidden">
              <div className="relative">
                <img
                  src={video.thumbnailUrl || `https://img.youtube.com/vi/${video.youtubeId}/maxresdefault.jpg`}
                  alt={video.title}
                  className="w-full h-32 object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = `https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg`;
                  }}
                />
                {video.isShorts && (
                  <div className="absolute top-2 right-2">
                    <div className="bg-red-600 text-white px-2 py-1 rounded text-xs font-semibold">
                      SHORTS
                    </div>
                  </div>
                )}
                <div className="absolute inset-0 bg-black bg-opacity-40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const url = video.isShorts 
                        ? `https://youtube.com/shorts/${video.youtubeId}`
                        : `https://youtube.com/watch?v=${video.youtubeId}`;
                      window.open(url, '_blank');
                    }}
                    className="text-white hover:text-gray-300"
                  >
                    {video.isShorts ? <Play className="w-6 h-6" /> : <Video className="w-6 h-6" />}
                  </Button>
                </div>
              </div>
              <CardContent className="p-4">
                <h3 className="font-semibold text-white mb-2 truncate">{video.title}</h3>
                <p className="text-gray-300 text-sm mb-3">{video.channel}</p>
                <div className="flex items-center justify-between">
                  <span className="text-accent text-sm">
                    {Math.floor(video.duration / 60)}:{(video.duration % 60).toString().padStart(2, '0')}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      // This would open a modal to add the video to a workout
                      toast({
                        title: "Feature coming soon",
                        description: "Add video to workout functionality will be available soon",
                      });
                    }}
                    className="text-primary hover:text-blue-400"
                  >
                    <PlusCircle className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
