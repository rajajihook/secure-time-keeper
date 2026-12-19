import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { isNative, type LocationResult } from "@/lib/native";
import { api } from "@/platform/api";
import { deviceId, flush } from "../location/queue";
import { limit, type Mode } from "../location/policy";

export type Shift = {
  id: number;
  start: number;
  end: number | null;
  breaks: number;
  mode: Mode;
  updates: (LocationResult & { kind: string })[];
  here: boolean;
  checkedOut: boolean;
  request?: { id: number; name: string };
};
export type Snapshot = {
  shifts: Shift[];
  mode: Mode;
  native: boolean;
  now: number;
  received: number;
};
export type Change = {
  action: "start" | "end";
  photo: string;
  point?: LocationResult;
  id?: number;
  mode: Mode;
};
export function worked(shift: Shift, now: number) {
  return Math.max(
    0,
    Math.min(shift.end ?? now, shift.start + limit) -
      shift.start -
      shift.breaks,
  );
}

export function useShifts(owner: number) {
  const cache = useQueryClient();
  const queryKey = ["attendance", owner];
  const request = async (action: string, body = {}, signal?: AbortSignal) => {
    const snapshot = await api<Snapshot>(
      action,
      { ...body, owner, device: deviceId(), native: isNative() },
      signal,
    );
    return { ...snapshot, received: Date.now() };
  };
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => request("shifts", {}, signal),
    refetchInterval: (q) =>
      q.state.data?.shifts[0]?.mode === "periodic" &&
      !q.state.data?.shifts[0]?.end
        ? 15000
        : 60000,
    retry: 1,
  });
  const change = useMutation({
    scope: { id: "shifts-" + owner },
    mutationFn: async ({ action, ...body }: Change) => {
      if (action === "end" && body.mode === "periodic") {
        try {
          await flush(owner, Date.now());
        } catch {
          toast.warning(
            "Some readings are waiting to sync. Keep this device connected.",
          );
        }
      }
      return request(action, body);
    },
    onSuccess: async (snapshot) => {
      await cache.cancelQueries({ queryKey });
      cache.setQueryData(queryKey, snapshot);
    },
    onError: (error) => {
      toast.error(error.message);
      cache.invalidateQueries({ queryKey });
    },
    gcTime: 0,
    retry: false,
    networkMode: "always",
  });
  return { ...query, change };
}

export function useClock(snapshot: Snapshot) {
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 15000);
    return () => clearInterval(timer);
  }, []);
  return snapshot.now + (Date.now() - snapshot.received);
}
