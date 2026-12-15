"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Copy,
  Share2,
  Eye,
  Pencil,
  Link2,
  Trash2,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import "./minimal-guest-flow.css";
import "./guided-invite-flow.css";
import { EnvelopeComposition, ExtraTile } from "./invite-envelope-composition";
import "./creation-reference-flow.css";
import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { z } from "zod";
import { initialStationery, stationerySchema } from "@/lib/stationery";
import {
  artifactListSchema,
  comparableInvitation,
  defaultEventBlock,
  demoExtrasSchema,
  demoSchedule,
  emptyDemoExtras,
  eventBlockSchema,
  invitationLink,
  maxDemoBlocks,
  oldExtrasToBlocks,
  readSavedInvitation,
  type ArtifactBlock,
  type ArtifactType,
  type BlockInvitation,
  type EventBlock,
} from "@/lib/demo-invitation";
import { EditableArtifact } from "./invite-artifact-editor";
import { Button } from "./ui";
import { artifactLabels, BlockStack, EventBlockCard } from "./demo-block-cards";
import { AppearanceTools } from "./minimal-invite-editor";
import { ArtifactSelector, HostSheet } from "./demo-host-sheets";
import "./ps-foundations.css";
import "./demo-host-blocks.css";
import "./minimal-invite-editor.css";

import {
  FigmaCreationStage,
  FigmaExtrasScene,
  detailLabels,
  type OptionalDetail,
  type CreationStage,
} from "./figma-creation-flow";
import "./figma-current-flow.css";

import {
  readReply,
  replyIdentity,
  replyChangedEvent,
  type ReplyPayload,
} from "@/lib/demo-rsvp";
import { ReplyExtraList } from "./rsvp-flow";

const creationStages: CreationStage[] = [
  "basic",
  "paper",
  "typography",
  "envelope",
];
const draftKey = "ps-host-invitation-v2";
const guestsBase = {
  id: z.string(),
  name: z.string().min(1).max(35),
  sharedLink: z.object({ snapshot: z.string(), sent: z.boolean() }).optional(),
};
const draftSchema = z.object({
  event: eventBlockSchema.extend({
    title: z.string().max(100),
    date: z.string().max(100),
    location: z.string().max(100),
  }),
  creationStage: z
    .enum(["basic", "paper", "typography", "envelope"])
    .optional(),
  design: stationerySchema,
  shared: artifactListSchema,
  guests: z.array(z.object({ ...guestsBase, blocks: artifactListSchema })),
  setupComplete: z.boolean(),
  resumeGuests: z.boolean(),
});
const oldDraftSchema = z.object({
  design: stationerySchema,
  shared: demoExtrasSchema,
  guests: z.array(z.object({ ...guestsBase, extras: demoExtrasSchema })),
  resumeGuests: z.boolean(),
});
type Draft = z.infer<typeof draftSchema>;
type Guest = Draft["guests"][number];
type Screen =
  | "basic"
  | "paper"
  | "typography"
  | "envelope"
  | "shared"
  | "shared-preview"
  | "guests"
  | "personal"
  | "guest-preview"
  | "share";
type Sheet =
  | { kind: "response"; name: string; value: ReplyPayload }
  | { kind: "detail"; field: OptionalDetail; text: string }
  | { kind: "schedule"; date: string; time: string }
  | { kind: "tray" }
  | { kind: "guest"; name: string }
  | { kind: "event"; value: EventBlock }
  | { kind: "artifact"; value: ArtifactBlock; fresh: boolean };

const initialDraft: Draft = {
  event: {
    ...defaultEventBlock,
    title: "",
    date: "",
    location: "",
    color: "neutral",
    typeface: "sans",
  },
  design: initialStationery,
  shared: [],
  guests: ["Jo", "Sam", "Alex"].map((name) => ({ id: name, name, blocks: [] })),
  setupComplete: false,
  resumeGuests: false,
};

const steps: { id: Screen; title: string; screens: Screen[] }[] = [
  {
    id: "basic",
    title: "Create event invitation",
    screens: ["basic", "paper", "typography", "envelope"],
  },
  {
    id: "shared",
    title: "Customize invitation experience",
    screens: ["shared", "shared-preview"],
  },
  {
    id: "guests",
    title: "Personalize and share individually",
    screens: ["guests", "personal", "guest-preview", "share"],
  },
];

function loadDraft() {
  const saved = draftSchema.safeParse(
    JSON.parse(localStorage.getItem(draftKey) ?? "null"),
  );
  if (saved.success) return saved.data;
  const legacy = oldDraftSchema.safeParse(
    JSON.parse(localStorage.getItem("ps-host-invitation-v1") ?? "null"),
  );
  if (!legacy.success) return initialDraft;
  const { guests, shared, resumeGuests, design } = legacy.data;
  return {
    event: defaultEventBlock,
    setupComplete: true,
    resumeGuests,
    design,
    shared: oldExtrasToBlocks(shared, false),
    guests: guests.map(({ extras, ...guest }) => ({
      ...guest,
      blocks: oldExtrasToBlocks(extras, true),
    })),
  };
}

