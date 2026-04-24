/**
 * In-memory temporary photo store for QR code sharing.
 * Photos expire after TTL_MS. Ideal for event/kiosk deployments
 * where the server runs continuously on a local machine.
 *
 * NOTE: This store lives in server memory. On serverless platforms
 * (Vercel, etc.), consider using Redis or a cloud storage bucket instead.
 */

interface StoredPhoto {
  dataUrl: string;
  createdAt: number;
}

const TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_ENTRIES = 500;

const store = new Map<string, StoredPhoto>();

/** Cleanup expired entries */
function cleanup() {
  const now = Date.now();
  for (const [id, photo] of store) {
    if (now - photo.createdAt > TTL_MS) {
      store.delete(id);
    }
  }
}

/** Generate a short random ID */
function generateId(): string {
  const chars = "abcdefghijkmnpqrstuvwxyz23456789";
  let id = "";
  for (let i = 0; i < 8; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

/** Store a photo and return its ID */
export function storePhoto(dataUrl: string): string {
  cleanup();

  // Enforce max entries
  if (store.size >= MAX_ENTRIES) {
    const oldest = store.keys().next().value;
    if (oldest) store.delete(oldest);
  }

  const id = generateId();
  store.set(id, { dataUrl, createdAt: Date.now() });
  return id;
}

/** Retrieve a photo by ID */
export function getPhoto(id: string): string | null {
  cleanup();
  const photo = store.get(id);
  if (!photo) return null;

  // Check expiry
  if (Date.now() - photo.createdAt > TTL_MS) {
    store.delete(id);
    return null;
  }

  return photo.dataUrl;
}

/** Get remaining TTL in seconds */
export function getPhotoTTL(id: string): number {
  const photo = store.get(id);
  if (!photo) return 0;
  const remaining = TTL_MS - (Date.now() - photo.createdAt);
  return Math.max(0, Math.floor(remaining / 1000));
}
