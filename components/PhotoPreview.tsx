"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { PhotoTemplate, CapturedPhoto } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { roundedRect, drawDecorations } from "@/lib/canvas-utils";
import { FILTER_PRESETS, applyFilter } from "@/lib/filters";
import {
  STICKER_CATALOG,
  BG_COLOR_OPTIONS,
  PlacedSticker,
} from "@/lib/stickers";
import { StickerOverlay } from "@/components/DraggableSticker";
import {
  ArrowLeft,
  ArrowRight,
  Palette,
  Sparkles,
  Sticker,
  SlidersHorizontal,
  Type,
  Trash2,
} from "lucide-react";

interface PhotoPreviewProps {
  template: PhotoTemplate;
  photos: CapturedPhoto[];
  onContinue: (compositeDataUrl: string, templateName: string, caption: string) => void;
  onBack: () => void;
}

type EditorTab = "filter" | "sticker" | "bg" | "caption";

const STICKER_CATEGORIES = [
  { key: "cute" as const, label: "Cute" },
  { key: "love" as const, label: "Love" },
  { key: "fun" as const, label: "Fun" },
  { key: "nature" as const, label: "Nature" },
  { key: "text" as const, label: "Text" },
];

export default function PhotoPreview({
  template,
  photos,
  onContinue,
  onBack,
}: PhotoPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [caption, setCaption] = useState("");
  const [isRendering, setIsRendering] = useState(true);
  const [activeTab, setActiveTab] = useState<EditorTab>("filter");

  // Filter
  const [selectedFilter, setSelectedFilter] = useState("original");

  // Stickers (draggable)
  const [placedStickers, setPlacedStickers] = useState<PlacedSticker[]>([]);
  const [stickerCategory, setStickerCategory] = useState<
    "cute" | "love" | "fun" | "nature" | "text"
  >("cute");

  // Background
  const [bgColorOverride, setBgColorOverride] = useState("");

  const theme = template.theme;
  const captionHeight = 80;

  // Add sticker at center
  const addSticker = useCallback((char: string, stickerId: string) => {
    const newSticker: PlacedSticker = {
      stickerId,
      char,
      xPct: 30 + Math.random() * 40,
      yPct: 20 + Math.random() * 40,
      size: char.length > 2 ? 22 : 32,
      rotation: Math.random() * 20 - 10,
    };
    setPlacedStickers((prev) => [...prev, newSticker]);
  }, []);

  const updateSticker = useCallback(
    (index: number, updates: Partial<PlacedSticker>) => {
      setPlacedStickers((prev) =>
        prev.map((s, i) => (i === index ? { ...s, ...updates } : s))
      );
    },
    []
  );

  const deleteSticker = useCallback((index: number) => {
    setPlacedStickers((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const clearStickers = useCallback(() => {
    setPlacedStickers([]);
  }, []);

  // --- RENDER CANVAS (without stickers — stickers are overlay) ---
  const renderBase = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    setIsRendering(true);
    const totalH = template.canvasHeight + captionHeight;
    canvas.width = template.canvasWidth;
    canvas.height = totalH;

    const paperColor = bgColorOverride || theme.paper;
    ctx.fillStyle = paperColor;
    ctx.fillRect(0, 0, canvas.width, totalH);

    const isDark = isDarkColor(paperColor);
    const borderColor = isDark ? "rgba(255,255,255,0.15)" : theme.accent2;
    const dotBorder = isDark ? "rgba(255,255,255,0.1)" : theme.accent;
    const textColor = isDark ? "#ffffff" : theme.text;

    // Outer border
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 3;
    roundedRect(ctx, 4, 4, canvas.width - 8, totalH - 8, 14);
    ctx.stroke();

    // Inner dotted border
    ctx.save();
    ctx.strokeStyle = dotBorder;
    ctx.globalAlpha = 0.2;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    roundedRect(ctx, 12, 12, canvas.width - 24, totalH - 24, 10);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Decorations
    drawDecorations(
      ctx, canvas.width, totalH, theme.deco,
      isDark ? "rgba(255,255,255,0.5)" : theme.accent,
      isDark ? "rgba(255,255,255,0.3)" : theme.accent2
    );

    // Load images
    const loadImage = (src: string): Promise<HTMLImageElement> =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

    for (const slot of template.slots) {
      const photo = photos.find((p) => p.slotId === slot.id);
      if (!photo) continue;

      try {
        const img = await loadImage(photo.dataUrl);
        const sx = (slot.x / 100) * template.canvasWidth;
        const sy = (slot.y / 100) * template.canvasHeight;
        const sw = (slot.width / 100) * template.canvasWidth;
        const sh = (slot.height / 100) * template.canvasHeight;
        const r = 8;

        // White frame shadow
        ctx.save();
        ctx.shadowColor = isDark ? "rgba(0,0,0,0.3)" : "rgba(0,0,0,0.08)";
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 3;
        ctx.fillStyle = isDark ? "rgba(255,255,255,0.1)" : "#fff";
        roundedRect(ctx, sx - 3, sy - 3, sw + 6, sh + 6, r + 2);
        ctx.fill();
        ctx.restore();

        // Frame border
        ctx.save();
        ctx.strokeStyle = isDark ? "rgba(255,255,255,0.15)" : theme.accent;
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 2;
        roundedRect(ctx, sx - 3, sy - 3, sw + 6, sh + 6, r + 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.restore();

        // Draw photo w/ filter into tmp canvas
        const tmpCanvas = document.createElement("canvas");
        tmpCanvas.width = sw;
        tmpCanvas.height = sh;
        const tmpCtx = tmpCanvas.getContext("2d");
        if (tmpCtx) {
          const ia = img.width / img.height;
          const sa = sw / sh;
          let dw: number, dh: number, dx: number, dy: number;
          if (ia > sa) { dh = sh; dw = sh * ia; dx = (sw - dw) / 2; dy = 0; }
          else { dw = sw; dh = sw / ia; dx = 0; dy = (sh - dh) / 2; }
          tmpCtx.drawImage(img, dx, dy, dw, dh);

          if (selectedFilter !== "original") {
            const imgData = tmpCtx.getImageData(0, 0, sw, sh);
            applyFilter(imgData, selectedFilter);
            tmpCtx.putImageData(imgData, 0, 0);
          }

          ctx.save();
          roundedRect(ctx, sx, sy, sw, sh, r);
          ctx.clip();
          ctx.drawImage(tmpCanvas, sx, sy);
          ctx.restore();
        }
      } catch {
        const sx = (slot.x / 100) * template.canvasWidth;
        const sy = (slot.y / 100) * template.canvasHeight;
        const sw = (slot.width / 100) * template.canvasWidth;
        const sh = (slot.height / 100) * template.canvasHeight;
        ctx.fillStyle = theme.accent2;
        ctx.globalAlpha = 0.2;
        roundedRect(ctx, sx, sy, sw, sh, 8);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // Caption
    if (caption.trim()) {
      const fs = Math.max(15, template.canvasWidth * 0.035);
      ctx.fillStyle = textColor;
      ctx.font = `600 ${fs}px "Poppins", system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(caption, template.canvasWidth / 2, template.canvasHeight + captionHeight / 2, template.canvasWidth - 60);
    }

    // Date
    const dateStr = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
    ctx.fillStyle = textColor;
    ctx.globalAlpha = 0.25;
    ctx.font = `500 ${Math.max(10, template.canvasWidth * 0.02)}px "Poppins", system-ui, sans-serif`;
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.fillText(dateStr, template.canvasWidth - 18, totalH - 12);
    ctx.globalAlpha = 1;

    setIsRendering(false);
  }, [template, photos, caption, theme, captionHeight, selectedFilter, bgColorOverride]);

  useEffect(() => { renderBase(); }, [renderBase]);

  // --- FINAL RENDER (bake stickers into canvas) ---
  const renderFinal = useCallback(async (): Promise<string> => {
    // First ensure base is rendered
    await renderBase();

    const canvas = canvasRef.current;
    if (!canvas) return "";
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    const totalH = template.canvasHeight + captionHeight;

    // Draw stickers onto canvas
    for (const sticker of placedStickers) {
      const x = (sticker.xPct / 100) * canvas.width;
      const y = (sticker.yPct / 100) * totalH;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((sticker.rotation * Math.PI) / 180);

      if (sticker.char.length > 2) {
        ctx.font = `800 ${sticker.size}px "Poppins", system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const metrics = ctx.measureText(sticker.char);
        const bw = metrics.width + 16;
        const bh = sticker.size + 8;
        ctx.fillStyle = theme.accent;
        ctx.globalAlpha = 0.85;
        roundedRect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#fff";
        ctx.fillText(sticker.char, 0, 1);
      } else {
        ctx.font = `${sticker.size}px serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(sticker.char, 0, 0);
      }
      ctx.restore();
    }

    return canvas.toDataURL("image/png");
  }, [renderBase, placedStickers, template, captionHeight, theme]);

  const handleContinue = async () => {
    const finalUrl = await renderFinal();
    if (finalUrl) onContinue(finalUrl, template.name, caption);
  };

  // Display sizing
  const maxW = 360;
  const fullH = template.canvasHeight + captionHeight;
  const sc = Math.min(1, maxW / template.canvasWidth);
  const dw = template.canvasWidth * sc;
  const dh = fullH * sc;

  const tabs: { key: EditorTab; label: string; icon: React.ReactNode }[] = [
    { key: "filter", label: "Filter", icon: <SlidersHorizontal className="size-4" /> },
    { key: "sticker", label: "Sticker", icon: <Sticker className="size-4" /> },
    { key: "bg", label: "Warna", icon: <Palette className="size-4" /> },
    { key: "caption", label: "Caption", icon: <Type className="size-4" /> },
  ];

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 hover:text-pink-500 transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          Foto ulang
        </button>
        <span className="text-xs font-bold text-pink-400">Editor</span>
      </div>

      <div className="flex flex-col items-center gap-5 lg:flex-row lg:items-start lg:justify-center">
        {/* Canvas + sticker overlay */}
        <div className="relative flex-shrink-0">
          <div
            className={cn(
              "relative overflow-visible rounded-2xl border-2 bg-white shadow-lg",
              "transition-opacity duration-200",
              isRendering ? "opacity-50" : "opacity-100"
            )}
            style={{ width: dw, height: dh, borderColor: template.theme.accent2 }}
          >
            <canvas
              ref={canvasRef}
              className="h-full w-full rounded-xl"
              style={{ width: dw, height: dh }}
            />

            {/* Draggable sticker overlay */}
            <StickerOverlay
              stickers={placedStickers}
              containerWidth={dw}
              containerHeight={dh}
              onUpdateSticker={updateSticker}
              onDeleteSticker={deleteSticker}
              accentColor={template.theme.accent}
            />
          </div>

          {/* Sticker hint */}
          {placedStickers.length > 0 && (
            <p className="mt-2 text-center text-[10px] text-gray-300">
              Seret sticker untuk pindahkan. Tap untuk edit.
            </p>
          )}
        </div>

        {/* Editor panel */}
        <div className="w-full max-w-sm flex-1">
          {/* Tab bar */}
          <div className="flex rounded-xl bg-white border border-pink-100 p-1 shadow-sm mb-4">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-[11px] font-bold transition-all",
                  activeTab === tab.key
                    ? "bg-pink-500 text-white shadow-sm"
                    : "text-gray-400 hover:text-pink-500"
                )}
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="rounded-xl bg-white border border-pink-100 p-4 shadow-sm min-h-[180px]">
            {/* FILTER */}
            {activeTab === "filter" && (
              <div>
                <p className="text-[11px] font-semibold text-gray-400 mb-3">Pilih filter foto</p>
                <div className="grid grid-cols-5 gap-2">
                  {FILTER_PRESETS.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setSelectedFilter(f.id)}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-xl p-2 transition-all",
                        selectedFilter === f.id ? "bg-pink-50 ring-2 ring-pink-400" : "hover:bg-pink-50/50"
                      )}
                    >
                      <div
                        className="size-9 rounded-lg border-2 shadow-inner"
                        style={{
                          backgroundColor: f.previewTint === "transparent" ? "#f5f5f5" : f.previewTint,
                          borderColor: selectedFilter === f.id ? template.theme.accent : "#e5e5e5",
                        }}
                      />
                      <span className="text-[10px] font-semibold text-gray-500 leading-tight">{f.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* STICKER */}
            {activeTab === "sticker" && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[11px] font-semibold text-gray-400">
                    Tap untuk menambahkan, lalu seret di canvas
                  </p>
                  <button
                    onClick={clearStickers}
                    disabled={placedStickers.length === 0}
                    className="rounded-md p-1 text-gray-300 hover:text-pink-500 disabled:opacity-30"
                    title="Hapus semua"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>

                <div className="flex gap-1 mb-3 overflow-x-auto">
                  {STICKER_CATEGORIES.map((cat) => (
                    <button
                      key={cat.key}
                      onClick={() => setStickerCategory(cat.key)}
                      className={cn(
                        "whitespace-nowrap rounded-full px-3 py-1 text-[10px] font-bold transition-all",
                        stickerCategory === cat.key ? "bg-pink-100 text-pink-600" : "text-gray-400 hover:text-pink-500"
                      )}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-6 gap-1.5">
                  {STICKER_CATALOG.filter((s) => s.category === stickerCategory).map((s) => (
                    <button
                      key={s.id}
                      onClick={() => addSticker(s.char, s.id)}
                      className="flex items-center justify-center rounded-lg bg-pink-50/50 p-2 text-xl hover:bg-pink-100 hover:scale-110 transition-all active:scale-95"
                      title={s.label}
                    >
                      {s.char.length > 2 ? (
                        <span
                          className="text-[9px] font-extrabold px-1.5 py-0.5 rounded text-white"
                          style={{ backgroundColor: template.theme.accent }}
                        >
                          {s.char}
                        </span>
                      ) : (
                        s.char
                      )}
                    </button>
                  ))}
                </div>

                {placedStickers.length > 0 && (
                  <p className="mt-2 text-[10px] text-gray-300 text-center">
                    {placedStickers.length} sticker ditambahkan
                  </p>
                )}
              </div>
            )}

            {/* BACKGROUND */}
            {activeTab === "bg" && (
              <div>
                <p className="text-[11px] font-semibold text-gray-400 mb-3">Ganti warna kertas</p>
                <div className="grid grid-cols-6 gap-2">
                  {BG_COLOR_OPTIONS.map((opt) => {
                    const isSelected = (opt.id === "default" && !bgColorOverride) || bgColorOverride === opt.color;
                    const displayColor = opt.id === "default" ? theme.paper : opt.color;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => setBgColorOverride(opt.id === "default" ? "" : opt.color)}
                        className={cn(
                          "flex flex-col items-center gap-1 rounded-xl p-1.5 transition-all",
                          isSelected ? "ring-2 ring-pink-400 bg-pink-50" : "hover:bg-pink-50/50"
                        )}
                        title={opt.name}
                      >
                        <div
                          className="size-8 rounded-lg border-2 shadow-inner"
                          style={{ backgroundColor: displayColor, borderColor: isSelected ? template.theme.accent : "#e5e5e5" }}
                        />
                        <span className="text-[9px] font-semibold text-gray-400 leading-tight">{opt.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CAPTION */}
            {activeTab === "caption" && (
              <div>
                <p className="text-[11px] font-semibold text-gray-400 mb-3">Tambah tulisan di bawah foto</p>
                <Input
                  id="caption-input"
                  type="text"
                  placeholder="Tulis sesuatu..."
                  value={caption}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCaption(e.target.value)}
                  maxLength={50}
                  className="h-10 rounded-xl border-2 border-pink-100 bg-white text-sm font-medium text-gray-700 placeholder:text-gray-300 focus-visible:border-pink-300 focus-visible:ring-pink-200 shadow-sm"
                />
                {caption && (
                  <span className="mt-1 block text-right text-[10px] text-gray-300">{caption.length}/50</span>
                )}
              </div>
            )}
          </div>

          {/* Continue */}
          <div className="mt-5">
            <Button
              id="btn-save-continue"
              onClick={handleContinue}
              disabled={isRendering}
              size="lg"
              className={cn(
                "w-full gap-2 rounded-xl py-5 text-sm font-bold text-white",
                "shadow-md hover:shadow-lg transition-all duration-150 hover:scale-[1.01]",
                "disabled:opacity-30 disabled:hover:scale-100"
              )}
              style={{
                background: `linear-gradient(135deg, ${template.theme.accent}, ${template.theme.accent2})`,
                boxShadow: `0 4px 20px ${template.theme.accent}30`,
              }}
            >
              <Sparkles className="size-4" />
              Simpan & Lanjut
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function isDarkColor(hex: string): boolean {
  const c = hex.replace("#", "");
  if (c.length < 6) return false;
  const r = parseInt(c.substring(0, 2), 16);
  const g = parseInt(c.substring(2, 4), 16);
  const b = parseInt(c.substring(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5;
}
