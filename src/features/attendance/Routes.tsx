import { Navigate, Route, Routes } from "react-router-dom";
import Attendance from "@/pages/Attendance";
import Tracking from "@/pages/Tracking";
import History from "@/pages/History";
import Settings from "@/pages/Settings";
import type { ReactNode } from "react";
import type { User } from "../auth/session";
import { useTracker } from "../location/tracker";
import { useShifts, useClock } from "./shifts";

export default function AttendanceRoutes({
  user,
  children,
}: {
  user: User;
  children?: ReactNode;
}) {
  const query = useShifts(user.id);
  if (!query.data)
    return (
      <div className="p-8 text-center">
        {query.isError ? (
          <button onClick={() => query.refetch()}>
            Couldn’t load shifts. Retry
          </button>
        ) : (
          "Loading shifts…"
        )}
      </div>
    );
  return (
    <ShiftRoutes query={query} user={user}>
      {children}
    </ShiftRoutes>
  );
}

function ShiftRoutes({
  query,
  user,
  children,
}: {
  query: ReturnType<typeof useShifts>;
  user: User;
  children?: ReactNode;
}) {
  const { data, change } = query;
  const active = data.shifts.find((s) => !s.end);
  const now = useClock(data);
  const { queued, warning } = useTracker(user.id, data);
  const home = active ? "/tracking" : "/attendance";
  return (
    <>
      {query.isError && (
        <p role="alert" className="text-center bg-warning/20">
          Couldn’t sync. Showing last saved data.
        </p>
      )}
      {warning && active?.mode === "periodic" && (
        <p role="alert" className="text-center p-2 bg-warning/20">
          {warning}
        </p>
      )}
      <Routes>
        <Route
          path="/settings"
          element={<Settings user={user} active={!!active} />}
        />
        {children}
        <Route
          path="/attendance"
          element={
            active ? (
              <Navigate replace to={home} />
            ) : (
              <Attendance
                key={data.mode}
                name={user.name}
                mode={data.mode}
                nativeOnly={data.native}
                change={change}
              />
            )
          }
        />
        <Route
          path="/tracking"
          element={
            active ? (
              <Tracking
                name={user.name}
                queued={queued}
                shift={active}
                now={now}
                change={change}
              />
            ) : (
              <Navigate replace to="/history" />
            )
          }
        />
        <Route
          path="/history"
          element={<History shifts={data.shifts} now={now} home={home} />}
        />
        <Route
          path="*"
          element={
            <Navigate
              replace
              to={active || user.role === "employee" ? home : "/team"}
            />
          }
        />
      </Routes>
    </>
  );
}
