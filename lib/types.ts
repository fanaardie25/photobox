export interface PhotoSlot {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export type DecoStyle =
  | "hearts"
  | "stars"
  | "dots"
  | "flowers"
  | "clouds"
  | "sparkles"
  | "ribbons"
  | "confetti";

export interface TemplateTheme {
  paper: string;
  accent: string;
  accent2: string;
  text: string;
  cardBg: string;
  deco: DecoStyle;
}

export interface PhotoTemplate {
  id: string;
  name: string;
  tagline: string;
  photoCount: number;
  canvasWidth: number;
  canvasHeight: number;
  slots: PhotoSlot[];
  theme: TemplateTheme;
}

export type AppStep = "select" | "capture" | "preview" | "action";

export interface CapturedPhoto {
  slotId: number;
  dataUrl: string;
}
