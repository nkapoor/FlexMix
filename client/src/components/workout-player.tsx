import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { X, Play, Pause, Square, SkipBack, SkipForward } from "lucide-react";
import YouTube from "react-youtube";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatTime, formatDuration } from "@/lib/time-utils";
import type { WorkoutWithClips } from "@shared/schema";

interface WorkoutPlayerProps {
  workoutId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function WorkoutPlayer({ workoutId, open, onOpenChange }: WorkoutPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentClipIndex, setCurrentClipIndex] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [playerRef, setPlayerRef] = useState<any>(null);
  const [workoutStartTime, setWorkoutStartTime] = useState<number>(0);

  const { data: workout } = useQuery<WorkoutWithClips>({
    queryKey: ["/api/workouts", workoutId],
    enabled: !!workoutId,
  });

  const currentClip = workout?.clips[currentClipIndex];
  const clipDuration = currentClip ? currentClip.endTime - currentClip.startTime : 0;
  const totalDuration = workout?.totalDuration || 0;

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isPlaying && open) {
      interval = setInterval(() => {
        setElapsedTime(Date.now() - workoutStartTime);
      }, 1000);
    }
    
    return () => clearInterval(interval);
  }, [isPlaying, open, workoutStartTime]);

  useEffect(() => {
    if (open && !workoutStartTime) {
      setWorkoutStartTime(Date.now());
    }
  }, [open]);

  const onPlayerReady = (event: any) => {
    setPlayerRef(event.target);
    if (currentClip) {
      event.target.seekTo(currentClip.startTime);
    }
  };

  const onPlayerStateChange = (event: any) => {
    if (event.data === 1) { // playing
      setIsPlaying(true);
    } else if (event.data === 2) { // paused
      setIsPlaying(false);
    }
    
    // Check if we've reached the end time of the current clip
    if (playerRef && currentClip) {
      const currentTime = playerRef.getCurrentTime();
      if (currentTime >= currentClip.endTime) {
        nextClip();
      }
    }
  };

  const togglePlayPause = () => {
    if (playerRef) {
      if (isPlaying) {
        playerRef.pauseVideo();
      } else {
        playerRef.playVideo();
      }
    }
  };

  const stopWorkout = () => {
    if (playerRef) {
      playerRef.stopVideo();
    }
    setIsPlaying(false);
    setElapsedTime(0);
    setCurrentClipIndex(0);
    setWorkoutStartTime(Date.now());
  };

  const nextClip = () => {
    if (workout && currentClipIndex < workout.clips.length - 1) {
      setCurrentClipIndex(prev => prev + 1);
    }
  };

  const previousClip = () => {
    if (currentClipIndex > 0) {
      setCurrentClipIndex(prev => prev - 1);
    }
  };

  const selectClip = (index: number) => {
    setCurrentClipIndex(index);
    if (playerRef && workout?.clips[index]) {
      playerRef.seekTo(workout.clips[index].startTime);
    }
  };

  const closePlayer = () => {
    stopWorkout();
    onOpenChange(false);
    setCurrentClipIndex(0);
    setElapsedTime(0);
    setWorkoutStartTime(0);
  };

  const elapsedSeconds = Math.floor(elapsedTime / 1000);
  const remainingSeconds = Math.max(0, totalDuration - elapsedSeconds);
  const progress = totalDuration > 0 ? (elapsedSeconds / totalDuration) * 100 : 0;

  if (!workout) return null;

  return (
    <Dialog open={open} onOpenChange={closePlayer}>
      <DialogContent className="max-w-6xl max-h-screen overflow-hidden p-0 bg-gray-800 border-gray-700">
        {/* Player Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div>
            <h2 className="text-xl font-semibold text-white">{workout.name}</h2>
            <p className="text-gray-300">{workout.description}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={closePlayer}
            className="text-gray-400 hover:text-white"
          >
            <X className="text-xl" />
          </Button>
        </div>

        <div className="flex">
          {/* Video Player Section */}
          <div className="flex-1 p-6">
            <div className="bg-black rounded-lg mb-4 relative aspect-video">
              {currentClip ? (
                <YouTube
                  videoId={currentClip.video.youtubeId}
                  opts={{
                    width: "100%",
                    height: "100%",
                    playerVars: {
                      start: currentClip.startTime,
                      end: currentClip.endTime,
                      autoplay: 0,
                      controls: 0,
                      disablekb: 1,
                      fs: 0,
                      iv_load_policy: 3,
                      modestbranding: 1,
                      rel: 0,
                    },
                  }}
                  onReady={onPlayerReady}
                  onStateChange={onPlayerStateChange}
                  className="absolute inset-0"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-gray-400">
                  <div className="text-center">
                    <i className="fas fa-video text-4xl mb-4"></i>
                    <p>No clips in this workout</p>
                  </div>
                </div>
              )}
            </div>

            {/* Video Controls */}
            <div className="bg-gray-700 rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-4">
                  <Button
                    onClick={togglePlayPause}
                    className="bg-primary hover:bg-blue-700 w-12 h-12 rounded-full p-0"
                    disabled={!currentClip}
                  >
                    {isPlaying ? (
                      <Pause className="text-white w-6 h-6" />
                    ) : (
                      <Play className="text-white w-6 h-6" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={stopWorkout}
                    className="text-gray-400 hover:text-white"
                  >
                    <Square className="text-xl" />
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={previousClip}
                    className="text-gray-400 hover:text-white"
                    disabled={currentClipIndex === 0}
                  >
                    <SkipBack className="text-xl" />
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={nextClip}
                    className="text-gray-400 hover:text-white"
                    disabled={!workout || currentClipIndex >= workout.clips.length - 1}
                  >
                    <SkipForward className="text-xl" />
                  </Button>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-accent">{formatTime(elapsedSeconds)}</div>
                  <div className="text-gray-400 text-sm">
                    {formatTime(remainingSeconds)} remaining
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mb-4">
                <div className="flex justify-between text-sm text-gray-400 mb-2">
                  <span>Workout Progress</span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <div className="w-full bg-gray-600 rounded-full h-2">
                  <div
                    className="bg-accent h-2 rounded-full transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {/* Current Clip Info */}
              <div className="flex items-center justify-between text-sm">
                <div>
                  <span className="text-gray-400">Current:</span>
                  <span className="text-white ml-2">
                    {currentClip?.video.title || "No clip selected"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">Clip:</span>
                  <span className="text-accent ml-2">
                    {currentClipIndex + 1} of {workout.clips.length}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Workout Playlist */}
          <div className="w-80 border-l border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Workout Playlist</h3>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {workout.clips.map((clip, index) => (
                <div
                  key={clip.id}
                  onClick={() => selectClip(index)}
                  className={`rounded-lg p-3 cursor-pointer transition-colors border-l-4 ${
                    index === currentClipIndex
                      ? "bg-gray-600 border-accent"
                      : "bg-gray-700 border-transparent hover:bg-gray-600"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <h4 className="text-white font-medium truncate">{clip.video.title}</h4>
                      <p className="text-gray-400 text-sm">{clip.video.channel}</p>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="text-accent text-xs">
                          {formatDuration(clip.endTime - clip.startTime)}
                        </span>
                        <span className="text-gray-500 text-xs">
                          {formatTime(clip.startTime)} - {formatTime(clip.endTime)}
                        </span>
                      </div>
                    </div>
                    <div className="ml-3">
                      <Play
                        className={`w-4 h-4 ${
                          index === currentClipIndex ? "text-accent" : "text-gray-400"
                        }`}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
