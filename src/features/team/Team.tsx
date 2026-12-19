import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { MapPin } from "lucide-react";
import { api } from "@/platform/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { labels, type Mode } from "../location/policy";

import type { LocationResult } from "@/lib/native";

type Member = {
  id: number;
  name: string;
  email: string;
  mode: Mode;
  native: boolean;
  shift?: {
    start: number;
    end: number | null;
    mode: Mode;
    checkedOut: boolean;
  };
  last?: LocationResult;
  status?: string;
};
type TeamData = { company: string; members: Member[] };
type Command = {
  action: "assign" | "locate";
  employee: number;
  mode?: Mode;
  native?: boolean;
};
const date = (t: number) => new Date(t).toLocaleString();

export default function Team({ owner }: { owner: number }) {
  const cache = useQueryClient();
  const queryKey = ["team", owner];
  const team = useQuery({
    queryKey,
    queryFn: ({ signal }) => api<TeamData>("team", { owner }, signal),
    refetchInterval: 10000,
    retry: false,
  });
  const command = useMutation({
    mutationFn: ({ action, ...body }: Command) =>
      api<TeamData>(action, { ...body, owner }),
    onSuccess: async (data, { action }) => {
      await cache.cancelQueries({ queryKey });
      cache.setQueryData(queryKey, data);
      toast.success(
        action === "assign" ? "Saved for the next shift" : "Location requested",
      );
    },
    onError: (e) => toast.error(e.message),
    networkMode: "always",
  });
  return (
    <main className="max-w-5xl mx-auto p-5 space-y-5">
      <Link to="/settings" className="text-primary">
        ← Account
      </Link>
      <div>
        <p className="text-sm text-primary font-semibold">
          {team.data?.company}
        </p>
        <h1 className="text-3xl font-bold">Employee attendance</h1>
      </div>
      <p className="text-muted-foreground">
        Changes apply at the next check-in. Fresh location requests are
        available only during shifts with periodic sampling.
      </p>
      {team.isError && (
        <p role="alert">Team unavailable. Check access or connection.</p>
      )}
      {team.isPending && <p>Loading employees…</p>}
      {!team.data?.members.length && team.isSuccess && (
        <p>No employees enrolled yet.</p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {!team.isError &&
          team.data?.members.map((m) => {
            const active = m.shift && !m.shift.end;
            const assign = (mode: Mode, native: boolean) =>
              command.mutate({
                action: "assign",
                employee: m.id,
                mode,
                native,
              });
            return (
              <Card className="p-5 space-y-4 min-w-0" key={m.id}>
                <div>
                  <h2 className="text-lg font-bold break-words">{m.name}</h2>
                  <p className="text-sm text-muted-foreground break-all">
                    {m.email}
                  </p>
                </div>
                <div className="bg-muted rounded-xl p-3 text-sm space-y-1">
                  <p className="font-semibold">
                    {active
                      ? "On shift"
                      : m.shift
                        ? m.shift.checkedOut
                          ? "Checked out"
                          : "Missing checkout"
                        : "No shifts yet"}
                  </p>
                  {m.shift && (
                    <>
                      <p>In · {date(m.shift.start)}</p>
                      {m.shift.end && <p>End · {date(m.shift.end)}</p>}
                      <p>{labels[m.shift.mode]}</p>
                    </>
                  )}
                  {m.last && (
                    <>
                      <p>Last recorded · {date(m.last.timestamp)}</p>
                      <p>
                        {m.last.latitude.toFixed(5)},{" "}
                        {m.last.longitude.toFixed(5)} ±
                        {Math.round(m.last.accuracy)} m
                      </p>
                    </>
                  )}
                  {m.status && <p role="status">Last request · {m.status}</p>}
                </div>
                <label className="block text-sm">
                  Location for next shift
                  <select
                    className="block w-full mt-1 p-3 rounded-lg border bg-background"
                    value={m.mode}
                    disabled={command.isPending}
                    onChange={(e) => assign(e.target.value as Mode, false)}
                  >
                    {Object.entries(labels).map(([mode, label]) => (
                      <option value={mode} key={mode}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                {m.mode === "periodic" && (
                  <label className="flex gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={!!m.native}
                      disabled={command.isPending}
                      onChange={(e) => assign(m.mode, e.target.checked)}
                    />
                    Require mobile app at check-in
                  </label>
                )}
                <Button
                  variant="secondary"
                  className="w-full"
                  disabled={
                    !active ||
                    m.shift.mode !== "periodic" ||
                    m.status === "Waiting" ||
                    command.isPending
                  }
                  onClick={() =>
                    command.mutate({ action: "locate", employee: m.id })
                  }
                >
                  <MapPin />
                  Check current location
                </Button>
              </Card>
            );
          })}
      </div>
    </main>
  );
}
