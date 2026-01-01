import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Camera, X, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { uploadMedia } from "@/lib/supabase";

export const LivePhotoCapture = () => {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      setStream(mediaStream);
      // Wait for next render cycle, then attach stream and play
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play().catch(err => {
            console.error("Video play error:", err);
          });
        }
      }, 100);
      toast.success("Camera started");
    } catch (error) {
      console.error("Camera error:", error);
      toast.error("Unable to access camera. Please allow camera permissions.");
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext("2d");
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const photoData = canvasRef.current.toDataURL("image/png");
        setCapturedPhoto(photoData);

        canvasRef.current.toBlob((blob) => {
          if (blob) setCapturedBlob(blob);
        }, "image/png");

        stopCamera();
        toast.success("Photo captured successfully");
      }
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const clearPhoto = () => {
    setCapturedPhoto(null);
    setCapturedBlob(null);
    toast.info("Photo cleared");
  };

  const submitPhoto = async () => {
    if (capturedBlob) {
      setIsUploading(true);
      try {
        await uploadMedia(capturedBlob, "photo");
        toast.success("Photo submitted successfully!");
        setCapturedPhoto(null);
        setCapturedBlob(null);
      } catch (error: any) {

        console.error("Upload error details:", error);
        toast.error(`Failed to upload photo: ${error.message || "Unknown error"}`);
      } finally {
        setIsUploading(false);
      }
    }
  };

  return (
    <Card className="shadow-soft">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Camera className="w-6 h-6 text-primary" />
          Live Photo Capture
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!stream && !capturedPhoto && (
          <Button onClick={startCamera} className="w-full">
            <Camera className="w-4 h-4 mr-2" />
            Start Camera
          </Button>
        )}

        {stream && (
          <div className="space-y-4">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full rounded-lg bg-muted aspect-video object-cover"
            />
            <div className="flex gap-2">
              <Button onClick={capturePhoto} className="flex-1">
                Capture Photo
              </Button>
              <Button onClick={stopCamera} variant="outline">
                Cancel
              </Button>
            </div>
          </div>
        )}

        {capturedPhoto && (
          <div className="space-y-4">
            <img src={capturedPhoto} alt="Captured" className="w-full rounded-lg" />
            <div className="flex gap-2">
              <Button onClick={submitPhoto} className="flex-1" disabled={isUploading}>
                {isUploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                {isUploading ? "Uploading..." : "Submit Photo"}
              </Button>
              <Button onClick={clearPhoto} variant="outline">
                <X className="w-4 h-4 mr-2" />
                Clear
              </Button>
            </div>
          </div>
        )}

        <canvas ref={canvasRef} className="hidden" />
      </CardContent>
    </Card>
  );
};
