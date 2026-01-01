import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  AlertTriangle,
  Phone,
  MapPin,
  LogOut,
  Heart,
  Info,
  User,
  Users,
  Save,
  Edit
} from "lucide-react";
import appLogo from "@/assets/app-logo.jpg";
import { LivePhotoCapture } from "@/components/LivePhotoCapture";
import { LiveVideoRecorder, LiveVideoRecorderRef } from "@/components/LiveVideoRecorder";
import { LiveAudioRecorder, LiveAudioRecorderRef } from "@/components/LiveAudioRecorder";
import { FeedbackForm } from "@/components/FeedbackForm";
import LocationMap from "@/components/LocationMap";
import {
  getCurrentUser,
  getUserProfile,
  signOut,
  getEmergencyContacts,
  saveEmergencyContacts,
  createEmergencyAlert
} from "@/lib/supabase";
import { InstallPrompt } from "@/components/InstallPrompt";

interface EmergencyContact {
  name: string;
  phone: string;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [showEmergencyInfo, setShowEmergencyInfo] = useState(false);
  const [emergencyContacts, setEmergencyContacts] = useState<EmergencyContact[]>([
    { name: "", phone: "" },
    { name: "", phone: "" },
    { name: "", phone: "" },
    { name: "", phone: "" },
  ]);
  const [isEditingContacts, setIsEditingContacts] = useState(false);
  const videoRecorderRef = useRef<LiveVideoRecorderRef>(null);
  const audioRecorderRef = useRef<LiveAudioRecorderRef>(null);

  useEffect(() => {
    const loadUserData = async () => {
      try {
        // Check for Supabase session
        const user = await getCurrentUser();
        if (!user) {
          toast.error("Please login to access the dashboard");
          navigate("/login");
          return;
        }

        // Get user profile
        const profile = await getUserProfile(user.id);
        if (profile) {
          setCurrentUser({
            id: profile.id,
            name: profile.full_name,
            email: profile.email,
          });
        } else {
          // Fallback to auth user data
          setCurrentUser({
            id: user.id,
            name: user.user_metadata?.name || user.email?.split("@")[0] || "User",
            email: user.email || "",
          });
        }

        // Load emergency contacts from Supabase
        try {
          const contacts = await getEmergencyContacts(user.id);
          if (contacts.length > 0) {
            // Convert database contacts to form format
            const formattedContacts: EmergencyContact[] = [
              ...contacts.slice(0, 4).map(c => ({ name: c.name, phone: c.phone_number })),
              ...Array(Math.max(0, 4 - contacts.length)).fill({ name: "", phone: "" })
            ];
            setEmergencyContacts(formattedContacts);
          }
        } catch (error) {
          console.error("Error loading emergency contacts:", error);
          // Fallback to localStorage if Supabase fails
          const savedContacts = localStorage.getItem("emergencyContacts");
          if (savedContacts) {
            setEmergencyContacts(JSON.parse(savedContacts));
          }
        }
      } catch (error) {
        console.error("Error loading user data:", error);
        toast.error("Please login to access the dashboard");
        navigate("/login");
      }
    };

    loadUserData();
  }, [navigate]);

  const handleContactChange = (index: number, field: keyof EmergencyContact, value: string) => {
    const updated = [...emergencyContacts];
    updated[index][field] = value;
    setEmergencyContacts(updated);
  };

  const saveContacts = async () => {
    if (!currentUser?.id) return;

    try {
      // Save to Supabase
      await saveEmergencyContacts(
        currentUser.id,
        emergencyContacts.filter(c => c.name && c.phone)
      );

      // Also save to localStorage as backup
      localStorage.setItem("emergencyContacts", JSON.stringify(emergencyContacts));

      setIsEditingContacts(false);
      toast.success("Emergency contacts saved!");
    } catch (error: any) {
      console.error("Error saving contacts:", error);
      // Fallback to localStorage
      localStorage.setItem("emergencyContacts", JSON.stringify(emergencyContacts));
      setIsEditingContacts(false);
      toast.success("Emergency contacts saved locally!");
    }
  };

