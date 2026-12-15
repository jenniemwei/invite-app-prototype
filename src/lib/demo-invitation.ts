import { z } from "zod";
import { stationerySchema } from "./stationery";
import { blockColorNames } from "./demo-block-styles";

// Sample copy from the current Figma invitation and note screens.
export const demoHostName = "Jennie";
export const demoSchedule = { dateISO: "2026-12-12", timeISO: "14:00" };
export const demoNote = "Looking forward to seeing everyone <3";
export const demoEvent = {
  title: "Jennie’s Housewarming",
  date: "Dec 12, 2026 | 2:00 - 3:00 pm",
  location: "5500 Forbes Ave",
};

const attachmentsSchema = z.object({
  photo: z
    .object({
      src: z
        .string()
        .max(180_000)
        .regex(/^data:image\/(?:jpeg|webp|png|gif);base64,[A-Za-z0-9+/]+=*$/),
      name: z.string().max(255),
    })
    .nullable(),
  stickers: z.array(z.enum(["star", "heart", "flower", "sparkle"])).max(4).transform((): ("star" | "heart" | "flower" | "sparkle")[] => []),
  card: z.enum(["soon", "thanks", "because"]).nullable().transform(() => null),
  message: z.string().max(500).transform(() => ""),
});

export const demoExtrasSchema = z.object({
  note: z.string().max(500),
  drawing: stationerySchema.shape.card,
  attachments: attachmentsSchema,
});

export const emptyDemoExtras: DemoExtras = {
  note: "",
  drawing: [],
  attachments: { photo: null, stickers: [], card: null, message: "" },
};
export type DemoExtras = z.infer<typeof demoExtrasSchema>;

const appearance = {
  paper: z.enum(["plain", "punched", "lined", "torn"]).optional(),
  typeface: z.enum(["sans", "elegant", "bold", "handwritten"]).optional(),
  layout: z.enum(["left", "center", "right", "split", "photo"])
    .transform((layout) => layout === "photo" ? "right" as const : layout)
    .optional(),
  color: z.enum(blockColorNames),
  size: z.enum(["compact", "expanded"]),
};
export const eventBlockSchema = z.object({
  requests: z.string().max(500).optional(),
  dressCode: z.string().max(500).optional(),
  note: z.string().max(500).optional(),
  dateISO: z.string().optional(),
  timeISO: z.string().optional(),
  envelopeColor: z.enum(blockColorNames).optional(),
  photo: attachmentsSchema.shape.photo.optional(),
  title: z.string().trim().min(1).max(100),
  date: z.string().trim().min(1).max(100),
  location: z.string().trim().min(1).max(100),
  ...appearance,
});
export type EventBlock = z.infer<typeof eventBlockSchema>;
export const defaultEventBlock: EventBlock = {
  ...demoEvent,
  color: "peach",
  size: "compact",
};

export const maxDemoBlocks = 16;
const common = { id: z.string().min(1).max(80), ...appearance };
export const artifactBlockSchema = z.discriminatedUnion("type", [
  z.object({ ...common, type: z.literal("note"), text: z.string().max(500) }),
  z.object({
    ...common,
    type: z.literal("drawing"),
    marks: stationerySchema.shape.card,
  }),
  z.object({
    ...common,
    type: z.literal("photo"),
    photo: attachmentsSchema.shape.photo,
    caption: z.string().max(300),
  }),
  z.object({
    ...common,
    type: z.literal("keepsakes"),
    attachments: attachmentsSchema,
  }),
]);
export type ArtifactBlock = z.infer<typeof artifactBlockSchema>;
export type ArtifactType = ArtifactBlock["type"];
export const artifactListSchema = z
  .array(artifactBlockSchema)
  .max(maxDemoBlocks)
  .transform((blocks): ArtifactBlock[] => blocks.filter((block) => block.type !== "keepsakes"));

const invitationFields = {
  guest: z.string().min(1).max(35),
  design: stationerySchema,
};
const legacyInvitationSchema = z.object({
  ...invitationFields,
  version: z.literal(1),
  shared: demoExtrasSchema,
  personal: demoExtrasSchema,
});
const blockInvitationSchema = z.object({
  ...invitationFields,
  version: z.literal(2),
  event: eventBlockSchema,
  shared: artifactListSchema,
  personal: artifactListSchema,
});
const invitationSchema = z.discriminatedUnion("version", [
  legacyInvitationSchema,
  blockInvitationSchema,
]);
export type DemoInvitation = z.infer<typeof invitationSchema>;
export type BlockInvitation = z.infer<typeof blockInvitationSchema>;

export function oldExtrasToBlocks(
  extras: DemoExtras,
  personal: boolean,
): ArtifactBlock[] {
  const common = { color: "neutral", size: "compact" } as const;
  const blocks: ArtifactBlock[] = [];
  if (extras.note.trim())
    blocks.push({
      ...common,
      color: personal ? "pink" : "neutral",
      id: "legacy-note",
      type: "note",
      text: extras.note,
    });
  if (extras.drawing.some((mark) => mark.kind !== "sticker"))
    blocks.push({
      ...common,
      id: "legacy-drawing",
      type: "drawing",
      marks: extras.drawing.filter((mark) => mark.kind !== "sticker"),
    });
  if (extras.attachments.photo)
    blocks.push({
      ...common,
      id: "legacy-photo",
      type: "photo",
      photo: extras.attachments.photo,
      caption: "",
    });
  return blocks;
}

export function readSavedInvitation(snapshot: string): DemoInvitation | null {
  try {
    const result = invitationSchema.safeParse(JSON.parse(snapshot));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function comparableInvitation(
  invitation: DemoInvitation,
): BlockInvitation {
  const upgraded: BlockInvitation =
    invitation.version === 2
      ? invitation
      : {
          guest: invitation.guest,
          design: invitation.design,
          version: 2,
          event: defaultEventBlock,
          shared: oldExtrasToBlocks(invitation.shared, false),
          personal: oldExtrasToBlocks(invitation.personal, true),
        };
  return blockInvitationSchema.parse(upgraded);
}

export const demoInvitationFragment = "#invite=";

export function invitationLink(origin: string, invitation: DemoInvitation) {
  const bytes = new TextEncoder().encode(JSON.stringify(comparableInvitation(invitation)));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const token = btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
  return origin + "/demo/open" + demoInvitationFragment + token;
}

export function readInvitation(hash: string) {
  if (!hash.startsWith(demoInvitationFragment) || hash.length > 1_000_000)
    return null;
  try {
    const token = hash
      .slice(demoInvitationFragment.length)
      .replaceAll("-", "+")
      .replaceAll("_", "/");
    const bytes = Uint8Array.from(atob(token), (character) =>
      character.charCodeAt(0),
    );
    return readSavedInvitation(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}
