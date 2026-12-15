export const blockColorNames = [
  "sage",
  "neutral",
  "peach",
  "yellow",
  "green",
  "blue",
  "violet",
  "pink",
] as const;
export type BlockColor = (typeof blockColorNames)[number];
export type BlockSize = "compact" | "expanded";

export const blockColors: Record<BlockColor, { label: string; fill: string }> =
  {
    sage: { label: "Sage", fill: "#e1e9d7" },
    neutral: { label: "Neutral", fill: "#e9e6e0" },
    peach: { label: "Peach", fill: "#ffb790" },
    yellow: { label: "Yellow", fill: "#ffda38" },
    green: { label: "Green", fill: "#7dd452" },
    blue: { label: "Blue", fill: "#85b6ff" },
    violet: { label: "Violet", fill: "#b369e5" },
    pink: { label: "Pink", fill: "#efd3d3" },
  };

export const eventColors = [
  "neutral",
  "peach",
  "yellow",
  "green",
  "blue",
  "violet",
] as const;
export const noteColors = ["neutral", "peach", "pink"] as const;

// Paper tones stay soft while selector swatches retain their recognizable hue.
export const paperColors: Record<BlockColor, string> = {
  sage: "#edf1e7",
  neutral: "#ffffff",
  peach: "#ffe5d6",
  yellow: "#fff2bd",
  green: "#e1f0d7",
  blue: "#dceaff",
  violet: "#ecdef7",
  pink: "#f7e7e7",
};
