import { useState } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import Layout from "@/components/layout";
import Dashboard from "@/pages/dashboard";
import Library from "@/pages/library";
import WorkoutPlayer from "@/components/workout-player";
import CreateWorkoutModal from "@/components/create-workout-modal";
import AddVideoModal from "@/components/add-video-modal";
import NotFound from "@/pages/not-found";

function Router() {
  const [showCreateWorkout, setShowCreateWorkout] = useState(false);
  const [showAddVideo, setShowAddVideo] = useState(false);
  const [playerWorkoutId, setPlayerWorkoutId] = useState<string | null>(null);

  const handleStartWorkout = (workoutId: string) => {
    setPlayerWorkoutId(workoutId);
  };

  const handleClosePlayer = () => {
    setPlayerWorkoutId(null);
  };

  return (
    <Layout onCreateWorkout={() => setShowCreateWorkout(true)}>
      <Switch>
        <Route path="/">
          <Dashboard onStartWorkout={handleStartWorkout} />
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
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
