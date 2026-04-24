/** Photo filter preset definition */
export interface FilterPreset {
  id: string;
  name: string;
  /** CSS-like preview color for the filter thumbnail */
  previewTint: string;
}

export const FILTER_PRESETS: FilterPreset[] = [
  { id: "original", name: "Asli", previewTint: "transparent" },
  { id: "bw", name: "B&W", previewTint: "#888" },
  { id: "sepia", name: "Sepia", previewTint: "#a0845c" },
  { id: "vintage", name: "Vintage", previewTint: "#c4956a" },
  { id: "warm", name: "Warm", previewTint: "#e8a87c" },
  { id: "cool", name: "Cool", previewTint: "#7ec8e3" },
  { id: "pop", name: "Pop", previewTint: "#ff6b8a" },
  { id: "film", name: "Film", previewTint: "#8b9dc3" },
  { id: "dreamy", name: "Dreamy", previewTint: "#d4a0e0" },
  { id: "sunset", name: "Sunset", previewTint: "#f7a072" },
];

/**
 * Apply a filter to canvas image data.
 * Operates in-place on the pixel buffer.
 */
export function applyFilter(
  imageData: ImageData,
  filterId: string
): ImageData {
  const d = imageData.data;

  switch (filterId) {
    case "bw":
      for (let i = 0; i < d.length; i += 4) {
        const avg = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
        d[i] = d[i + 1] = d[i + 2] = avg;
      }
      break;

    case "sepia":
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        d[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
        d[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
        d[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
      }
      break;

    case "vintage": {
      // Warm sepia + slight desaturation + vignette effect in tint
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const avg = (r + g + b) / 3;
        // Blend toward sepia
        d[i] = Math.min(255, avg * 0.4 + r * 0.4 + 40);
        d[i + 1] = Math.min(255, avg * 0.3 + g * 0.35 + 20);
        d[i + 2] = Math.min(255, avg * 0.2 + b * 0.3);
      }
      break;
    }

    case "warm":
      for (let i = 0; i < d.length; i += 4) {
        d[i] = Math.min(255, d[i] + 20);
        d[i + 1] = Math.min(255, d[i + 1] + 8);
        d[i + 2] = Math.max(0, d[i + 2] - 15);
      }
      break;

    case "cool":
      for (let i = 0; i < d.length; i += 4) {
        d[i] = Math.max(0, d[i] - 12);
        d[i + 1] = Math.min(255, d[i + 1] + 5);
        d[i + 2] = Math.min(255, d[i + 2] + 22);
      }
      break;

    case "pop": {
      // High contrast + saturation boost
      for (let i = 0; i < d.length; i += 4) {
        for (let c = 0; c < 3; c++) {
          const val = d[i + c];
          // Increase contrast
          d[i + c] = Math.min(255, Math.max(0, (val - 128) * 1.4 + 128));
        }
        // Saturation boost
        const avg = (d[i] + d[i + 1] + d[i + 2]) / 3;
        for (let c = 0; c < 3; c++) {
          d[i + c] = Math.min(255, Math.max(0, d[i + c] + (d[i + c] - avg) * 0.3));
        }
      }
      break;
    }

    case "film": {
      // Muted tones + slight blue/green shift + reduced contrast
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        d[i] = Math.min(255, r * 0.85 + 18);
        d[i + 1] = Math.min(255, g * 0.9 + 12);
        d[i + 2] = Math.min(255, b * 0.95 + 20);
      }
      break;
    }

    case "dreamy": {
      // Bright, slightly washed out, purple tint
      for (let i = 0; i < d.length; i += 4) {
        d[i] = Math.min(255, d[i] * 0.9 + 30);
        d[i + 1] = Math.min(255, d[i + 1] * 0.85 + 20);
        d[i + 2] = Math.min(255, d[i + 2] * 0.85 + 40);
      }
      break;
    }

    case "sunset": {
      // Orange warm glow
      for (let i = 0; i < d.length; i += 4) {
        d[i] = Math.min(255, d[i] * 1.05 + 25);
        d[i + 1] = Math.min(255, d[i + 1] * 0.9 + 10);
        d[i + 2] = Math.max(0, d[i + 2] * 0.75 - 10);
      }
      break;
    }

    case "original":
    default:
      // No modification
      break;
  }

  return imageData;
}
