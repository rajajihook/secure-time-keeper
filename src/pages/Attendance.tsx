import { useState } from "react";
import { Link } from "react-router-dom";
import { Camera, MapPin, UserRound, History } from "lucide-react";
import { toast } from "sonner";
import { Selfie } from "@/platform/Selfie";
import { getCurrentLocation, capturePhoto, isNative } from "@/lib/native";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MobileLayout } from "@/components/MobileLayout";
import { labels, descriptions, type Mode } from "@/features/location/policy";
import type { useShifts } from "@/features/attendance/shifts";

type Props = {
  name: string;
  mode: Mode;
  change: ReturnType<typeof useShifts>["change"];
  shiftId?: number;
  cancel?: () => void;
  nativeOnly?: boolean;
};

export default function Attendance({
  name,
  mode,
  change,
  shiftId,
  cancel,
  nativeOnly,
}: Props) {
  const [camera, setCamera] = useState(false);
  const [photo, setPhoto] = useState("");
  const [busy, setBusy] = useState(false);
  const waiting = busy || change.isPending;
  const blocked = nativeOnly && !isNative();
  const title = shiftId ? "Check out" : "Check in";
  const preview = (data: string) => {
    setPhoto(data);
    setCamera(false);
  };
  async function open() {
    if (!isNative()) return setCamera(true);
    setBusy(true);
    try {
      preview((await capturePhoto()).base64);
    } catch {
      toast.error("Camera unavailable. Check permissions and try again.");
    } finally {
      setBusy(false);
    }
  }
  async function confirm() {
    setBusy(true);
    try {
      const point = mode === "off" ? undefined : await getCurrentLocation();
      change.mutate({
        action: shiftId ? "end" : "start",
        id: shiftId,
        mode,
        photo,
        point,
      });
    } catch {
      toast.error(
        "A fresh location is required. Enable location access and retry.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <MobileLayout className="safe-top safe-bottom">
      <div className="p-5 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Workday</p>
            <h1 className="font-bold text-xl break-all">{name}</h1>
          </div>
          <Link
            aria-label="Account"
            to="/settings"
            className="rounded-full bg-primary/10 p-3 text-primary"
          >
            <UserRound />
          </Link>
        </div>
        {camera ? (
          <Selfie capture={preview} cancel={() => setCamera(false)} />
        ) : (
          <>
            <Card variant="gradient" className="p-5 space-y-2">
              <p className="text-muted-foreground">
                {new Date().toLocaleDateString([], { dateStyle: "full" })}
              </p>
              <h2 className="text-3xl font-bold">{title}</h2>
              <p className="text-sm">
                Confirm your selfie to {shiftId ? "end" : "start"} your shift.
                The photo will be saved to your attendance record.
              </p>
            </Card>
            {photo && (
              <img
                className="w-full max-h-[42dvh] object-contain rounded-xl"
                src={"data:image/jpeg;base64," + photo}
                alt="Review selfie"
              />
            )}
            <Card className="p-5 space-y-2">
              <h3 className="flex items-center gap-2 font-semibold">
                <MapPin className="text-primary w-5" />
                {labels[mode]}
              </h3>
              <p className="text-sm text-muted-foreground">
                {descriptions[mode]}
              </p>
              {mode === "periodic" && !isNative() && (
                <p className="text-sm">
                  {blocked
                    ? "Use the mobile app for this assignment."
                    : "Keep this page visible. Closing or hiding it can cause missed readings."}
                </p>
              )}
            </Card>
            {!blocked &&
              (!photo ? (
                <Button
                  size="lg"
                  className="w-full"
                  disabled={waiting}
                  onClick={open}
                >
                  <Camera />
                  Take {shiftId ? "checkout" : "check-in"} selfie
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button variant="secondary" disabled={waiting} onClick={open}>
                    Retake
                  </Button>
                  <Button
                    className="flex-1"
                    disabled={waiting}
                    onClick={confirm}
                  >
                    {waiting ? "Saving…" : "Confirm " + title.toLowerCase()}
                  </Button>
                </div>
              ))}
            {shiftId ? (
              <Button
                variant="ghost"
                className="w-full"
                disabled={waiting}
                onClick={cancel}
              >
                Return to shift
              </Button>
            ) : (
              <Link
                className="flex justify-center gap-2 text-primary"
                to="/history"
              >
                <History size={20} />
                Attendance history
              </Link>
            )}
          </>
        )}
      </div>
    </MobileLayout>
  );
}
