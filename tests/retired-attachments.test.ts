import { describe, expect, it } from "vitest";
import { artifactListSchema, comparableInvitation, defaultEventBlock, invitationLink, readInvitation, type BlockInvitation } from "@/lib/demo-invitation";
import { initialStationery, stationerySchema } from "@/lib/stationery";
import { replyPayloadSchema } from "@/lib/demo-rsvp";

const note = { id: "note", type: "note", text: "Keep this note", color: "neutral", size: "compact" } as const;
const retired = { id: "old-card", type: "keepsakes", color: "neutral", size: "compact", attachments: { photo: null, stickers: ["heart"], card: "thanks", message: "Old card" } } as const;
const oldBlocks = JSON.parse(JSON.stringify([note, retired]));

describe("retired sticker and card migration", () => {
  it("removes old card blocks without discarding other draft content", () => {
    expect(artifactListSchema.parse(oldBlocks)).toEqual([note]);
  });
  it("removes sticker marks while preserving drawn strokes", () => {
    const stroke = { kind: "stroke", ink: "black", points: [[10, 20], [30, 40]] };
    const design = stationerySchema.parse({ ...initialStationery, card: [stroke, { kind: "sticker", sticker: "heart", point: [50, 50] }] });
    expect(design.card).toEqual([stroke]);
  });
  it("cleans old invitation links and excludes retired items from new links", () => {
    const invitation: BlockInvitation = { version: 2, guest: "Jo", event: defaultEventBlock, design: initialStationery, shared: oldBlocks, personal: oldBlocks };
    expect(comparableInvitation(invitation).shared).toEqual([note]);
    const link = invitationLink("https://example.test", invitation);
    const decoded = readInvitation(new URL(link).hash);
    expect(decoded?.shared).toEqual([note]);
    expect(decoded?.personal).toEqual([note]);
  });
  it("removes retired items from saved replies while retaining the RSVP", () => {
    expect(replyPayloadSchema.parse({ answer: "Going", extras: oldBlocks })).toEqual({ answer: "Going", extras: [note] });
  });
});
