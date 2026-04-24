"use client";

import React, { useState, useEffect } from "react";
import { Download } from "lucide-react";

interface SharePageClientProps {
  id: string;
}

export default function SharePageClient({ id }: SharePageClientProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if the photo exists by fetching it
    fetch(`/api/share/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Not found");
        return res.blob();
      })
      .then((blob) => {
        setImageUrl(URL.createObjectURL(blob));
        setLoading(false);
      })
      .catch(() => {
        setError(true);
        setLoading(false);
      });
  }, [id]);

  const handleDownload = () => {
    if (!imageUrl) return;
    const link = document.createElement("a");
    link.href = imageUrl;
    link.download = `photobox-${id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#fff5f9] flex items-center justify-center p-5">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="mb-6 text-center">
          <span className="text-lg font-bold text-pink-500">PhotoBox</span>
        </div>

        {loading ? (
          <div className="flex flex-col items-center gap-3 py-20">
            <div className="size-8 rounded-full border-3 border-pink-200 border-t-pink-500 animate-spin" />
            <span className="text-sm text-gray-400">Memuat foto...</span>
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-white border-2 border-pink-100 p-8 text-center shadow-lg">
            <div className="mb-3 flex justify-center">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-pink-50">
                <svg className="size-6 text-pink-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
            </div>
            <h2 className="text-base font-bold text-gray-800">Foto tidak ditemukan</h2>
            <p className="mt-1.5 text-xs text-gray-400 leading-relaxed">
              Link ini mungkin sudah kadaluarsa. Foto hanya tersedia selama 30 menit setelah dibuat.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Photo */}
            <div className="overflow-hidden rounded-2xl border-2 border-pink-100 bg-white shadow-lg">
              {imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageUrl} alt="Foto dari PhotoBox" className="w-full h-auto" />
              )}
            </div>

            {/* Download button */}
            <button
              onClick={handleDownload}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-purple-500 py-4 text-sm font-bold text-white shadow-md hover:shadow-lg transition-all active:scale-[0.98]"
            >
              <Download className="size-5" />
              Simpan ke HP
            </button>

            <p className="text-center text-[10px] text-gray-300">
              Link ini akan kadaluarsa dalam 30 menit
            </p>
          </div>
        )}

        {/* Footer */}
        <p className="mt-8 text-center text-[10px] text-gray-300">
          Dibuat dengan PhotoBox &mdash; Digital Photo Booth
        </p>
      </div>
    </div>
  );
}
