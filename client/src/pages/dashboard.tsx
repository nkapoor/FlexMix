import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Clock, PlayCircle, History, Search, Dumbbell, Leaf, Flame, MoreVertical, Play, Edit3, Trash2 } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatDuration } from "@/lib/time-utils";
import type { WorkoutWithClips } from "@shared/schema";

interface DashboardProps {
  onStartWorkout: (workoutId: string) => void;
  onEditWorkout: (workoutId: string) => void;
}

const getCategoryIcon = (category: string) => {
  switch (category.toLowerCase()) {
    case "hiit":
      return <Dumbbell className="text-white w-6 h-6" />;
    case "yoga":
      return <Leaf className="text-white w-6 h-6" />;
    case "strength":
      return <Flame className="text-white w-6 h-6" />;
    default:
      return <Dumbbell className="text-white w-6 h-6" />;
  }
};

const getCategoryColor = (category: string) => {
  switch (category.toLowerCase()) {
    case "hiit":
      return "bg-primary";
    case "yoga":
      return "bg-green-600";
    case "strength":
      return "bg-red-600";
    case "cardio":
      return "bg-orange-600";
    default:
      return "bg-primary";
  }
};

export default function Dashboard({ onStartWorkout, onEditWorkout }: DashboardProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const { data: workouts = [], isLoading } = useQuery<WorkoutWithClips[]>({
    queryKey: ["/api/workouts"],
  });

  const { data: stats } = useQuery<{
    totalWorkouts: number;
    totalDuration: string;
    totalClips: number;
    lastActivity: string;
  }>({
    queryKey: ["/api/stats"],
  });

  const filteredWorkouts = workouts.filter(workout => {
    const matchesSearch = workout.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         workout.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "all" || workout.category.toLowerCase() === categoryFilter.toLowerCase();
    
    return matchesSearch && matchesCategory;
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-gray-700 rounded-xl p-6 animate-pulse">
              <div className="h-16 bg-gray-600 rounded"></div>
            </div>
          ))}
        </div>
        <div className="bg-gray-700 rounded-xl p-6 animate-pulse">
          <div className="h-64 bg-gray-600 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Dashboard Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gray-700 rounded-xl p-6 border border-gray-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-300 text-sm font-medium">Total Workouts</p>
              <p className="text-2xl font-bold text-white">{stats?.totalWorkouts || 0}</p>
            </div>
            <ClipboardList className="text-accent text-2xl" />
          </div>
        </div>
        <div className="bg-gray-700 rounded-xl p-6 border border-gray-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-300 text-sm font-medium">Total Duration</p>
              <p className="text-2xl font-bold text-white">{stats?.totalDuration || "0h 0m"}</p>
            </div>
            <Clock className="text-accent text-2xl" />
          </div>
        </div>
        <div className="bg-gray-700 rounded-xl p-6 border border-gray-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-300 text-sm font-medium">Video Clips</p>
              <p className="text-2xl font-bold text-white">{stats?.totalClips || 0}</p>
            </div>
            <PlayCircle className="text-accent text-2xl" />
          </div>
        </div>
        <div className="bg-gray-700 rounded-xl p-6 border border-gray-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-300 text-sm font-medium">Last Activity</p>
              <p className="text-2xl font-bold text-white">{stats?.lastActivity || "Never"}</p>
            </div>
            <History className="text-accent text-2xl" />
          </div>
        </div>
      </div>

      {/* Workout List */}
      <div className="bg-gray-700 rounded-xl border border-gray-600 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-600 flex justify-between items-center">
          <h2 className="text-xl font-semibold">My Workouts</h2>
          <div className="flex space-x-3">
            <div className="relative">
              <Input
                type="text"
                placeholder="Search workouts..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-gray-800 border-gray-600 rounded-lg pl-10 focus:ring-2 focus:ring-primary focus:border-transparent"
              />
              <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="bg-gray-800 border-gray-600 w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-600">
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="cardio">Cardio</SelectItem>
                <SelectItem value="strength">Strength</SelectItem>
                <SelectItem value="yoga">Yoga</SelectItem>
                <SelectItem value="hiit">HIIT</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {filteredWorkouts.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <div className="text-gray-400 mb-4">
              <ClipboardList className="w-16 h-16 mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No workouts found</h3>
              <p className="text-sm">
                {workouts.length === 0 
                  ? "Create your first workout to get started!"
                  : "Try adjusting your search or filter criteria."
                }
              </p>
            </div>
          </div>
        ) : (
          filteredWorkouts.map((workout) => (
            <div key={workout.id} className="border-b border-gray-600 last:border-b-0">
              <div className="px-6 py-4 hover:bg-gray-600 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <div className={`w-12 h-12 ${getCategoryColor(workout.category)} rounded-lg flex items-center justify-center`}>
                        {getCategoryIcon(workout.category)}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-white">{workout.name}</h3>
                        <p className="text-gray-300 text-sm">{workout.description}</p>
                        <div className="flex items-center space-x-4 mt-2">
                          <span className="text-accent text-sm font-medium">
                            <Clock className="w-4 h-4 mr-1 inline" />
                            {formatDuration(workout.totalDuration || 0)}
                          </span>
                          <span className="text-gray-400 text-sm">
                            <PlayCircle className="w-4 h-4 mr-1 inline" />
                            {workout.clips.length} clips
                          </span>
                          <span className="text-gray-400 text-sm">
                            <ClipboardList className="w-4 h-4 mr-1 inline" />
                            {workout.category}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Button 
                      onClick={() => onStartWorkout(workout.id)}
                      className="bg-primary hover:bg-blue-700"
                      disabled={workout.clips.length === 0}
                    >
                      <Play className="w-4 h-4 mr-2" />
                      Start
                    </Button>
                    
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="bg-gray-800 border-gray-600">
                        <DropdownMenuItem 
                          onClick={() => onEditWorkout(workout.id)}
                          className="text-gray-300 hover:text-white hover:bg-gray-700 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4 mr-2" />
                          Edit Workout
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => {
                            // TODO: Add delete functionality
                            console.log("Delete workout:", workout.id);
                          }}
                          className="text-red-400 hover:text-red-300 hover:bg-gray-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete Workout
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
