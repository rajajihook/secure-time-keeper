import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { MobileLayout } from "@/components/MobileLayout";
import { worked, type Shift } from "@/features/attendance/shifts";

const time = (ms: number) =>
  new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export default function History({
  shifts,
  now,
  home,
}: {
  shifts: Shift[];
  now: number;
  home: string;
}) {
  return (
    <MobileLayout className="p-5 safe-top space-y-4">
      <Link className="text-primary" to={home}>
        ← Workday
      </Link>
      <h1 className="text-2xl font-bold">Attendance history</h1>
      {!shifts.length && <p>No check-ins yet.</p>}
      {shifts.map((shift) => {
        const minutes = Math.floor(worked(shift, now) / 60000);
        return (
          <Card className="p-5 space-y-3" key={shift.id}>
            <div className="flex justify-between font-semibold">
              <span>{new Date(shift.start).toLocaleDateString()}</span>
              <span>
                {Math.floor(minutes / 60)}h {minutes % 60}m
              </span>
            </div>
            <p>
              {time(shift.start)} –{" "}
              {shift.end ? time(shift.end) : "In progress"}
            </p>
            {!!shift.end && !shift.checkedOut && (
              <p className="text-sm">Checkout selfie missing</p>
            )}
            {shift.mode !== "off" && (
              <details className="text-sm text-muted-foreground">
                <summary className="cursor-pointer">
                  Location readings ({shift.updates.length})
                </summary>
                {shift.updates.map((p) => (
                  <p className="mt-2" key={p.timestamp}>
                    {p.kind} · {time(p.timestamp)} · {p.latitude.toFixed(5)},{" "}
                    {p.longitude.toFixed(5)} ±{Math.round(p.accuracy)}m
                  </p>
                ))}
              </details>
            )}
          </Card>
        );
      })}
    </MobileLayout>
  );
}