function snapshot(draft: Draft, guest: Guest): BlockInvitation {
  return {
    version: 2,
    guest: guest.name,
    design: draft.design,
    event: draft.event,
    shared: draft.shared,
    personal: guest.blocks,
  };
}

function matchingLink(draft: Draft, guest: Guest) {
  if (!guest.sharedLink) return null;
  const saved = readSavedInvitation(guest.sharedLink.snapshot);
  return saved &&
    JSON.stringify(comparableInvitation(saved)) ===
      JSON.stringify(comparableInvitation(snapshot(draft, guest)))
    ? saved
    : null;
}

function guestStatus(draft: Draft, guest: Guest, response?: ReplyPayload) {
  if (response)
    return `${response.answer}${matchingLink(draft, guest) ? "" : " · invite changed"}`;
  if (!guest.sharedLink)
    return guest.blocks.length ? "P.S. draft" : "Ready to personalize";
  if (!matchingLink(draft, guest))
    return guest.sharedLink.sent ? "Sent · edits to share" : "Draft changed";
  return guest.sharedLink.sent ? "Sent" : "Link ready";
}

function emptyBlock(type: ArtifactType, personal: boolean): ArtifactBlock {
  const base = {
    id: crypto.randomUUID(),
    color: "neutral",
    size: "compact",
  } as const;
  switch (type) {
    case "note":
      return {
        ...base,
        type,
        color: personal ? "sage" : "pink",
        paper: personal ? "plain" : "punched",
        typeface: personal ? "handwritten" : "sans",
        text: "",
      };
    case "photo":
      return { ...base, type, photo: null, caption: "" };
    case "drawing":
      return { ...base, type, marks: [] };
    case "keepsakes":
      return { ...base, type, attachments: emptyDemoExtras.attachments };
  }
}

function isFilled(block: ArtifactBlock) {
  switch (block.type) {
    case "note":
      return Boolean(block.text.trim());
    case "photo":
      return Boolean(block.photo);
    case "drawing":
      return block.marks.length > 0;
    case "keepsakes":
      return false;
  }
}

function EventFields({
  value,
  onChange,
}: {
  value: EventBlock;
  onChange: (event: EventBlock) => void;
}) {
  return (
    <EventBlockCard event={value} mono plain={false}>
      {(
        [
          ["title", "Event name"],
          ["date", "Date and time"],
          ["location", "Location"],
        ] as const
      ).map(([field, label]) =>
        field === "title" ? (
          <textarea
            key={field}
            aria-label={label}
            placeholder={label}
            value={value[field]}
            maxLength={100}
            required
            rows={2}
            onChange={(event) =>
              onChange({ ...value, [field]: event.target.value })
            }
          />
        ) : (
          <input
            key={field}
            aria-label={label}
            placeholder={label}
            value={value[field]}
            maxLength={100}
            required
            onChange={(event) =>
              onChange({ ...value, [field]: event.target.value })
            }
          />
        ),
      )}
    </EventBlockCard>
  );
}

function EventAppearance({
  value,
  onChange,
  inline = true,
}: {
  value: EventBlock;
  onChange: (event: EventBlock) => void;
  inline?: boolean;
}) {
  return <AppearanceTools value={value} onChange={onChange} inline={inline} />;
}

function GuestIcon({
  name,
}: {
  name: "back" | "plus" | "cards" | "check" | "note";
}) {
  return (
    <Image
      src={`/guest-flow/${name}.svg`}
      width={
        name === "cards"
          ? 30
          : name === "note"
            ? 18.1042
            : name === "plus"
              ? 21.5417
              : 22
      }
      height={
        name === "cards"
          ? 30
          : name === "note"
            ? 23.0602
            : name === "plus"
              ? 21.5031
              : 22
      }
      alt=""
      unoptimized
    />
  );
}
function GuestAvatar({ name }: { name: string }) {
  return (
    <span className="ps-guest-avatar" aria-hidden="true">
      {Array.from(name.trim())[0]?.toUpperCase() || "+"}
    </span>
  );
}
function GuestNav({
  title,
  backLabel,
  onBack,
  children,
}: {
  title: string;
  backLabel: string;
  onBack: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="ps-guest-nav">
      <button type="button" aria-label={backLabel} onClick={onBack}>
        <GuestIcon name="back" />
      </button>
      <span>{title}</span>
      {children ?? <span className="ps-nav-spacer" />}
    </div>
  );
}
function SharedThumbnail({ title }: { title: string }) {
  return (
    <div className="ps-shared-thumbnail">
      <GuestIcon name="cards" />
      <span>
        {title}
        <small>For everyone</small>
      </span>
    </div>
  );
}

