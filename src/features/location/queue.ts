import type { LocationResult } from "@/lib/native";
import { api } from "@/platform/api";
import { hour } from "./policy";

export function deviceId() {
  let id = localStorage.getItem("attendance-device");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("attendance-device", id);
  }
  return id;
}

type Entry = {
  owner: number;
  id: number;
  timestamp: number;
  due: number;
  key: CryptoKey;
  iv: Uint8Array<ArrayBuffer>;
  ciphertext: ArrayBuffer;
};

let connection: Promise<IDBDatabase>;
function open() {
  if (!connection)
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("attendify-readings", 1);
      request.onupgradeneeded = () => {
        const store = request.result.createObjectStore("pending", {
          keyPath: ["owner", "id", "timestamp"],
        });
        store.createIndex("owner", "owner");
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  return connection;
}

async function transact<T>(
  operation: (store: IDBObjectStore) => IDBRequest<T>,
  mode: IDBTransactionMode = "readonly",
) {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction("pending", mode);
    const request = operation(tx.objectStore("pending"));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error);
  });
}

function metadata({
  owner,
  id,
  timestamp,
  due,
}: Pick<Entry, "owner" | "id" | "timestamp" | "due">) {
  return new TextEncoder().encode(JSON.stringify([owner, id, timestamp, due]));
}

export async function enqueue(
  owner: number,
  id: number,
  start: number,
  point: LocationResult,
) {
  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const due = start + (Math.floor((point.timestamp - start) / hour) + 1) * hour;
  const fields = { owner, id, timestamp: point.timestamp, due };
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: metadata(fields) },
    key,
    new TextEncoder().encode(JSON.stringify(point)),
  );
  await transact((s) => s.add({ ...fields, key, iv, ciphertext }), "readwrite");
}

export async function pending(owner: number): Promise<Entry[]> {
  return transact((s) => s.index("owner").getAll(owner));
}

export async function flush(owner: number, now: number, activeId?: number) {
  const entries = (await pending(owner)).filter(
    (e) => e.id !== activeId || e.due <= now,
  );
  for (const id of new Set(entries.map((e) => e.id))) {
    const batch = entries.filter((e) => e.id === id);
    const points = await Promise.all(
      batch.map(async (e) => {
        const raw = await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: e.iv, additionalData: metadata(e) },
          e.key,
          e.ciphertext,
        );
        return JSON.parse(new TextDecoder().decode(raw));
      }),
    );
    const { accepted } = await api<{ accepted: number[] }>("batch", {
      owner,
      device: deviceId(),
      id,
      points,
    });
    for (const t of accepted) {
      await transact((s) => s.delete([owner, id, t]), "readwrite");
    }
  }
  return entries.length;
}
