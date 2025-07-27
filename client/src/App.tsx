import { useState } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
// import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";

import Layout from "@/components/layout";
import Dashboard from "@/pages/dashboard";
import Library from "@/pages/library";
import Login from "@/pages/login";
import Register from "@/pages/register";
import WorkoutPlayer from "@/components/workout-player";
import CreateWorkoutModal from "@/components/create-workout-modal";
import AddVideoModal from "@/components/add-video-modal";
import EditWorkoutModal from "@/components/edit-workout-modal";
import NotFound from "@/pages/not-found";
import { Dumbbell } from "lucide-react";

function Router() {
  const [showCreateWorkout, setShowCreateWorkout] = useState(false);
  const [showAddVideo, setShowAddVideo] = useState(false);
  const [editWorkoutId, setEditWorkoutId] = useState<string | null>(null);
  const [playerWorkoutId, setPlayerWorkoutId] = useState<string | null>(null);
  const { isAuthenticated, isLoading } = useAuth();

  const handleStartWorkout = (workoutId: string) => {
    setPlayerWorkoutId(workoutId);
  };

  const handleEditWorkout = (workoutId: string) => {
    setEditWorkoutId(workoutId);
  };

  const handleClosePlayer = () => {
    setPlayerWorkoutId(null);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
        <div className="text-center">
          <Dumbbell className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600 dark:text-gray-300">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Switch>
        <Route path="/register" component={Register} />
        <Route component={Login} />
      </Switch>
    );
  }

  return (
    <Layout onCreateWorkout={() => setShowCreateWorkout(true)}>
      <Switch>
        <Route path="/">
          <Dashboard onStartWorkout={handleStartWorkout} onEditWorkout={handleEditWorkout} />
        </Route>
        <Route path="/library">
          <Library onAddVideo={() => setShowAddVideo(true)} />
        </Route>
        <Route component={NotFound} />
      </Switch>

      <WorkoutPlayer
        workoutId={playerWorkoutId}
        open={playerWorkoutId !== null}
        onOpenChange={(open) => !open && handleClosePlayer()}
      />

      <CreateWorkoutModal
        open={showCreateWorkout}
        onOpenChange={setShowCreateWorkout}
      />

      <AddVideoModal
        open={showAddVideo}
        onOpenChange={setShowAddVideo}
      />

      <EditWorkoutModal
        workoutId={editWorkoutId}
        open={editWorkoutId !== null}
        onOpenChange={(open) => !open && setEditWorkoutId(null)}
      />
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router />
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