  const handleEmergencyAlert = async () => {
    setShowEmergencyInfo(true);
    toast.success("Emergency alert activated! Help is on the way!", {
      duration: 5000,
    });

    // Start video and audio recording automatically
    videoRecorderRef.current?.startRecording();
    audioRecorderRef.current?.startRecording();

    // Get user location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const locationData = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setLocation(locationData);
          toast.info(`Location shared: ${locationData.lat.toFixed(4)}, ${locationData.lng.toFixed(4)}`);

          // Save emergency alert to database
          if (currentUser?.id) {
            try {
              await createEmergencyAlert(
                currentUser.id,
                locationData.lat,
                locationData.lng
              );
            } catch (error) {
              console.error("Error saving emergency alert:", error);
            }
          }
        },
        () => {
          toast.error("Unable to access location. Please enable location services.");
        }
      );
    }
  };


  const handleLogout = async () => {
    try {
      await signOut();
      localStorage.removeItem("currentUser");
      localStorage.removeItem("emergencyContacts");
      toast.success("Logged out successfully");
      navigate("/");
    } catch (error: any) {
      console.error("Logout error:", error);
      // Clear local storage even if Supabase logout fails
      localStorage.removeItem("currentUser");
      localStorage.removeItem("emergencyContacts");
      toast.success("Logged out successfully");
      navigate("/");
    }
  };

  if (!currentUser) return null;

  return (
    <div className="min-h-screen bg-gradient-card">
      {/* Header */}
      <header className="bg-gradient-hero text-white shadow-soft">
        <div className="container mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <img src={appLogo} alt="Safety SheIld Logo" className="w-12 h-12 rounded-lg" />
              <div>
                <h1 className="text-2xl font-bold">Safety SheIld</h1>
                <p className="text-white/80 text-sm">Welcome, {currentUser.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <InstallPrompt />
              <Button
                variant="outline"
                onClick={handleLogout}
                className="border-white text-white hover:bg-white hover:text-primary"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Emergency Alert Section */}
        <Card className="mb-8 shadow-glow border-2 border-destructive/20 animate-fade-in">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-bold flex items-center justify-center gap-3">
              <AlertTriangle className="w-8 h-8 text-destructive" />
              Emergency Alert
            </CardTitle>
            <CardDescription>
              Press the button below in case of emergency
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            {/* Women Safety Helplines - Always visible */}
            <div className="bg-destructive/5 p-4 rounded-lg border border-destructive/20 mb-4">
              <h4 className="font-semibold flex items-center gap-2 text-left mb-3">
                <Phone className="w-5 h-5 text-destructive" />
                Women Safety Helplines
              </h4>
              <div className="grid grid-cols-2 gap-2">
                <a href="tel:112" className="p-3 bg-card rounded-lg flex items-center gap-3 hover:bg-muted transition-colors">
                  <div className="w-10 h-10 bg-destructive/10 rounded-full flex items-center justify-center">
                    <Phone className="w-5 h-5 text-destructive" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium">National Emergency</p>
                    <p className="text-lg font-bold text-destructive">112</p>
                  </div>
                </a>
                <a href="tel:1091" className="p-3 bg-card rounded-lg flex items-center gap-3 hover:bg-muted transition-colors">
                  <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                    <Phone className="w-5 h-5 text-primary" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium">Women Helpline</p>
                    <p className="text-lg font-bold text-primary">1091</p>
                  </div>
                </a>
                <a href="tel:100" className="p-3 bg-card rounded-lg flex items-center gap-3 hover:bg-muted transition-colors">
                  <div className="w-10 h-10 bg-blue-500/10 rounded-full flex items-center justify-center">
                    <Phone className="w-5 h-5 text-blue-500" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium">Police</p>
                    <p className="text-lg font-bold text-blue-500">100</p>
                  </div>
                </a>
                <a href="tel:181" className="p-3 bg-card rounded-lg flex items-center gap-3 hover:bg-muted transition-colors">
                  <div className="w-10 h-10 bg-purple-500/10 rounded-full flex items-center justify-center">
                    <Phone className="w-5 h-5 text-purple-500" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium">Domestic Violence</p>
                    <p className="text-lg font-bold text-purple-500">181</p>
                  </div>
                </a>
              </div>
            </div>

            {/* My Emergency Contacts - Always visible */}
            <div className="bg-primary/5 p-4 rounded-lg border border-primary/20 mb-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold flex items-center gap-2 text-left">
                  <Users className="w-5 h-5 text-primary" />
                  My Emergency Contacts
                </h4>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => isEditingContacts ? saveContacts() : setIsEditingContacts(true)}
                >
                  {isEditingContacts ? (
                    <><Save className="w-4 h-4 mr-1" /> Save</>
                  ) : (
                    <><Edit className="w-4 h-4 mr-1" /> Edit</>
                  )}
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {emergencyContacts.map((contact, index) => (
                  <div key={index} className="p-2 bg-card rounded text-left">
                    {isEditingContacts ? (
                      <div className="space-y-1">
                        <Input
                          placeholder="Name"
                          value={contact.name}
                          onChange={(e) => handleContactChange(index, "name", e.target.value)}
                          className="h-8 text-sm"
                        />
                        <Input
                          placeholder="Phone"
                          type="tel"
                          value={contact.phone}
                          onChange={(e) => handleContactChange(index, "phone", e.target.value)}
                          className="h-8 text-sm"
                        />
                      </div>
                    ) : (
                      <div>
                        <p className="text-sm font-medium truncate">{contact.name || `Contact ${index + 1}`}</p>
                        {contact.phone ? (
                          <a href={`tel:${contact.phone}`} className="text-xs text-primary hover:underline flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {contact.phone}
                          </a>
                        ) : (
                          <span className="text-xs text-muted-foreground">Not set</span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <Button
              variant="emergency"
              size="lg"
              onClick={handleEmergencyAlert}
              className="w-full max-w-md mx-auto text-lg h-16"
            >
              <AlertTriangle className="w-6 h-6 mr-2" />
              ACTIVATE EMERGENCY ALERT
            </Button>

            {showEmergencyInfo && (
              <div className="bg-muted p-6 rounded-lg animate-scale-in space-y-6">
                <h3 className="font-bold text-xl mb-4 text-destructive flex items-center justify-center gap-2">
                  <Heart className="w-6 h-6" />
                  We are here to help you!
                </h3>
                {location && (
                  <p className="text-sm text-muted-foreground mb-4 flex items-center justify-center gap-2">
                    <MapPin className="w-4 h-4" />
                    Your location: {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                  </p>
                )}


                {/* Location Map */}
                {location && (
                  <div className="mt-4">
                    <LocationMap location={location} />
                    <p className="text-xs text-muted-foreground mt-2 text-center">
                      💡 Update your Mapbox token in <code className="bg-muted px-1 py-0.5 rounded">src/config/mapbox.ts</code>
                    </p>
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-4 text-left">
                  <div className="bg-card p-4 rounded-lg">
                    <h4 className="font-semibold mb-2 flex items-center gap-2">
                      <Phone className="w-4 h-4" />
                      Emergency Contacts
                    </h4>
                    <ul className="space-y-1 text-sm">
                      <li>National Emergency: 112</li>
                      <li>Women Helpline: 1091</li>
                      <li>Police: 100</li>
                      <li>Ambulance: 102</li>
                    </ul>
                  </div>
                  <div className="bg-card p-4 rounded-lg">
                    <h4 className="font-semibold mb-2 flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      Nearby Safe Places
                    </h4>
                    <ul className="space-y-1 text-sm">
                      <li>Police Station (0.5 km)</li>
                      <li>Hospital (1.2 km)</li>
                      <li>Women's Shelter (2.3 km)</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Safety Information */}
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="w-6 h-6 text-primary" />
                Safety Tips & Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-muted p-4 rounded-lg">
                <h3 className="font-semibold mb-2">Essential Safety Tips:</h3>
                <ul className="space-y-2 text-sm list-disc list-inside">
                  <li>Always inform someone about your whereabouts</li>
                  <li>Keep emergency contacts on speed dial</li>
                  <li>Trust your instincts and avoid unsafe situations</li>
                  <li>Stay in well-lit and populated areas at night</li>
                  <li>Keep your phone charged and accessible</li>
                </ul>
              </div>

              <div className="bg-muted p-4 rounded-lg">
                <h3 className="font-semibold mb-2">Important Helpline Numbers:</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>National Emergency:</span>
                    <a href="tel:112" className="text-primary hover:underline font-medium">112</a>
                  </div>
                  <div className="flex justify-between">
                    <span>Women Helpline:</span>
                    <a href="tel:1091" className="text-primary hover:underline font-medium">1091</a>
                  </div>
                  <div className="flex justify-between">
                    <span>Domestic Violence:</span>
                    <a href="tel:181" className="text-primary hover:underline font-medium">181</a>
                  </div>
                  <div className="flex justify-between">
                    <span>Cyber Crime:</span>
                    <a href="tel:155620" className="text-primary hover:underline font-medium">1930</a>
                  </div>
                </div>
              </div>

              <div className="aspect-video rounded-lg overflow-hidden">
                <iframe
                  width="100%"
                  height="100%"
                  src="https://www.youtube.com/embed/KVpxP3ZZtAc"
                  title="Women Safety Awareness"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="border-0"
                />
              </div>
            </CardContent>
          </Card>

          {/* User Profile & Live Capture */}
          <div className="space-y-8">
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-6 h-6 text-primary" />
                  Your Profile
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between p-3 bg-muted rounded-lg">
                    <span className="text-muted-foreground">Name:</span>
                    <span className="font-medium">{currentUser.name}</span>
                  </div>
                  <div className="flex justify-between p-3 bg-muted rounded-lg">
                    <span className="text-muted-foreground">Email:</span>
                    <span className="font-medium">{currentUser.email}</span>
                  </div>
                  {currentUser.phone && (
                    <div className="flex justify-between p-3 bg-muted rounded-lg">
                      <span className="text-muted-foreground">Phone:</span>
                      <span className="font-medium">{currentUser.phone}</span>
                    </div>
                  )}
                  {currentUser.address && (
                    <div className="flex justify-between p-3 bg-muted rounded-lg">
                      <span className="text-muted-foreground">Address:</span>
                      <span className="font-medium">{currentUser.address}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>


            <LivePhotoCapture />
          </div>
        </div>

        {/* Live Recording & Feedback Section */}
        <div className="grid lg:grid-cols-2 gap-8 mt-8">
          <LiveVideoRecorder ref={videoRecorderRef} />
          <LiveAudioRecorder ref={audioRecorderRef} />
        </div>

        <div className="mt-8">
          <FeedbackForm />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
