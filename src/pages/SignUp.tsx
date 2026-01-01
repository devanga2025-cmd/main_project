import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import appLogo from "@/assets/app-logo.jpg";
import { signUp } from "@/lib/supabase";

const SignUp = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [rateLimitCooldown, setRateLimitCooldown] = useState(0);

  // Cleanup interval on unmount
  useEffect(() => {
    if (rateLimitCooldown > 0) {
      const interval = setInterval(() => {
        setRateLimitCooldown((prev) => {
          if (prev <= 1) {
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [rateLimitCooldown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.name || !formData.email || !formData.password) {
      toast.error("Please fill in all fields");
      return;
    }

    if (!formData.email.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }

    if (formData.password.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }

    setIsLoading(true);

    try {
      // Sign up with Supabase
      const { user } = await signUp(formData.email, formData.password, formData.name);

      if (user) {
        toast.success("Account created successfully! Please check your email to verify your account.");
        navigate("/login");
      }
    } catch (error: any) {
      console.error("Signup error:", error);
      
      // Provide helpful error messages
      let errorMessage = "Failed to create account. Please try again.";
      
      if (error.message?.includes("NetworkError") || error.message?.includes("fetch")) {
        errorMessage = "Network error: Please check your Supabase URL configuration. See console for details.";
        console.error("⚠️ Supabase URL not configured correctly!");
        console.error("Update SUPABASE_URL in src/config/supabase.ts with your actual project URL");
        console.error("Get your URL from: https://app.supabase.com/project/_/settings/api");
      } else if (error.message?.includes("50 seconds") || error.message?.includes("rate limit") || error.message?.includes("security purposes")) {
        errorMessage = "Please wait 50 seconds before trying again. This is a security measure to prevent spam.";
        toast.error(errorMessage, {
          duration: 6000,
        });
        // Start cooldown timer
        setRateLimitCooldown(50);
        setIsLoading(false);
        return;
      } else if (error.message?.includes("column") || error.message?.includes("schema cache") || error.message?.includes("Could not find")) {
        errorMessage = "Database setup required: Please run the SQL script in QUICK_FIX.md in your Supabase SQL Editor.";
        toast.error(errorMessage, {
          duration: 8000,
        });
        console.error("📋 See QUICK_FIX.md for step-by-step instructions");
        setIsLoading(false);
        return;
      } else if (error.message?.includes("already registered") || error.message?.includes("already exists")) {
        errorMessage = "An account with this email already exists. Please try logging in instead.";
      } else if (error.message?.includes("Invalid email")) {
        errorMessage = "Please enter a valid email address.";
      } else if (error.message?.includes("Password")) {
        errorMessage = error.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-hero flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-glow animate-scale-in">
        <CardHeader className="space-y-3 text-center">
          <img src={appLogo} alt="Safety SheIld Logo" className="w-20 h-20 mx-auto rounded-xl shadow-soft" />
          <CardTitle className="text-3xl font-bold">Create Account</CardTitle>
          <CardDescription>
            Join our community and take control of your safety
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                type="text"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="transition-all focus:shadow-soft"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="your.email@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="transition-all focus:shadow-soft"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Create a strong password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="transition-all focus:shadow-soft"
              />
            </div>

            <Button 
              type="submit" 
              variant="hero" 
              className="w-full" 
              size="lg"
              disabled={isLoading || rateLimitCooldown > 0}
            >
              {isLoading 
                ? "Creating Account..." 
                : rateLimitCooldown > 0 
                ? `Please wait ${rateLimitCooldown}s...` 
                : "Create Account"}
            </Button>
            
            {rateLimitCooldown > 0 && (
              <p className="text-sm text-center text-muted-foreground">
                Rate limit active. Please wait {rateLimitCooldown} seconds before trying again.
              </p>
            )}

            <div className="text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="text-primary hover:underline font-medium"
              >
                Login here
              </button>
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={() => navigate("/")}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                ← Back to Home
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default SignUp;
