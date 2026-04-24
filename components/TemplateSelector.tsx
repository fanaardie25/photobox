"use client";

import React, { useState, useRef, useEffect } from "react";
import { PhotoTemplate } from "@/lib/types";
import { cn } from "@/lib/utils";
import { drawDecorations, roundedRect } from "@/lib/canvas-utils";

interface TemplateSelectorProps {
  templates: PhotoTemplate[];
  onSelect: (template: PhotoTemplate) => void;
}

/** Mini canvas preview of the template paper */
function PaperPreview({ template }: { template: PhotoTemplate }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendered = useRef(false);

  useEffect(() => {
    if (rendered.current) return;
    rendered.current = true;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const scale = 0.3;
    const captionH = 70;
    const w = template.canvasWidth * scale;
    const h = (template.canvasHeight + captionH) * scale;
    canvas.width = w;
    canvas.height = h;

    // Paper bg
    ctx.fillStyle = template.theme.paper;
    roundedRect(ctx, 0, 0, w, h, 6);
    ctx.fill();

    // Border
    ctx.strokeStyle = template.theme.accent2;
    ctx.lineWidth = 1.5;
    roundedRect(ctx, 2, 2, w - 4, h - 4, 5);
    ctx.stroke();

    // Decorations (scaled)
    drawDecorations(ctx, w, h, template.theme.deco, template.theme.accent, template.theme.accent2);

    // Slots
    template.slots.forEach((slot) => {
      const sx = (slot.x / 100) * template.canvasWidth * scale;
      const sy = (slot.y / 100) * template.canvasHeight * scale;
      const sw = (slot.width / 100) * template.canvasWidth * scale;
      const sh = (slot.height / 100) * template.canvasHeight * scale;

      ctx.fillStyle = "rgba(255,255,255,0.7)";
      roundedRect(ctx, sx, sy, sw, sh, 3);
      ctx.fill();

      ctx.strokeStyle = template.theme.accent;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 1;
      roundedRect(ctx, sx, sy, sw, sh, 3);
      ctx.stroke();
      ctx.globalAlpha = 1;
    });

    // Caption placeholder
    const lineY = template.canvasHeight * scale + 12;
    ctx.fillStyle = template.theme.accent2;
    ctx.globalAlpha = 0.5;
    roundedRect(ctx, w * 0.25, lineY, w * 0.5, 4, 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }, [template]);

  const aspect = template.canvasWidth / (template.canvasHeight + 70);

  return (
    <div className="flex justify-center" style={{ aspectRatio: aspect }}>
      <canvas
        ref={canvasRef}
        className="h-full w-auto rounded-md"
        style={{ imageRendering: "auto" }}
      />
    </div>
  );
}

export default function TemplateSelector({
  templates,
  onSelect,
}: TemplateSelectorProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-12 sm:py-16">
      {/* Header */}
      <div className="mb-10 text-center">
        <h1 className="text-2xl font-extrabold text-gray-800 sm:text-3xl">
          Pilih template foto kamu
        </h1>
        <p className="mt-2 text-sm text-gray-400">
          Ada banyak pilihan lucu! Tap untuk mulai foto.
        </p>
      </div>

      {/* Template grid — 2 cols on mobile, 4 on desktop */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
        {templates.map((template) => {
          const isHovered = hoveredId === template.id;

          return (
            <button
              key={template.id}
              id={`template-${template.id}`}
              onClick={() => onSelect(template)}
              onMouseEnter={() => setHoveredId(template.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={cn(
                "group flex flex-col gap-2.5 rounded-2xl border-2 p-3 text-left transition-all duration-200 cursor-pointer",
                "bg-white hover:shadow-lg",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300",
                isHovered
                  ? "border-pink-300 shadow-lg shadow-pink-100/50 -translate-y-1"
                  : "border-pink-100/60 shadow-sm"
              )}
            >
              {/* Paper preview */}
              <div
                className="rounded-lg p-2"
                style={{ backgroundColor: template.theme.cardBg }}
              >
                <PaperPreview template={template} />
              </div>

              {/* Info */}
              <div className="flex flex-col gap-0.5 px-0.5">
                <span className="text-[13px] font-bold text-gray-700">
                  {template.name}
                </span>
                <span className="text-[11px] text-gray-400 leading-tight">
                  {template.tagline}
                </span>
              </div>

              {/* Badge */}
              <div
                className="self-start rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                style={{ backgroundColor: template.theme.accent }}
              >
                {template.photoCount} foto
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
