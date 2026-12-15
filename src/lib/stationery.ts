import { z } from "zod";

export const templates = {
  classic: "Classic",
  garden: "Garden",
  party: "Party",
} as const;
export const figmaEnvelopes = {
  classic: "Classic fold",
  pocket: "Tall pocket",
  petal: "Petal wrap",
} as const;
export const envelopes = {
  ...figmaEnvelopes,
  wine: "Wine",
  parchment: "Parchment",
  olive: "Olive",
} as const;
// Legacy sticker identifiers are accepted only to migrate saved designs.
export const stickers = {
  star: { label: "Star", symbol: "✦" },
  heart: { label: "Heart", symbol: "♥" },
  flower: { label: "Flower", symbol: "✿" },
  sparkle: { label: "Sparkle", symbol: "✧" },
} as const;
export const drawingPalette = {
  coral: "#ff8585",
  peach: "#ffa872",
  yellow: "#ffda38",
  lime: "#7dd452",
  sky: "#85b6ff",
  violet: "#b369e5",
} as const;
export const inks = {
  black: "#353c31",
  ...drawingPalette,
  neutral: "#e9e8e5",
  blockPeach: "#ffb790",
  plum: "#5a2b40",
  green: "#365c3b",
  blue: "#294f9a",
  orange: "#b94b15",
} as const;
export const maxMarks = 32;
export const maxPoints = 120;
const coordinate = z.number().int().min(0).max(1000);
const point = z.tuple([coordinate, coordinate]);
const mark = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("stroke"),
    weight: z.enum(["pencil", "pen"]).optional(),
    ink: z.enum(Object.keys(inks) as (keyof typeof inks)[]),
    points: z.array(point).min(1).max(maxPoints),
  }),
  z.object({
    kind: z.literal("sticker"),
    sticker: z.enum(Object.keys(stickers) as (keyof typeof stickers)[]),
    point,
  }),
]);
export const stationerySchema = z.object({
  template: z.enum(Object.keys(templates) as (keyof typeof templates)[]),
  envelope: z.enum(Object.keys(envelopes) as (keyof typeof envelopes)[]),
  card: z.array(mark).max(maxMarks).transform((marks): z.infer<typeof mark>[] => marks.filter((item) => item.kind !== "sticker")),
  cover: z.array(mark).max(maxMarks).transform((marks): z.infer<typeof mark>[] => marks.filter((item) => item.kind !== "sticker")),
});
export type Stationery = z.infer<typeof stationerySchema>;
export type Mark = z.infer<typeof mark>;
export type Point = z.infer<typeof point>;
export type Surface = "card" | "cover";
export type Ink = keyof typeof inks;
export type Sticker = keyof typeof stickers;
export const initialStationery: Stationery = {
  template: "classic",
  envelope: "classic",
  card: [],
  cover: [],
};
