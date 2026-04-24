"use client";

import React, { useRef, useCallback, useState, useEffect } from "react";
import Webcam from "react-webcam";
import { PhotoTemplate, CapturedPhoto } from "@/lib/types";
import { FILTER_PRESETS, applyFilter } from "@/lib/filters";
import { cn } from "@/lib/utils";
import { RotateCcw, ArrowLeft, Camera } from "lucide-react";

interface CameraCaptureProps {
  template: PhotoTemplate;
  onComplete: (photos: CapturedPhoto[]) => void;
  onBack: () => void;
}

export default function CameraCapture({
  template,
  onComplete,
  onBack,
}: CameraCaptureProps) {
  const webcamRef = useRef<Webcam>(null);
  const filterCanvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);

  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [currentSlotIndex, setCurrentSlotIndex] = useState(0);
  const [flashActive, setFlashActive] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);

  // Live filter state
  const [liveFilter, setLiveFilter] = useState("original");
  const liveFilterRef = useRef("original"); // ref for rAF loop

  const totalPhotos = template.photoCount;
  const capturedCount = photos.length;
  const allCaptured = capturedCount >= totalPhotos;

  // Keep ref in sync
  useEffect(() => {
    liveFilterRef.current = liveFilter;
  }, [liveFilter]);

  // --- REAL-TIME FILTER RENDERING ---
  const renderFilteredFrame = useCallback(() => {
    const video = webcamRef.current?.video;
    const canvas = filterCanvasRef.current;
    if (!video || !canvas || video.readyState < 2) {
      animFrameRef.current = requestAnimationFrame(renderFilteredFrame);
      return;
    }

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    // Match canvas to video dimensions
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }

    // Draw mirrored frame
    ctx.save();
    ctx.scale(-1, 1);
    ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
    ctx.restore();

    // Apply filter if not original
    if (liveFilterRef.current !== "original") {
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      applyFilter(imageData, liveFilterRef.current);
      ctx.putImageData(imageData, 0, 0);
    }

    animFrameRef.current = requestAnimationFrame(renderFilteredFrame);
  }, []);

  // Start/stop the render loop
  useEffect(() => {
    if (cameraReady) {
      animFrameRef.current = requestAnimationFrame(renderFilteredFrame);
    }
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [cameraReady, renderFilteredFrame]);

  // --- CAPTURE from the filtered canvas ---
  const triggerFlash = useCallback(() => {
    setFlashActive(true);
    setTimeout(() => setFlashActive(false), 180);
  }, []);

  const capturePhoto = useCallback(() => {
    const canvas = filterCanvasRef.current;
    if (!canvas) return;

    triggerFlash();

    // Get the filtered frame as data URL
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);

    setPhotos((prev) => [...prev, { slotId: currentSlotIndex, dataUrl }]);
    setCurrentSlotIndex((prev) => prev + 1);
    setIsCapturing(false);
  }, [currentSlotIndex, triggerFlash]);

  const startCapture = useCallback(() => {
    if (isCapturing || allCaptured) return;
    setIsCapturing(true);
    setCountdown(3);
  }, [isCapturing, allCaptured]);

  // Countdown
  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) { capturePhoto(); setCountdown(null); return; }
    const t = setTimeout(() => setCountdown((p) => (p !== null ? p - 1 : null)), 1000);
    return () => clearTimeout(t);
  }, [countdown, capturePhoto]);

  // Auto-continue
  useEffect(() => {
    if (capturedCount > 0 && capturedCount < totalPhotos && !isCapturing) {
      const t = setTimeout(() => startCapture(), 1200);
      return () => clearTimeout(t);
    }
  }, [capturedCount, totalPhotos, isCapturing, startCapture]);

  // All captured
  useEffect(() => {
    if (allCaptured && photos.length === totalPhotos) {
      const t = setTimeout(() => onComplete(photos), 1200);
      return () => clearTimeout(t);
    }
  }, [allCaptured, photos, totalPhotos, onComplete]);

  const resetCaptures = useCallback(() => {
    setPhotos([]); setCurrentSlotIndex(0); setCountdown(null); setIsCapturing(false);
  }, []);

  const videoConstraints: MediaTrackConstraints = {
    width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user",
  };

  return (
    <div className="mx-auto w-full max-w-xl px-5 py-8">
      {/* Header */}
      <div className="mb-5 flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 hover:text-pink-500 transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          Kembali
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-400">{template.name}</span>
          <div className="flex gap-1">
            {Array.from({ length: totalPhotos }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  "size-2.5 rounded-full border-2 transition-all duration-300",
                  i < capturedCount
                    ? "border-pink-400 bg-pink-400"
                    : i === capturedCount
                    ? "border-pink-300 bg-pink-50 animate-pulse"
                    : "border-pink-100 bg-white"
                )}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Viewfinder */}
      <div
        className="relative overflow-hidden rounded-2xl border-2 bg-white shadow-lg"
        style={{ borderColor: template.theme.accent2 }}
      >
        <div className="relative aspect-[4/3] w-full">
          {/* Hidden webcam (source for frames) */}
          <Webcam
            ref={webcamRef}
            audio={false}
            screenshotFormat="image/jpeg"
            screenshotQuality={0.92}
            videoConstraints={videoConstraints}
            mirrored
            onUserMedia={() => setCameraReady(true)}
            className="absolute inset-0 h-full w-full object-cover"
            style={{ opacity: liveFilter === "original" ? 1 : 0 }}
          />

          {/* Filtered canvas overlay (visible when filter is active) */}
          <canvas
            ref={filterCanvasRef}
            className="absolute inset-0 h-full w-full object-cover"
            style={{ display: liveFilter === "original" ? "none" : "block" }}
          />

          {/* Loading */}
          {!cameraReady && (
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{ backgroundColor: template.theme.paper }}
            >
              <div className="flex flex-col items-center gap-2">
                <div className="size-5 rounded-full border-2 border-pink-200 border-t-pink-400 animate-spin" />
                <span className="text-xs text-gray-400">Memuat kamera...</span>
              </div>
            </div>
          )}

          {/* Flash */}
          <div
            className={cn(
              "pointer-events-none absolute inset-0 bg-white transition-opacity duration-150",
              flashActive ? "opacity-80" : "opacity-0"
            )}
          />

          {/* Countdown */}
          {countdown !== null && countdown > 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/25 backdrop-blur-[2px]">
              <span
                key={countdown}
                className="text-7xl font-extrabold text-white drop-shadow-lg animate-in zoom-in-75 fade-in duration-200"
              >
                {countdown}
              </span>
            </div>
          )}

          {/* All captured */}
          {allCaptured && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-2 animate-in fade-in duration-300">
                <div
                  className="flex size-12 items-center justify-center rounded-full"
                  style={{ backgroundColor: template.theme.accent }}
                >
                  <svg className="size-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span className="text-sm font-bold text-gray-600">Foto selesai!</span>
              </div>
            </div>
          )}

          {/* Photo indicator */}
          {!allCaptured && !countdown && cameraReady && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
              <span
                className="rounded-full px-3 py-1 text-[11px] font-bold text-white backdrop-blur-sm"
                style={{ backgroundColor: `${template.theme.accent}cc` }}
              >
                Foto {capturedCount + 1} dari {totalPhotos}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* LIVE FILTER SELECTOR */}
      <div className="mt-4">
        <div className="flex gap-1.5 overflow-x-auto pb-1 px-1 scrollbar-none">
          {FILTER_PRESETS.map((f) => (
            <button
              key={f.id}
              onClick={() => setLiveFilter(f.id)}
              className={cn(
                "flex-shrink-0 flex flex-col items-center gap-1 rounded-xl px-2 py-1.5 transition-all",
                liveFilter === f.id
                  ? "bg-pink-100 ring-2 ring-pink-400"
                  : "hover:bg-pink-50/50"
              )}
            >
              <div
                className="size-7 rounded-md border-2 shadow-inner"
                style={{
                  backgroundColor: f.previewTint === "transparent" ? "#f5f5f5" : f.previewTint,
                  borderColor: liveFilter === f.id ? template.theme.accent : "#e5e5e5",
                }}
              />
              <span className="text-[9px] font-semibold text-gray-500">{f.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Thumbnails */}
      {capturedCount > 0 && (
        <div className="mt-3 flex justify-center gap-2">
          {photos.map((photo, i) => (
            <div
              key={i}
              className="size-14 overflow-hidden rounded-xl border-2 shadow-sm animate-in slide-in-from-bottom-1 fade-in duration-200"
              style={{ borderColor: template.theme.accent2 }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.dataUrl} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
            </div>
          ))}
        </div>
      )}

      {/* Shutter */}
      <div className="mt-6 flex items-center justify-center gap-4">
        {!allCaptured && (
          <>
            <button
              id="btn-reset-capture"
              onClick={resetCaptures}
              disabled={capturedCount === 0 || isCapturing}
              className="flex items-center gap-1.5 rounded-full border-2 border-pink-100 bg-white px-4 py-2 text-xs font-semibold text-gray-400 shadow-sm hover:border-pink-200 hover:text-pink-500 disabled:opacity-30 transition-all"
            >
              <RotateCcw className="size-3.5" />
              Ulang
            </button>

            <button
              id="btn-take-photo"
              onClick={startCapture}
              disabled={isCapturing || !cameraReady}
              className={cn(
                "relative flex items-center justify-center",
                "size-16 rounded-full transition-all duration-150",
                "hover:scale-105 active:scale-95",
                "disabled:opacity-30 disabled:hover:scale-100",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300 focus-visible:ring-offset-2"
              )}
              style={{
                background: `linear-gradient(135deg, ${template.theme.accent}, ${template.theme.accent2})`,
                boxShadow: `0 4px 20px ${template.theme.accent}40`,
              }}
            >
              <div className="absolute inset-1.5 rounded-full border-[3px] border-white/40" />
              <Camera className="size-5 text-white" />
            </button>

            <div className="w-[72px]" />
          </>
        )}
      </div>
    </div>
  );
}
