/**
 * IndexedDB-backed gallery for storing completed photos.
 * Stores photo data URLs with metadata for persistent history.
 */

const DB_NAME = "photobox_gallery";
const DB_VERSION = 1;
const STORE_NAME = "photos";

export interface GalleryPhoto {
  id: string;
  dataUrl: string;
  templateId: string;
  templateName: string;
  caption: string;
  createdAt: number;
  /** Thumbnail (smaller data URL for grid display) */
  thumbUrl: string;
}

/** Open the IndexedDB database */
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("createdAt", "createdAt", { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Generate a thumbnail from a full-size data URL */
function generateThumbnail(
  dataUrl: string,
  maxSize: number = 200
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const scale = Math.min(maxSize / img.width, maxSize / img.height);
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.7));
      } else {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

/** Save a photo to the gallery */
export async function saveToGallery(
  dataUrl: string,
  templateId: string,
  templateName: string,
  caption: string
): Promise<GalleryPhoto> {
  const db = await openDB();
  const thumbUrl = await generateThumbnail(dataUrl);

  const photo: GalleryPhoto = {
    id: `photo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    dataUrl,
    templateId,
    templateName,
    caption,
    createdAt: Date.now(),
    thumbUrl,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const request = store.add(photo);
    request.onsuccess = () => resolve(photo);
    request.onerror = () => reject(request.error);
  });
}

/** Get all photos from gallery, sorted newest first */
export async function getGalleryPhotos(): Promise<GalleryPhoto[]> {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      const photos = request.result as GalleryPhoto[];
      photos.sort((a, b) => b.createdAt - a.createdAt);
      resolve(photos);
    };
    request.onerror = () => reject(request.error);
  });
}

/** Get a single photo by ID (full resolution) */
export async function getGalleryPhoto(
  id: string
): Promise<GalleryPhoto | null> {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(id);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

/** Delete a photo from gallery */
export async function deleteFromGallery(id: string): Promise<void> {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/** Get total count of photos in gallery */
export async function getGalleryCount(): Promise<number> {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const request = store.count();

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Clear all photos from gallery */
export async function clearGallery(): Promise<void> {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const request = store.clear();

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}
