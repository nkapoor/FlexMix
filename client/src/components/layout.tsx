import { Link, useLocation } from "wouter";
import { Dumbbell, List, Video, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LayoutProps {
  children: React.ReactNode;
  onCreateWorkout: () => void;
}

export default function Layout({ children, onCreateWorkout }: LayoutProps) {
  const [location] = useLocation();

  return (
    <div className="bg-gray-900 text-gray-50 font-sans min-h-screen">
      <header className="bg-gray-800 border-b border-gray-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Dumbbell className="text-2xl text-accent" />
              <h1 className="text-xl font-bold">WorkoutCurator</h1>
            </div>
            <nav className="flex items-center space-x-6">
              <Link href="/">
                <button
                  className={`flex items-center space-x-2 transition-colors ${
                    location === "/" ? "text-white" : "text-gray-300 hover:text-white"
                  }`}
                >
                  <List className="w-4 h-4" />
                  <span>Workouts</span>
                </button>
              </Link>
              <Link href="/library">
                <button
                  className={`flex items-center space-x-2 transition-colors ${
                    location === "/library" ? "text-white" : "text-gray-300 hover:text-white"
                  }`}
                >
                  <Video className="w-4 h-4" />
                  <span>Video Library</span>
                </button>
              </Link>
              <Button onClick={onCreateWorkout} className="bg-primary hover:bg-blue-700">
                <Plus className="w-4 h-4 mr-2" />
                New Workout
              </Button>
            </nav>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
