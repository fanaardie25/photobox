"use client";

import React, { useRef, useCallback, useState, useEffect } from "react";
import { PlacedSticker } from "@/lib/stickers";
import { cn } from "@/lib/utils";
import { Trash2, RotateCw, Maximize2, Minimize2 } from "lucide-react";

interface DraggableStickerProps {
  sticker: PlacedSticker;
  containerWidth: number;
  containerHeight: number;
  isSelected: boolean;
  onSelect: () => void;
  onUpdate: (updates: Partial<PlacedSticker>) => void;
  onDelete: () => void;
  accentColor: string;
}

export default function DraggableSticker({
  sticker,
  containerWidth,
  containerHeight,
  isSelected,
  onSelect,
  onUpdate,
  onDelete,
  accentColor,
}: DraggableStickerProps) {
  const stickerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, startXPct: 0, startYPct: 0 });

  // Convert percentage to pixel position
  const pixelX = (sticker.xPct / 100) * containerWidth;
  const pixelY = (sticker.yPct / 100) * containerHeight;

  // Scale sticker size based on container (relative to 600px reference)
  const displaySize = sticker.size * (containerWidth / 600) * 1.2;

  // --- DRAG HANDLERS ---
  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      onSelect();
      setIsDragging(true);
      dragStart.current = {
        x: e.clientX,
        y: e.clientY,
        startXPct: sticker.xPct,
        startYPct: sticker.yPct,
      };

      // Capture pointer for smooth dragging
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    },
    [onSelect, sticker.xPct, sticker.yPct]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging) return;
      e.preventDefault();

      const dx = e.clientX - dragStart.current.x;
      const dy = e.clientY - dragStart.current.y;

      // Convert pixel delta to percentage
      const dxPct = (dx / containerWidth) * 100;
      const dyPct = (dy / containerHeight) * 100;

      const newX = Math.max(2, Math.min(98, dragStart.current.startXPct + dxPct));
      const newY = Math.max(2, Math.min(98, dragStart.current.startYPct + dyPct));

      onUpdate({ xPct: newX, yPct: newY });
    },
    [isDragging, containerWidth, containerHeight, onUpdate]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging) return;
      setIsDragging(false);
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    },
    [isDragging]
  );

  // --- CONTROLS ---
  const handleRotate = (e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdate({ rotation: (sticker.rotation + 15) % 360 });
  };

  const handleGrow = (e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdate({ size: Math.min(60, sticker.size + 6) });
  };

  const handleShrink = (e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdate({ size: Math.max(14, sticker.size - 6) });
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete();
  };

  // Deselect when clicking outside (handled by parent)

  return (
    <div
      ref={stickerRef}
      className={cn(
        "absolute select-none touch-none transition-shadow",
        isDragging ? "cursor-grabbing z-30" : "cursor-grab z-20",
        isSelected && "z-30"
      )}
      style={{
        left: pixelX,
        top: pixelY,
        transform: `translate(-50%, -50%) rotate(${sticker.rotation}deg)`,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      {/* Sticker content */}
      <div
        className={cn(
          "relative flex items-center justify-center rounded-lg transition-all",
          isSelected && "ring-2 ring-offset-1",
          isDragging && "scale-110 opacity-90"
        )}
        style={{
          width: displaySize,
          height: displaySize,
          ...(isSelected ? { ringColor: accentColor } : {}),
        }}
      >
        {sticker.char.length > 2 ? (
          <span
            className="rounded-md px-2 py-1 text-white font-extrabold whitespace-nowrap"
            style={{
              fontSize: displaySize * 0.35,
              backgroundColor: accentColor,
            }}
          >
            {sticker.char}
          </span>
        ) : (
          <span
            style={{ fontSize: displaySize * 0.7, lineHeight: 1 }}
          >
            {sticker.char}
          </span>
        )}
      </div>

      {/* Control buttons — show when selected */}
      {isSelected && !isDragging && (
        <div
          className="absolute -top-9 left-1/2 -translate-x-1/2 flex items-center gap-0.5 rounded-full bg-white border border-gray-200 shadow-lg px-1 py-0.5 animate-in fade-in zoom-in-95 duration-150"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={handleShrink}
            className="rounded-full p-1 text-gray-400 hover:text-pink-500 hover:bg-pink-50 transition-colors"
            title="Kecilkan"
          >
            <Minimize2 className="size-3" />
          </button>
          <button
            onClick={handleGrow}
            className="rounded-full p-1 text-gray-400 hover:text-pink-500 hover:bg-pink-50 transition-colors"
            title="Besarkan"
          >
            <Maximize2 className="size-3" />
          </button>
          <button
            onClick={handleRotate}
            className="rounded-full p-1 text-gray-400 hover:text-pink-500 hover:bg-pink-50 transition-colors"
            title="Putar"
          >
            <RotateCw className="size-3" />
          </button>
          <div className="w-px h-3 bg-gray-200 mx-0.5" />
          <button
            onClick={handleDeleteClick}
            className="rounded-full p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
            title="Hapus"
          >
            <Trash2 className="size-3" />
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Overlay container that hosts all draggable stickers on top of the canvas.
 */
interface StickerOverlayProps {
  stickers: PlacedSticker[];
  containerWidth: number;
  containerHeight: number;
  onUpdateSticker: (index: number, updates: Partial<PlacedSticker>) => void;
  onDeleteSticker: (index: number) => void;
  accentColor: string;
}

export function StickerOverlay({
  stickers,
  containerWidth,
  containerHeight,
  onUpdateSticker,
  onDeleteSticker,
  accentColor,
}: StickerOverlayProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  // Deselect when clicking on the overlay background (not on a sticker)
  const handleBackgroundClick = useCallback(() => {
    setSelectedIndex(null);
  }, []);

  // Deselect on escape
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedIndex(null);
      if (e.key === "Delete" && selectedIndex !== null) {
        onDeleteSticker(selectedIndex);
        setSelectedIndex(null);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [selectedIndex, onDeleteSticker]);

  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ width: containerWidth, height: containerHeight }}
      onClick={handleBackgroundClick}
    >
      {stickers.map((sticker, i) => (
        <DraggableSticker
          key={`${sticker.stickerId}-${i}`}
          sticker={sticker}
          containerWidth={containerWidth}
          containerHeight={containerHeight}
          isSelected={selectedIndex === i}
          onSelect={() => setSelectedIndex(i)}
          onUpdate={(updates) => onUpdateSticker(i, updates)}
          onDelete={() => {
            onDeleteSticker(i);
            setSelectedIndex(null);
          }}
          accentColor={accentColor}
        />
      ))}
    </div>
  );
}
