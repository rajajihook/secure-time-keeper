export const labels = {
  off: "No location",
  endpoints: "Check-in and checkout only",
  periodic: "Throughout the shift",
};
export type Mode = keyof typeof labels;
export const descriptions: Record<Mode, string> = {
  off: "Selfies only. Attendify won’t ask for your location.",
  endpoints:
    "Location is recorded with your two selfies, at check-in and checkout.",
  periodic:
    "Location is recorded at check-in and checkout and sampled once per 10-minute window while working. Scheduled readings upload hourly. Your manager can also request a fresh location during the shift.",
};
export const minute = 60000;
export const hour = 60 * minute;
export const limit = 9 * hour;
export const interval = 10 * minute;

export function target(
  start: number,
  slot: number,
  last: number,
  random = Math.random,
) {
  const from = Math.max(start + slot * interval, last + 6 * minute);
  const until = start + (slot + 1) * interval;
  // Allow time for a fresh fix before the window ends.
  return from + Math.floor(random() * Math.max(0, until - from - 12000));
}
