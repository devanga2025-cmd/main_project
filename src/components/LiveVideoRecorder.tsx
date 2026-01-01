import { useState, useRef, useImperativeHandle, forwardRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Video, Square, Play, X, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { uploadMedia } from "@/lib/supabase";

export interface LiveVideoRecorderRef {
  startRecording: () => void;
}

export const LiveVideoRecorder = forwardRef<LiveVideoRecorderRef>((props, ref) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordedVideo, setRecordedVideo] = useState<string | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true,
      });
      setStream(mediaStream);

      // Wait for state update, then attach stream and play
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play().catch(err => {
            console.error("Video play error:", err);
          });
        }
      }, 100);

      // Check for supported MIME types
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : 'video/mp4';

      const mediaRecorder = new MediaRecorder(mediaStream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setRecordedVideo(url);
        setRecordedBlob(blob);
        stopStream();
      };

      mediaRecorder.start(1000); // Capture in 1-second chunks for reliability
      setIsRecording(true);
      toast.success("Recording started");
    } catch (error) {
      console.error("Recording error:", error);
      toast.error("Unable to access camera/microphone. Please allow permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      toast.success("Recording stopped");
    }
  };

  const stopStream = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const clearVideo = () => {
    if (recordedVideo) {
      URL.revokeObjectURL(recordedVideo);
    }
    setRecordedVideo(null);
    setRecordedBlob(null);
    toast.info("Video cleared");
  };

  const submitVideo = async () => {
    if (recordedBlob) {
      setIsUploading(true);
      try {
        await uploadMedia(recordedBlob, "video");
        toast.success("Video submitted successfully!");
        if (recordedVideo) {
          URL.revokeObjectURL(recordedVideo);
        }
        setRecordedVideo(null);
        setRecordedBlob(null);
      } catch (error: any) {

        toast.error("Failed to upload video. Please try again.");
      } finally {
        setIsUploading(false);
      }
    }
  };

  useImperativeHandle(ref, () => ({
    startRecording
  }));

  return (
    <Card className="shadow-soft">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Video className="w-6 h-6 text-primary" />
          Live Video Recording
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isRecording && !recordedVideo && (
          <Button onClick={startRecording} className="w-full">
            <Play className="w-4 h-4 mr-2" />
            Start Recording
          </Button>
        )}

        {isRecording && (
          <div className="space-y-4">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full rounded-lg bg-muted aspect-video object-cover"
            />
            <Button onClick={stopRecording} variant="destructive" className="w-full">
              <Square className="w-4 h-4 mr-2" />
              Stop Recording
            </Button>
          </div>
        )}

        {recordedVideo && (
          <div className="space-y-4">
            <video
              src={recordedVideo}
              controls
              className="w-full rounded-lg bg-muted"
            />
            <div className="flex gap-2">
              <Button onClick={submitVideo} className="flex-1" disabled={isUploading}>
                {isUploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                {isUploading ? "Uploading..." : "Submit Video"}
              </Button>
              <Button onClick={clearVideo} variant="outline">
                <X className="w-4 h-4 mr-2" />
                Clear
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
});
