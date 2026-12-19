import { Capacitor, CapacitorHttp } from "@capacitor/core";
export async function api<T>(
  action: string,
  data: object = {},
  signal?: AbortSignal,
): Promise<T> {
  if (Capacitor.isNativePlatform()) {
    const origin = import.meta.env.VITE_API_ORIGIN;
    if (!origin || new URL(origin).protocol !== "https:")
      throw new Error("Configure the HTTPS attendance server.");
    const response = await CapacitorHttp.post({
      url: new URL("/api/" + action, origin).href,
      headers: { "Content-Type": "application/json" },
      data,
      connectTimeout: 10000,
      readTimeout: 15000,
    });
    if (response.status === 401) window.location.replace("/auth");
    if (response.status !== 200 || typeof response.data === "string")
      throw new Error(
        response.data?.error || "Attendance service unavailable.",
      );
    return response.data;
  }
  const response = await fetch("/api/" + action, {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("Attendance service unavailable. Check your connection.");
  }
  const result = await response.json();
  if (response.status === 401) window.location.replace("/auth");
  if (!response.ok) throw new Error(result.error);
  return result;
}
