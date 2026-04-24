"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  GalleryPhoto,
  getGalleryPhotos,
  deleteFromGallery,
} from "@/lib/gallery-db";
import { cn } from "@/lib/utils";
import {
  X,
  Download,
  Trash2,
  ChevronLeft,
  Image as ImageIcon,
  AlertCircle,
} from "lucide-react";

interface GalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function GalleryModal({ isOpen, onClose }: GalleryModalProps) {
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryPhoto | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getGalleryPhotos();
      setPhotos(result);
    } catch {
      console.error("Failed to load gallery");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadPhotos();
      setSelectedPhoto(null);
    }
  }, [isOpen, loadPhotos]);

  const handleDelete = async (id: string) => {
    try {
      await deleteFromGallery(id);
      setPhotos((prev) => prev.filter((p) => p.id !== id));
      if (selectedPhoto?.id === id) setSelectedPhoto(null);
      setDeleteConfirm(null);
    } catch {
      console.error("Failed to delete photo");
    }
  };

  const handleDownload = (photo: GalleryPhoto) => {
    const link = document.createElement("a");
    link.href = photo.dataUrl;
    link.download = `photobox-${photo.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatDate = (ts: number) => {
    return new Date(ts).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className={cn(
          "relative z-10 flex flex-col",
          "w-full max-w-lg max-h-[85vh]",
          "rounded-t-3xl sm:rounded-3xl",
          "bg-white shadow-2xl",
          "animate-in slide-in-from-bottom-4 fade-in duration-300"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-pink-50 px-5 py-4">
          {selectedPhoto ? (
            <button
              onClick={() => setSelectedPhoto(null)}
              className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 hover:text-pink-500"
            >
              <ChevronLeft className="size-3.5" />
              Kembali
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <ImageIcon className="size-4 text-pink-400" />
              <span className="text-sm font-bold text-gray-800">
                Galeri Foto
              </span>
              {photos.length > 0 && (
                <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-bold text-pink-500">
                  {photos.length}
                </span>
              )}
            </div>
          )}
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-gray-300 hover:bg-pink-50 hover:text-pink-500 transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="size-6 rounded-full border-2 border-pink-200 border-t-pink-400 animate-spin" />
            </div>
          ) : selectedPhoto ? (
            /* Detail view */
            <div className="flex flex-col gap-4 animate-in fade-in duration-200">
              <div className="overflow-hidden rounded-2xl border-2 border-pink-100 shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedPhoto.dataUrl}
                  alt="Foto"
                  className="w-full h-auto"
                />
              </div>

              <div className="flex flex-col gap-1.5 px-1">
                <span className="text-xs font-bold text-gray-700">
                  {selectedPhoto.templateName}
                </span>
                {selectedPhoto.caption && (
                  <span className="text-xs text-gray-400 italic">
                    &ldquo;{selectedPhoto.caption}&rdquo;
                  </span>
                )}
                <span className="text-[10px] text-gray-300">
                  {formatDate(selectedPhoto.createdAt)}
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleDownload(selectedPhoto)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-500 py-3 text-xs font-bold text-white shadow-sm hover:shadow-md transition-all"
                >
                  <Download className="size-3.5" />
                  Download
                </button>

                {deleteConfirm === selectedPhoto.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleDelete(selectedPhoto.id)}
                      className="rounded-xl bg-red-500 px-4 py-3 text-xs font-bold text-white hover:bg-red-400 transition-colors"
                    >
                      Hapus
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(null)}
                      className="rounded-xl bg-gray-100 px-4 py-3 text-xs font-bold text-gray-500 hover:bg-gray-200 transition-colors"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setDeleteConfirm(selectedPhoto.id)}
                    className="flex items-center justify-center gap-2 rounded-xl border-2 border-red-100 px-4 py-3 text-xs font-bold text-red-400 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </div>
            </div>
          ) : photos.length === 0 ? (
            /* Empty state */
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-pink-50">
                <ImageIcon className="size-6 text-pink-300" />
              </div>
              <span className="text-sm font-bold text-gray-400">
                Belum ada foto
              </span>
              <span className="mt-1 text-xs text-gray-300">
                Foto yang kamu buat akan tersimpan di sini.
              </span>
            </div>
          ) : (
            /* Photo grid */
            <div className="grid grid-cols-3 gap-2">
              {photos.map((photo) => (
                <button
                  key={photo.id}
                  onClick={() => setSelectedPhoto(photo)}
                  className="group relative aspect-[3/4] overflow-hidden rounded-xl border-2 border-pink-50 bg-pink-50/30 shadow-sm transition-all hover:border-pink-200 hover:shadow-md hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.thumbUrl}
                    alt={photo.templateName}
                    className="h-full w-full object-cover"
                  />

                  {/* Hover overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="absolute bottom-1.5 left-2 right-2">
                      <span className="block text-[9px] font-bold text-white truncate">
                        {photo.templateName}
                      </span>
                      <span className="block text-[8px] text-white/60">
                        {formatDate(photo.createdAt)}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer hint */}
        {!selectedPhoto && photos.length > 0 && (
          <div className="border-t border-pink-50 px-5 py-3 flex items-center gap-1.5">
            <AlertCircle className="size-3 text-gray-300" />
            <span className="text-[10px] text-gray-300">
              Foto tersimpan di browser ini. Menghapus data browser akan menghapus galeri.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
