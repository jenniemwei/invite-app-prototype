import { z } from "zod";
import {
  artifactBlockSchema,
  readSavedInvitation,
  comparableInvitation,
  type DemoInvitation,
} from "./demo-invitation";

export const replyVoiceSchema = z.object({
  id: z.string(),
  type: z.literal("voice"),
  src: z
    .string()
    .max(2_000_000)
    .regex(/^data:audio\/[a-z0-9.+-]+(?:;[^,]+)?;base64,[a-z0-9+/]+=*$/i),
  seconds: z.number().min(0).max(60),
});
export type ReplyVoice = z.infer<typeof replyVoiceSchema>;
export const replyExtraSchema = z.union([
  artifactBlockSchema,
  replyVoiceSchema,
]);
export type ReplyExtra = z.infer<typeof replyExtraSchema>;
export const replyPayloadSchema = z.object({
  answer: z.enum(["", "Going", "Can’t make it"]),
  extras: z
    .array(replyExtraSchema)
    .max(8)
    .transform((extras): ReplyExtra[] =>
      extras.filter((extra) => extra.type !== "keepsakes"),
    ),
});
export type ReplyPayload = z.infer<typeof replyPayloadSchema>;
export const replyRecordSchema = z.object({
  identity: z.string(),
  draft: replyPayloadSchema,
  submitted: replyPayloadSchema.optional(),
  submittedAt: z.string().optional(),
  kept: z.boolean().default(false),
  keptInvitation: z
    .string()
    .max(6_000_000)
    .refine((value) => readSavedInvitation(value) !== null)
    .optional(),
});
export type ReplyRecord = z.infer<typeof replyRecordSchema>;
export const emptyReply: ReplyPayload = { answer: "", extras: [] };
export const replyChangedEvent = "ps-rsvp-change";
export function replyIdentity(invitation?: DemoInvitation | null) {
  if (!invitation) return "sample-invitation";
  const value = comparableInvitation(invitation);
  return JSON.stringify({ guest: value.guest, event: value.event });
}
export function replyStorageKey(identity: string) {
  let hash = 2166136261;
  for (let i = 0; i < identity.length; i++)
    hash = Math.imul(hash ^ identity.charCodeAt(i), 16777619);
  return `ps-rsvp-v1-${(hash >>> 0).toString(16)}`;
}
export function readReply(identity: string): ReplyRecord | null {
  try {
    const parsed = replyRecordSchema.safeParse(
      JSON.parse(localStorage.getItem(replyStorageKey(identity)) ?? "null"),
    );
    return parsed.success && parsed.data.identity === identity
      ? parsed.data
      : null;
  } catch {
    return null;
  }
}
export function writeReply(record: ReplyRecord) {
  localStorage.setItem(
    replyStorageKey(record.identity),
    JSON.stringify(replyRecordSchema.parse(record)),
  );
  window.dispatchEvent(new Event(replyChangedEvent));
}
export function replyExtraFilled(extra: ReplyExtra) {
  if (extra.type === "voice") return Boolean(extra.src);
  if (extra.type === "note") return Boolean(extra.text.trim());
  if (extra.type === "drawing") return extra.marks.length > 0;
  if (extra.type === "photo") return Boolean(extra.photo);
  return false;
}

export type ReplyStep =
  "reply" | "ps" | "draw" | "tuck" | "sending" | "sent" | "guestlist" | "end";
export const replySteps: string[] = [
  "reply",
  "ps",
  "draw",
  "tuck",
  "sending",
  "sent",
  "guestlist",
  "end",
];
