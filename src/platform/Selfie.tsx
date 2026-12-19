import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

export function Selfie({
  capture,
  cancel,
}: {
  capture: (data: string) => void;
  cancel: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let disposed = false;
    let stream: MediaStream;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    async function open() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
        });
        if (disposed) return stop();
        video.current.srcObject = stream;
        await video.current.play();
      } catch {
        stop();
        if (!disposed) setFailed(true);
      }
    }
    open();
    return () => {
      disposed = true;
      stop();
    };
  }, []);

  function take() {
    const source = video.current;
    if (!source.videoWidth || source.readyState < 2) return setFailed(true);
    const canvas = document.createElement("canvas");
    const scale = Math.min(
      1,
      960 / Math.max(source.videoWidth, source.videoHeight),
    );
    canvas.width = source.videoWidth * scale;
    canvas.height = source.videoHeight * scale;
    canvas
      .getContext("2d")
      .drawImage(source, 0, 0, canvas.width, canvas.height);
    capture(canvas.toDataURL("image/jpeg", 0.82).split(",")[1]);
  }

  return (
    <div className="space-y-4">
      <video
        ref={video}
        muted
        autoPlay
        playsInline
        onPlaying={() => setReady(true)}
        className="w-full max-h-[60dvh] rounded-xl bg-muted -scale-x-100"
      />
      {failed && (
        <p role="alert">
          Camera unavailable. Check site permissions and retry.
        </p>
      )}
      <Button className="w-full" disabled={!ready || failed} onClick={take}>
        Capture selfie
      </Button>
      <Button className="w-full" variant="secondary" onClick={cancel}>
        Cancel
      </Button>
    </div>
  );
}
