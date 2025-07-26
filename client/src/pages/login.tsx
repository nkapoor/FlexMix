import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Dumbbell } from "lucide-react";
import { FaGoogle } from "react-icons/fa";

export default function Login() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [googleAvailable, setGoogleAvailable] = useState(false);
  const { login, isLoggingIn } = useAuth();

  useEffect(() => {
    // Check if Google OAuth is available
    fetch("/api/auth/google/available")
      .then(res => res.json())
      .then(data => setGoogleAvailable(data.available))
      .catch(() => setGoogleAvailable(false));
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      login({ name: name.trim(), email: email.trim() || undefined });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-full">
              <Dumbbell className="h-8 w-8 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <CardTitle className="text-2xl">Welcome to WorkoutCurator</CardTitle>
          <CardDescription>
            Create custom workout routines from YouTube videos
          </CardDescription>
        </CardHeader>
        <CardContent>
          {googleAvailable && (
            <>
              <Button 
                onClick={() => window.location.href = '/api/auth/google'}
                className="w-full mb-4 bg-red-600 hover:bg-red-700"
              >
                <FaGoogle className="mr-2" />
                Continue with Google
              </Button>
              
              <div className="relative mb-4">
                <Separator />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="bg-background px-2 text-xs text-muted-foreground">
                    or
                  </span>
                </div>
              </div>
            </>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <Label htmlFor="name">Your Name</Label>
              <Input
                id="name"
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="email">Email (optional)</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1"
              />
            </div>
            <Button 
              type="submit" 
              className="w-full" 
              disabled={!name.trim() || isLoggingIn}
              variant={googleAvailable ? "outline" : "default"}
            >
              {isLoggingIn ? "Starting..." : googleAvailable ? "Continue with Name" : "Start Using WorkoutCurator"}
            </Button>
          </form>
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-4">
            {googleAvailable ? "Choose your preferred login method. " : ""}Your workouts are saved to your account.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}