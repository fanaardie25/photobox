/** Sticker that the user can add to their photo */
export interface StickerItem {
  id: string;
  label: string;
  /** Emoji character or text to render */
  char: string;
  /** Category for the palette */
  category: "cute" | "love" | "fun" | "nature" | "text";
}

/** A placed sticker on the canvas */
export interface PlacedSticker {
  stickerId: string;
  char: string;
  /** Position as percentage of canvas */
  xPct: number;
  yPct: number;
  /** Size in canvas pixels */
  size: number;
  /** Rotation in degrees */
  rotation: number;
}

export const STICKER_CATALOG: StickerItem[] = [
  // Cute
  { id: "s1", label: "Hati", char: "❤️", category: "cute" },
  { id: "s2", label: "Bintang", char: "⭐", category: "cute" },
  { id: "s3", label: "Sparkle", char: "✨", category: "cute" },
  { id: "s4", label: "Pita", char: "🎀", category: "cute" },
  { id: "s5", label: "Crown", char: "👑", category: "cute" },
  { id: "s6", label: "Kupu", char: "🦋", category: "cute" },

  // Love
  { id: "s7", label: "Pink Heart", char: "💗", category: "love" },
  { id: "s8", label: "Kiss", char: "💋", category: "love" },
  { id: "s9", label: "Cupid", char: "💘", category: "love" },
  { id: "s10", label: "Rose", char: "🌹", category: "love" },
  { id: "s11", label: "Two Hearts", char: "💕", category: "love" },

  // Fun
  { id: "s12", label: "Party", char: "🎉", category: "fun" },
  { id: "s13", label: "Sunglasses", char: "😎", category: "fun" },
  { id: "s14", label: "Peace", char: "✌️", category: "fun" },
  { id: "s15", label: "Fire", char: "🔥", category: "fun" },
  { id: "s16", label: "100", char: "💯", category: "fun" },
  { id: "s17", label: "Star Eyes", char: "🤩", category: "fun" },

  // Nature
  { id: "s18", label: "Bunga", char: "🌸", category: "nature" },
  { id: "s19", label: "Daun", char: "🍃", category: "nature" },
  { id: "s20", label: "Rainbow", char: "🌈", category: "nature" },
  { id: "s21", label: "Sun", char: "☀️", category: "nature" },
  { id: "s22", label: "Cloud", char: "☁️", category: "nature" },
  { id: "s23", label: "Sakura", char: "🌺", category: "nature" },

  // Text badges
  { id: "s24", label: "LOVE", char: "LOVE", category: "text" },
  { id: "s25", label: "BFF", char: "BFF", category: "text" },
  { id: "s26", label: "YOLO", char: "YOLO", category: "text" },
  { id: "s27", label: "CUTE", char: "CUTE", category: "text" },
  { id: "s28", label: "SLAY", char: "SLAY", category: "text" },
];

/** Background color options for the canvas paper */
export interface BgColorOption {
  id: string;
  name: string;
  color: string;
}

export const BG_COLOR_OPTIONS: BgColorOption[] = [
  { id: "default", name: "Default", color: "" },
  { id: "white", name: "Putih", color: "#ffffff" },
  { id: "cream", name: "Cream", color: "#fdf6e3" },
  { id: "blush", name: "Blush", color: "#fff0f5" },
  { id: "lavender", name: "Lavender", color: "#f3e8ff" },
  { id: "mint", name: "Mint", color: "#ecfdf5" },
  { id: "sky", name: "Sky", color: "#eff6ff" },
  { id: "peach", name: "Peach", color: "#fff7ed" },
  { id: "lemon", name: "Lemon", color: "#fefce8" },
  { id: "rose", name: "Rose", color: "#ffe4e6" },
  { id: "black", name: "Hitam", color: "#1a1a1a" },
  { id: "navy", name: "Navy", color: "#1e293b" },
];
