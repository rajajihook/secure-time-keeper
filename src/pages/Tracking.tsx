import { useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MobileLayout } from "@/components/MobileLayout";
import { StatusBadge } from "@/components/StatusBadge";
import {
  worked,
  type Shift,
  type useShifts,
} from "@/features/attendance/shifts";
import { labels, minute, limit } from "@/features/location/policy";
import { isNative } from "@/lib/native";
import Attendance from "./Attendance";

export default function Tracking({
  shift,
  now,
  change,
  name,
  queued,
}: {
  shift: Shift;
  now: number;
  change: ReturnType<typeof useShifts>["change"];
  name: string;
  queued: number;
}) {
  const [ending, setEnding] = useState(false);
  const minutes = Math.floor(worked(shift, now) / minute);
  const time = (ms: number) =>
    new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const periodic = shift.mode === "periodic";
  if (ending)
    return (
      <Attendance
        name={name}
        mode={shift.mode}
        shiftId={shift.id}
        change={change}
        cancel={() => setEnding(false)}
      />
    );
  return (
    <MobileLayout className="safe-top safe-bottom">
      <div className="p-5 space-y-5">
        <nav className="flex justify-between items-center text-primary">
          <StatusBadge variant="active" pulse>
            On shift
          </StatusBadge>
          <Link to="/history">History</Link>
          <Link to="/settings">Account</Link>
        </nav>
        <Card variant="gradient" className="p-6 space-y-3">
          <h1 className="text-muted-foreground">Time on shift</h1>
          <p className="font-bold text-4xl">
            {Math.floor(minutes / 60)}h {minutes % 60}m
          </p>
          <progress
            className="w-full accent-primary"
            max={limit}
            value={worked(shift, now)}
          />
          <div className="flex justify-between text-sm">
            <span>Started {time(shift.start)}</span>
            <span>Limit {time(shift.start + limit)}</span>
          </div>
        </Card>
        <Card className="p-5 space-y-3">
          <h2 className="font-semibold">{labels[shift.mode]}</h2>
          {periodic &&
            (shift.here ? (
              <>
                <p className="text-sm">
                  {isNative()
                    ? "Background sampling requested."
                    : "Keep this page visible for GPS readings."}{" "}
                  Scheduled readings upload hourly and at checkout.
                </p>
                <p className="text-sm text-muted-foreground">
                  {queued} pending on this device
                </p>
              </>
            ) : (
              <p>Use the device you checked in on for tracking and checkout.</p>
            ))}
          {shift.mode !== "off" && (
            <p className="text-sm">
              {shift.updates.length} readings saved on server
            </p>
          )}
          {shift.updates
            .filter((p) => p.kind === "requested")
            .map((p) => (
              <p className="text-sm" key={p.timestamp}>
                Manager request answered at {time(p.timestamp)}
              </p>
            ))}
        </Card>
        <p className="text-sm text-muted-foreground">
          Check out with a selfie before the nine-hour limit. Otherwise your
          shift closes with a missing checkout.
        </p>
        <Button
          className="w-full"
          size="lg"
          disabled={periodic && !shift.here}
          onClick={() => setEnding(true)}
        >
          Check out
        </Button>
      </div>
    </MobileLayout>
  );
}