function SheetHeader({
  close,
  right,
}: {
  close: () => void;
  right?: ReactNode;
}) {
  return (
    <div className="ps-block-top">
      <button type="button" onClick={close}>
        Cancel
      </button>
      {right}
    </div>
  );
}

export function DemoHost() {
  const router = useRouter();
  const [receivedReplies, setReceivedReplies] = useState<
    Record<string, ReplyPayload>
  >({});
  const [removed, setRemoved] = useState<{
    block: ArtifactBlock;
    index: number;
  } | null>(null);
  const [draft, setDraft] = useState<Draft>(initialDraft);
  const [loaded, setLoaded] = useState(false);
  const [storageIssue, setStorageIssue] = useState(false);
  const [screen, setScreen] = useState<Screen>("basic");
  const [eventDraft, setEventDraft] = useState<EventBlock>(initialDraft.event);
  const [guestId, setGuestId] = useState("");
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [sheetTrigger, setSheetTrigger] = useState<HTMLElement | null>(null);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [linkStatus, setLinkStatus] = useState("");
  const panel = useRef<HTMLElement>(null);
  const linkField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let mounted = true;
    queueMicrotask(() => {
      if (!mounted) return;
      try {
        const saved = loadDraft();
        setDraft(saved);
        setEventDraft(saved.event);
        if (saved.resumeGuests) setScreen("guests");
        else if (saved.setupComplete) setScreen("shared");
        else setScreen(saved.creationStage ?? "basic");
      } catch {
        setStorageIssue(true);
      }
      setLoaded(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(draft));
    } catch {
      queueMicrotask(() => setStorageIssue(true));
    }
  }, [loaded, draft]);

  useEffect(() => {
    panel.current?.closest(".ps-host-screen")?.scrollTo(0, 0);
    panel.current?.focus({ preventScroll: true });
  }, [screen, guestId]);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      if (!active) return;
      const next: Record<string, ReplyPayload> = {};
      for (const person of draft.guests) {
        const invitation = person.sharedLink
          ? readSavedInvitation(person.sharedLink.snapshot)
          : null;
        if (!invitation) continue;
        const response = readReply(replyIdentity(invitation))?.submitted;
        if (response?.answer) next[person.id] = response;
      }
      setReceivedReplies(next);
    };
    queueMicrotask(refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener(replyChangedEvent, refresh);
    return () => {
      active = false;
      window.removeEventListener("storage", refresh);
      window.removeEventListener(replyChangedEvent, refresh);
    };
  }, [draft.guests]);

  const guest = draft.guests.find((item) => item.id === guestId);
  const personal = screen === "personal";
  const audience = personal && guest ? guest.name : "everyone";
  const activeBlocks = personal ? (guest?.blocks ?? []) : draft.shared;
  const current = guest ? matchingLink(draft, guest) : null;
  const link =
    screen === "share" && current && loaded
      ? invitationLink(window.location.origin, current)
      : "";

  function go(next: Screen) {
    setScreen(next);
    setError("");
    setLinkStatus("");
    if (creationStages.includes(next as CreationStage)) {
      if (!creationStages.includes(screen as CreationStage))
        setEventDraft(draft.event);
      setDraft((d) => ({
        ...d,
        creationStage: next as CreationStage,
        setupComplete: false,
        resumeGuests: false,
      }));
    }
    if (next === "shared" || next === "guests")
      setDraft((d) => ({
        ...d,
        setupComplete: true,
        resumeGuests: next === "guests",
      }));
  }

  function changeEvent(value: EventBlock) {
    setEventDraft(value);
    setDraft((d) => ({ ...d, event: value }));
  }

  function openSheet(next: Sheet) {
    setSheetTrigger(
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null,
    );
    setError("");
    setUploading(false);
    setSheet(next);
  }

  function closeSheet(restoreFocus = true) {
    setSheet(null);
    setError("");
    setUploading(false);
    if (restoreFocus)
      requestAnimationFrame(() => {
        if (sheetTrigger?.isConnected)
          sheetTrigger.focus({ preventScroll: true });
        else panel.current?.focus({ preventScroll: true });
      });
  }

  function chooseGuest(id: string) {
    setGuestId(id);
    go("personal");
  }

  function addGuest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sheet?.kind !== "guest" || !sheet.name.trim()) return;
    const name = sheet.name.trim();
    const id = crypto.randomUUID();
    setDraft((d) => ({
      ...d,
      guests: [...d.guests, { id, name, blocks: [] }],
    }));
    closeSheet();
  }

  function storeEvent(value: EventBlock, after: () => void) {
    const cleaned = eventBlockSchema.safeParse(value);
    if (!cleaned.success) {
      setError("Enter an event name, date and time, and location.");
      return;
    }
    setDraft((d) => ({ ...d, event: cleaned.data }));
    setEventDraft(cleaned.data);
    after();
  }

  function changeBlocks(change: (blocks: ArtifactBlock[]) => ArtifactBlock[]) {
    if (personal) {
      setDraft((d) => ({
        ...d,
        guests: d.guests.map((g) =>
          g.id === guestId ? { ...g, blocks: change(g.blocks) } : g,
        ),
      }));
    } else {
      setDraft((d) => ({ ...d, shared: change(d.shared) }));
    }
  }

  function saveBlock(block: ArtifactBlock, move?: -1 | 1) {
    if (!isFilled(block)) return;
    changeBlocks((blocks) => {
      const index = blocks.findIndex((b) => b.id === block.id);
      if (index < 0)
        return blocks.length < maxDemoBlocks ? [...blocks, block] : blocks;
      const next = [...blocks];
      next.splice(index, 1);
      next.splice(
        Math.min(next.length, Math.max(0, index + (move ?? 0))),
        0,
        block,
      );
      return next;
    });
    closeSheet();
  }

  function prepareLink() {
    if (!guest) return;
    const next = snapshot(draft, guest);
    if (invitationLink(window.location.origin, next).length > 990_000) {
      setLinkStatus(
        "This invitation is too large for a link. Try removing a photo.",
      );
      return;
    }
    if (!current)
      setDraft((d) => ({
        ...d,
        guests: d.guests.map((item) =>
          item.id === guest.id
            ? {
                ...item,
                sharedLink: { snapshot: JSON.stringify(next), sent: false },
              }
            : item,
        ),
      }));
    go("share");
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setLinkStatus("Link copied.");
    } catch {
      linkField.current?.closest("details")?.setAttribute("open", "");
      linkField.current?.focus();
      linkField.current?.select();
      setLinkStatus("Copy the selected link to share it.");
    }
  }

  async function shareLink() {
    if (!navigator.share) {
      await copyLink();
      return;
    }
    try {
      await navigator.share({ title: draft.event.title, url: link });
      setLinkStatus("Shared. Mark sent when you’re ready.");
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) {
        setLinkStatus("Sharing unavailable. Copy the link instead.");
      }
    }
  }

  const placedEvent = (
    <EventBlockCard event={draft.event} marks={draft.design.card} />
  );

  const back = (text: string, action: () => void) => (
    <button type="button" className="ps-block-text-button" onClick={action}>
      {text}
    </button>
  );
  const bottom = (text: string, action: () => void) => (
    <div className="ps-block-bottom">
      <Button type="button" onClick={action}>
        {text}
      </Button>
    </div>
  );

  function renderScreen() {
    switch (screen) {
      case "basic":
      case "paper":
      case "typography":
      case "envelope":
        return (
          <FigmaCreationStage
            stage={screen}
            value={eventDraft}
            onChange={changeEvent}
            error={error}
            onBack={() =>
              screen === "basic"
                ? router.push("/")
                : go(creationStages[creationStages.indexOf(screen) - 1])
            }
            onNext={() => {
              const event = screen === "basic"
                ? {
                    ...eventDraft,
                    title: eventDraft.title.trim() || defaultEventBlock.title,
                    date: eventDraft.date.trim() || defaultEventBlock.date,
                    location: eventDraft.location.trim() || defaultEventBlock.location,
                    ...(!eventDraft.date.trim() ? demoSchedule : {}),
                  }
                : eventDraft;
              storeEvent(event, () =>
                go(
                  screen === "envelope"
                    ? "shared"
                    : creationStages[creationStages.indexOf(screen) + 1],
                ),
              );
            }}
            onDetail={(field) =>
              openSheet({
                kind: "detail",
                field,
                text: eventDraft[field] ?? "",
              })
            }
            onSchedule={() =>
              openSheet({
                kind: "schedule",
                date: eventDraft.dateISO ?? "",
                time: eventDraft.timeISO ?? "",
              })
            }
          />
        );
      case "shared":
        return (
          <FigmaExtrasScene
            event={draft.event}
            blocks={draft.shared}
            onAdd={() =>
              draft.shared.length < maxDemoBlocks
                ? openSheet({ kind: "tray" })
                : setError("Your envelope has room for 16 extras.")
            }
            onEditBlock={(value) =>
              openSheet({ kind: "artifact", value, fresh: false })
            }
            onEditEvent={() => go("basic")}
            onBack={() => go("envelope")}
            onContinue={() => go("guests")}
            onPreview={() => go("shared-preview")}
            undo={Boolean(removed)}
            onUndo={() => {
              if (removed && draft.shared.length < maxDemoBlocks) {
                changeBlocks((blocks) => {
                  const next = [...blocks];
                  next.splice(removed.index, 0, removed.block);
                  return next;
                });
                setRemoved(null);
              }
            }}
          />
        );
      case "personal":
        return (
          <>
            {personal ? (
              <GuestNav
                title={audience}
                backLabel="Guests"
                onBack={() => go("guests")}
              />
            ) : (
              <div className="ps-block-top" data-centered>
                {back("Back", () =>
                  go(draft.resumeGuests ? "guests" : "paper"),
                )}
                {back("Preview", () => go("shared-preview"))}
              </div>
            )}
            {personal ? (
              <div className="ps-guest-recipient">
                <GuestAvatar name={audience} />
                <h1>{audience}’s copy</h1>
                {receivedReplies[guestId] && (
                  <button
                    type="button"
                    className="ps-block-text-button"
                    onClick={() =>
                      openSheet({
                        kind: "response",
                        name: audience,
                        value: receivedReplies[guestId],
                      })
                    }
                  >
                    View RSVP · {receivedReplies[guestId].answer}
                  </button>
                )}
              </div>
            ) : (
              <h1 className="ps-ready-title">
                {draft.shared.length ? (
                  "Your envelope"
                ) : (
                  <>
                    Your invite is ready.
                    <br />
                    Add a little extra.
                  </>
                )}
              </h1>
            )}
            {!activeBlocks.length ? (
              <div
                className="ps-invite-scene"
                data-personal={personal || undefined}
              >
                <div className="ps-floating-choices">
                  <ExtraTile
                    kind="note"
                    label={
                      personal ? `Add a P.S. to ${audience}` : "Add a note"
                    }
                    onClick={() =>
                      openSheet({
                        kind: "artifact",
                        value: {
                          ...emptyBlock("note", personal),
                          color: "sage",
                          typeface: "handwritten",
                        },
                        fresh: true,
                      })
                    }
                  />
                  {!personal && (
                    <>
                      <ExtraTile
                        kind="photo"
                        label="Photo"
                        onClick={() =>
                          openSheet({
                            kind: "artifact",
                            value: emptyBlock("photo", false),
                            fresh: true,
                          })
                        }
                      />
                      <ExtraTile
                        kind="extra"
                        label="Drawing"
                        accessibleLabel="Add a block"
                        onClick={() => openSheet({ kind: "tray" })}
                      />
                    </>
                  )}
                </div>
                <EnvelopeComposition
                  variant={personal ? "personal" : "shared"}
                  event={draft.event}
                  marks={draft.design.card}
                  onEdit={
                    personal
                      ? undefined
                      : () => openSheet({ kind: "event", value: draft.event })
                  }
                />
              </div>
            ) : (
              <div className="ps-filled-envelope">
                <BlockStack
                  blocks={activeBlocks}
                  audience={audience}
                  onEdit={(value) =>
                    openSheet({ kind: "artifact", value, fresh: false })
                  }
                />
                {activeBlocks.length < maxDemoBlocks && (
                  <button
                    className="ps-extra-inline"
                    type="button"
                    aria-label="Add a block"
                    onClick={() => openSheet({ kind: "tray" })}
                  >
                    <GuestIcon name="plus" />
                    <span>Add another</span>
                  </button>
                )}
                <EnvelopeComposition
                  variant={personal ? "personal" : "shared"}
                  event={draft.event}
                  marks={draft.design.card}
                  onEdit={
                    personal
                      ? undefined
                      : () => openSheet({ kind: "event", value: draft.event })
                  }
                />
              </div>
            )}
            <div className="ps-block-bottom">
              <Button
                type="button"
                aria-label={
                  personal ? `Preview ${audience}’s invitation` : undefined
                }
                onClick={() => go(personal ? "guest-preview" : "guests")}
              >
                {personal ? "Preview" : "Choose guests"}
              </Button>
              {!personal && !draft.shared.length && (
                <p className="ps-block-help">You can add extras later.</p>
              )}
            </div>
          </>
        );
      case "shared-preview":
        return (
          <>
            <div className="ps-block-top">
              {back("Back to edit", () => go("shared"))}
            </div>
            <div
              className="ps-block-preview-stack"
              aria-label="Invitation preview"
            >
              {placedEvent}
              <BlockStack blocks={draft.shared} audience="everyone" />
            </div>
            {bottom("Continue to guests", () => go("guests"))}
          </>
        );
      case "guests":
        return (
          <>
            <GuestNav
              title="Guests"
              backLabel="Back"
              onBack={() => go("shared-preview")}
            >
              <button
                type="button"
                aria-label="Add a guest"
                aria-haspopup="dialog"
                onClick={() => openSheet({ kind: "guest", name: "" })}
              >
                <GuestIcon name="plus" />
              </button>
            </GuestNav>
            <button
              className="ps-shared-edit"
              type="button"
              aria-label="Edit shared invitation"
              onClick={() => go("shared")}
            >
              <SharedThumbnail title={draft.event.title} />
            </button>
            <div
              className="ps-block-guests"
              aria-label="Guests to invite"
              role="group"
            >
              {draft.guests.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  aria-label={`${item.name} ${guestStatus(draft, item, receivedReplies[item.id])}`}
                  onClick={() => chooseGuest(item.id)}
                >
                  <GuestAvatar name={item.name} />
                  <span className="ps-guest-name">
                    {item.name}
                    {guestStatus(draft, item, receivedReplies[item.id]) !==
                      "Ready to personalize" && (
                      <small>
                        {guestStatus(draft, item, receivedReplies[item.id])}
                      </small>
                    )}
                  </span>
                  <GuestIcon
                    name={
                      matchingLink(draft, item) && item.sharedLink?.sent
                        ? "check"
                        : item.blocks.length || item.sharedLink
                          ? "note"
                          : "plus"
                    }
                  />
                </button>
              ))}
            </div>
            <div className="ps-block-bottom">
              <Link
                className="ps-block-text-button"
                aria-label="Save & leave"
                href="/"
              >
                Done
              </Link>
            </div>
          </>
        );
      case "guest-preview":
        return (
          guest && (
            <>
              <GuestNav
                title={`${guest.name}’s copy`}
                backLabel="Back to personalization"
                onBack={() => go("personal")}
              >
                <button
                  type="button"
                  aria-label="Edit"
                  onClick={() => go("personal")}
                >
                  <Pencil size={22} aria-hidden="true" />
                </button>
              </GuestNav>
              <div className="ps-copy-preview">
                <BlockStack blocks={guest.blocks} audience={guest.name} />
                <BlockStack blocks={draft.shared} audience="everyone" />
                <EnvelopeComposition
                  variant="preview"
                  event={draft.event}
                  marks={draft.design.card}
                />
              </div>

              {guest.sharedLink && !current && (
                <p className="ps-block-help">
                  Share an updated link to send these edits.
                </p>
              )}
              {linkStatus && <p role="status">{linkStatus}</p>}
              <div className="ps-block-bottom">
                <Button
                  onClick={prepareLink}
                  aria-label={
                    current
                      ? "View invitation link"
                      : guest.sharedLink
                        ? "Create updated link"
                        : `Create ${guest.name}’s link`
                  }
                >
                  <Link2 size={20} aria-hidden="true" />
                  {current
                    ? "View link"
                    : guest.sharedLink
                      ? "Update link"
                      : "Create link"}
                </Button>
              </div>
            </>
          )
        );
      case "share":
        if (guest && current && guest.sharedLink?.sent)
          return (
            <>
              <p className="ps-block-help">3 / One copy at a time</p>
              <GuestIcon name="check" />
              <h1>
                {guest.name}’s copy
                <br />
                is marked sent.
              </h1>
              <p className="ps-guided-copy">
                Ready to make the next copy personal?
              </p>
              <span className="ps-visually-hidden" role="status">
                Marked sent
              </span>
              <div className="ps-block-bottom">
                <Button onClick={() => go("guests")}>Choose next guest</Button>
                {back("Back to guests", () => go("guests"))}
                <p className="ps-block-help">
                  Sent is tracked manually. No delivery receipt.
                </p>
              </div>
            </>
          );
        return (
          guest && (
            <>
              <GuestNav
                title="Share"
                backLabel="Preview"
                onBack={() => go("guest-preview")}
              />
              <div className="ps-share-recipient">
                <GuestAvatar name={guest.name} />
                <h1
                  aria-label={
                    guest.sharedLink?.sent
                      ? `Marked sent to ${guest.name}`
                      : `Link ready for ${guest.name}`
                  }
                >
                  {linkStatus === "Link copied."
                    ? "Link copied"
                    : `For ${guest.name}`}
                </h1>
              </div>
              <a
                className="ps-share-package"
                href={link}
                target="_blank"
                rel="noreferrer"
                aria-label="Open as guest"
              >
                <span>{draft.event.title}</span>
                {guest.blocks.length > 0 && (
                  <small>
                    <GuestIcon name="note" />
                    P.S. for {guest.name}
                  </small>
                )}
                <Eye size={20} className="ps-package-eye" aria-hidden="true" />
              </a>
              {linkStatus === "Link copied." && (
                <p className="ps-guided-copy">
                  Paste it into your message to {guest.name}.
                </p>
              )}
              <div className="ps-share-actions">
                <Button type="button" onClick={copyLink}>
                  <Copy size={20} aria-hidden="true" />
                  Copy link
                </Button>
                <Button type="button" secondary onClick={shareLink}>
                  <Share2 size={20} aria-hidden="true" />
                  Share
                </Button>
              </div>
              <p className="ps-block-help">
                Anyone with this link can open {guest.name}’s copy.
              </p>
              <details className="ps-share-link">
                <summary>View link</summary>
                <label className="ps-block-field">
                  <span className="ps-visually-hidden">Invitation link</span>
                  <input
                    aria-label="Invitation link"
                    ref={linkField}
                    readOnly
                    value={link}
                    onFocus={(event) => event.target.select()}
                  />
                </label>
              </details>
              {linkStatus && (
                <p className="ps-block-help" role="status">
                  {linkStatus}
                </p>
              )}
              <div className="ps-block-bottom">
                {current && guest.sharedLink && !guest.sharedLink.sent && (
                  <Button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        guests: d.guests.map((item) =>
                          item.id === guest.id && item.sharedLink
                            ? {
                                ...item,
                                sharedLink: { ...item.sharedLink, sent: true },
                              }
                            : item,
                        ),
                      }))
                    }
                  >
                    <GuestIcon name="check" />
                    Mark sent
                  </Button>
                )}
                {guest.sharedLink?.sent ? (
                  <p className="ps-sent-status" role="status">
                    <GuestIcon name="check" />
                    Marked sent
                  </p>
                ) : (
                  <p className="ps-block-help ps-manual-hint">
                    After you’ve shared it
                  </p>
                )}
                {back("Back to guests", () => go("guests"))}
              </div>
            </>
          )
        );
    }
  }

  function renderSheet() {
    if (!sheet) return null;
    const dismiss = () => closeSheet();
    if (sheet.kind === "response")
      return (
        <HostSheet label={`RSVP from ${sheet.name}`} onDismiss={dismiss}>
          <div className="ps-block-editor rsvp-received">
            <div className="ps-block-top">
              <button type="button" onClick={dismiss}>
                Close
              </button>
            </div>
            <h2>
              {sheet.name} · {sheet.value.answer}
            </h2>
            <ReplyExtraList extras={sheet.value.extras} />
            {!sheet.value.extras.length && <p>Just their RSVP.</p>}
          </div>
        </HostSheet>
      );
    if (sheet.kind === "tray")
      return (
        <ArtifactSelector
          onDismiss={dismiss}
          onSelect={(type) =>
            setSheet({
              kind: "artifact",
              value: emptyBlock(type, personal),
              fresh: true,
            })
          }
        />
      );
    if (sheet.kind === "detail")
      return (
        <HostSheet
          label={detailLabels[sheet.field]}
          onDismiss={dismiss}
          variant="guest"
        >
          <form
            className="fc-detail-sheet"
            onSubmit={(e) => {
              e.preventDefault();
              changeEvent({ ...eventDraft, [sheet.field]: sheet.text.trim() });
              closeSheet();
            }}
          >
            <SheetHeader
              close={dismiss}
              right={<button type="submit">Save</button>}
            />
            <h2>{detailLabels[sheet.field]}</h2>
            <textarea
              aria-label={detailLabels[sheet.field]}
              maxLength={500}
              value={sheet.text}
              onChange={(e) => setSheet({ ...sheet, text: e.target.value })}
            />
            {eventDraft[sheet.field] && (
              <button
                type="button"
                className="fc-remove"
                onClick={() => {
                  changeEvent({ ...eventDraft, [sheet.field]: "" });
                  closeSheet();
                }}
              >
                Remove
              </button>
            )}
          </form>
        </HostSheet>
      );
    if (sheet.kind === "schedule")
      return (
        <HostSheet label="Date and time" onDismiss={dismiss} variant="guest">
          <form
            className="fc-detail-sheet"
            onSubmit={(e) => {
              e.preventDefault();
              if (!sheet.date || !sheet.time) return;
              const date = new Date(`${sheet.date}T${sheet.time}`);
              changeEvent({
                ...eventDraft,
                dateISO: sheet.date,
                timeISO: sheet.time,
                date: new Intl.DateTimeFormat("en", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                }).format(date),
              });
              closeSheet();
            }}
          >
            <SheetHeader
              close={dismiss}
              right={<button type="submit">Save</button>}
            />
            <h2>Date and time</h2>
            <label>
              Date
              <input
                aria-label="Date"
                type="date"
                required
                value={sheet.date}
                onChange={(e) => setSheet({ ...sheet, date: e.target.value })}
              />
            </label>
            <label>
              Time
              <input
                aria-label="Time"
                type="time"
                required
                value={sheet.time}
                onChange={(e) => setSheet({ ...sheet, time: e.target.value })}
              />
            </label>
          </form>
        </HostSheet>
      );
    if (sheet.kind === "event")
      return (
        <HostSheet label="Edit event details" onDismiss={dismiss}>
          <form
            className="ps-block-editor ps-block-event-editor"
            onSubmit={(event) => {
              event.preventDefault();
              storeEvent(sheet.value, () => closeSheet());
            }}
          >
            <SheetHeader
              close={dismiss}
              right={<button type="submit">Save</button>}
            />
            <EventFields
              value={sheet.value}
              onChange={(value) => setSheet({ kind: "event", value })}
            />
            <EventAppearance
              value={sheet.value}
              onChange={(value) => setSheet({ kind: "event", value })}
            />
            {error && (
              <p role="alert" className="ps-block-help">
                {error}
              </p>
            )}
          </form>
        </HostSheet>
      );
    if (sheet.kind === "guest")
      return (
        <HostSheet label="Add a guest" onDismiss={dismiss} variant="guest">
          <form className="ps-block-editor" onSubmit={addGuest}>
            <SheetHeader
              close={dismiss}
              right={
                <button
                  type="submit"
                  aria-label="Add guest"
                  disabled={!sheet.name.trim()}
                >
                  Add
                </button>
              }
            />
            <GuestAvatar name={sheet.name} />
            <label className="ps-block-field">
              <small>Guest name</small>
              <input
                required
                maxLength={35}
                value={sheet.name}
                onChange={(event) =>
                  setSheet({ kind: "guest", name: event.target.value })
                }
              />
            </label>
          </form>
        </HostSheet>
      );
    const block = sheet.value;
    const name =
      block.type === "note" && personal
        ? `Note for ${audience}`
        : artifactLabels[block.type];
    const index = activeBlocks.findIndex((b) => b.id === block.id);
    return (
      <HostSheet label={`Edit ${name.toLowerCase()}`} onDismiss={dismiss}>
        <div className="ps-block-editor" data-edit-kind={block.type}>
          <SheetHeader
            close={dismiss}
            right={
              <button
                type="button"
                disabled={uploading || !isFilled(block)}
                onClick={() => saveBlock(block)}
              >
                {sheet.fresh ? "Add to invite" : "Save"}
              </button>
            }
          />
          {personal && (
            <span className="ps-editor-audience">For {audience}</span>
          )}
          <EditableArtifact
            value={block}
            audience={audience}
            event={draft.event}
            onLoadingChange={setUploading}
            onPhotoChange={(photo) =>
              setSheet((current) =>
                current?.kind === "artifact" &&
                current.value.type === "photo" &&
                current.value.id === block.id
                  ? { ...current, value: { ...current.value, photo } }
                  : current,
              )
            }
            onChange={(value) => setSheet({ ...sheet, value })}
          />
          {!sheet.fresh && (
            <div
              className="ps-block-size ps-block-manage"
              role="group"
              aria-label="Manage block"
            >
              <button
                type="button"
                onClick={() => {
                  if (!personal) setRemoved({ block, index });
                  changeBlocks((blocks) =>
                    blocks.filter((b) => b.id !== block.id),
                  );
                  closeSheet();
                }}
              >
                <Trash2 size={20} />
                <span className="sr-only">Remove block</span>
              </button>
              {index > 0 && (
                <button
                  type="button"
                  disabled={uploading || !isFilled(block)}
                  onClick={() => saveBlock(block, -1)}
                >
                  <ArrowUp size={20} />
                  <span className="sr-only">Move up</span>
                </button>
              )}
              {index >= 0 && index < activeBlocks.length - 1 && (
                <button
                  type="button"
                  disabled={uploading || !isFilled(block)}
                  onClick={() => saveBlock(block, 1)}
                >
                  <ArrowDown size={20} />
                  <span className="sr-only">Move down</span>
                </button>
              )}
            </div>
          )}
        </div>
      </HostSheet>
    );
  }

  return (
    <div className="ps-host-layout ps-block-host ps-figma-host">
      <aside className="ps-step-panel" inert={Boolean(sheet)}>
        <nav aria-label="Invitation flow steps">
          {steps.map(({ id, title, screens }, index) => (
            <button
              key={id}
              type="button"
              disabled={!loaded || (id !== "basic" && !draft.setupComplete)}
              aria-current={screens.includes(screen) ? "step" : undefined}
              onClick={() => go(id)}
            >
              <span aria-hidden="true">{index + 1}</span>
              {title}
            </button>
          ))}
        </nav>
      </aside>
      <div className="ps-host-phone">
        <div className="ps-status" aria-hidden="true">
          <span>9:41</span>
          <span>••• ▰</span>
        </div>
        <div
          className="ps-host-screen"
          inert={Boolean(sheet)}
          aria-hidden={Boolean(sheet) || undefined}
        >
          <main
            id="main"
            className="ps-flow-screen ps-block-host-screen"
            data-screen={screen}
            data-guided={
              screen === "basic" ||
              creationStages.includes(screen as CreationStage) ||
              screen === "guest-preview" ||
              screen === "shared" ||
              screen === "personal" ||
              screen === "share" ||
              undefined
            }
            tabIndex={-1}
            ref={panel}
          >
            {storageIssue && (
              <p className="ps-block-help" role="status">
                Drafts may not be saved when you leave this browser.
              </p>
            )}
            {loaded ? renderScreen() : <p role="status">Opening your draft…</p>}
          </main>
        </div>
        {renderSheet()}
        <div className="ps-home-indicator" aria-hidden="true" />
      </div>
    </div>
  );
}
