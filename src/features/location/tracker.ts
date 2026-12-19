import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Capacitor, registerPlugin } from "@capacitor/core";
import type {
  BackgroundGeolocationPlugin,
  Location,
} from "@capacitor-community/background-geolocation";
import { toast } from "sonner";
import { getCurrentLocation, isNative } from "@/lib/native";
import { api } from "@/platform/api";
import type { Snapshot } from "../attendance/shifts";
import { deviceId, enqueue, flush, pending } from "./queue";
import { minute, limit, interval, target } from "./policy";

const notifications = registerPlugin<{
  requestPermissions(): Promise<{ display: string }>;
}>("ShiftNotifications");

const gps = registerPlugin<BackgroundGeolocationPlugin>(
  "BackgroundGeolocation",
);

export function useTracker(owner: number, snapshot: Snapshot) {
  const cache = useQueryClient();
  const active = snapshot.shifts.find((s) => !s.end);
  const id = active?.mode === "periodic" && active.here ? active.id : undefined;
  const latest = useRef(snapshot);
  latest.current = snapshot;
  const [queued, setQueued] = useState(0);
  const [warning, setWarning] = useState("");
  useEffect(() => {
    setWarning("");
    let closed = false;
    let busy = false;
    let syncAfter = 0;
    let retryAfter = 0;
    let lastAnswer = 0;
    let syncing = false;
    let watch: Promise<string> | undefined;
    let lastSample = 0;
    const stopWatch = () => {
      if (watch)
        watch
          .then((id) => gps.removeWatcher({ id }))
          .catch(() => setWarning("Check background location settings."));
      watch = undefined;
    };
    const now = () => Date.now() + latest.current.now - latest.current.received;
    const refresh = () =>
      cache.invalidateQueries({ queryKey: ["attendance", owner] });
    async function sync(timestamp: number, expired: boolean) {
      if (syncing || timestamp < syncAfter) return;
      syncing = true;
      syncAfter = timestamp + 15000;
      try {
        if (
          navigator.onLine &&
          (await flush(owner, timestamp, expired ? undefined : id))
        ) {
          refresh();
          if (!closed) setWarning("");
        }
        if (!closed) setQueued((await pending(owner)).length);
      } catch {
        if (!closed)
          setWarning("Readings waiting to sync. Check storage and connection.");
      } finally {
        syncing = false;
      }
    }
    async function run(fix?: Location) {
      if (closed || busy) return;
      busy = true;
      try {
        const shift = latest.current.shifts.find((s) => s.id === id && !s.end);
        const timestamp = now();
        const expired = shift && timestamp >= shift.start + limit;
        if (expired) stopWatch();
        void sync(timestamp, !!expired);
        if (!shift || expired || closed || (document.hidden && !isNative()))
          return;
        const fresh = async () =>
          fix && fix.time && Math.abs(Date.now() - fix.time) < 10000
            ? {
                latitude: fix.latitude,
                longitude: fix.longitude,
                accuracy: fix.accuracy,
              }
            : getCurrentLocation();
        const req = shift.request;
        if (
          req &&
          lastAnswer !== req.id &&
          !document.hidden &&
          navigator.onLine
        ) {
          lastAnswer = req.id;
          toast.info(req.name + " requested your current work location.");
          const point = await getCurrentLocation();
          if (closed || now() >= shift.start + limit) return;
          await api("answer", {
            owner,
            device: deviceId(),
            id,
            request: req.id,
            point,
          });
          refresh();
        }
        const slot = Math.floor((timestamp - shift.start) / interval);
        if (slot < 0 || timestamp < retryAfter) return;
        const key = "reading-" + owner + "-" + id;
        const saved = localStorage.getItem(key);
        const schedule = saved ? JSON.parse(saved) : null;
        if (!schedule || schedule.slot !== slot) {
          const times = shift.updates
            .filter((p) => p.kind === "scheduled")
            .map((p) => p.timestamp);
          const local = (await pending(owner))
            .filter((e) => e.id === id)
            .map((e) => e.timestamp);
          lastSample = Math.max(lastSample, shift.start, ...times, ...local);
          const done =
            lastSample > shift.start &&
            lastSample >= shift.start + slot * interval;
          localStorage.setItem(
            key,
            JSON.stringify({
              slot,
              done,
              due: target(shift.start, slot, lastSample),
            }),
          );
          return;
        }
        if (schedule.done || timestamp < schedule.due) return;
        const capture = async () => {
          if (closed || localStorage.getItem(key) !== saved) return;
          const point = await fresh();
          const captured = now();
          if (
            closed ||
            (!isNative() && document.hidden) ||
            captured < schedule.due ||
            captured >= shift.start + (slot + 1) * interval
          )
            return;
          await enqueue(owner, id, shift.start, {
            ...point,
            timestamp: captured,
          });
          lastSample = captured;
          localStorage.setItem(
            key,
            JSON.stringify({ ...schedule, done: true }),
          );
          setQueued((await pending(owner)).length);
          setWarning("");
        };
        if (navigator.locks) await navigator.locks.request(key, capture);
        else await capture();
      } catch {
        retryAfter = now() + minute / 2;
        setWarning(
          "Couldn’t save a location. Check permissions, storage and connection.",
        );
      } finally {
        busy = false;
      }
    }
    if (id && isNative()) {
      if (Capacitor.isPluginAvailable("ShiftNotifications")) {
        notifications
          .requestPermissions()
          .then(({ display }) => {
            if (display !== "granted")
              setWarning(
                "Enable notifications to see the background tracking indicator.",
              );
          })
          .catch(() => setWarning("Check notification permissions."));
      }
      watch = gps.addWatcher(
        {
          backgroundTitle: "Attendify • On shift",
          backgroundMessage:
            "Your work location is being sampled until checkout.",
          stale: false,
          distanceFilter: 0,
        },
        (point, error) => {
          if (error)
            setWarning(
              "Background location unavailable. Check device settings.",
            );
          else if (point) run(point);
        },
      );
      watch.catch(() => setWarning("Background location unavailable."));
    }
    const wake = () => {
      syncAfter = 0;
      run();
    };
    run();
    const timer = setInterval(() => run(), id ? 3000 : 60000);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    return () => {
      closed = true;
      clearInterval(timer);
      stopWatch();
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
    };
  }, [owner, id, cache]);
  return { queued, warning };
}
