"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  Check,
  Bookmark,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  comparableInvitation,
  defaultEventBlock,
  type DemoInvitation,
  type EventBlock,
} from "@/lib/demo-invitation";
import {
  emptyReply,
  readReply,
  replyIdentity,
  replyExtraFilled,
  writeReply,
  type ReplyExtra,
  type ReplyPayload,
  type ReplyRecord,
} from "@/lib/demo-rsvp";
import assets from "@/lib/figma-rsvp-assets.json";
import { FigmaAsset, FigmaButton } from "./figma-creation-flow";
import { EventBlockCard, BlockStack } from "./demo-block-cards";
import { HostSheet } from "./demo-host-sheets";
import { EditableArtifact } from "./invite-artifact-editor";
import { ReplyVoiceEditor } from "./reply-voice-editor";
import { OpeningStoryProgress } from "./opening-story-progress";
import type { ReplyStep } from "./guest-reply";
import "./demo-host-blocks.css";
import "./figma-current-flow.css";
import "./rsvp-flow.css";
import { useSwipeNavigation } from "./use-swipe-navigation";

const choices = [
  { label: "Yes", value: "Going" },
  { label: "No", value: "Can’t make it" },
] as const;
type Modal =
  { kind: "tray" } | { kind: "extra"; value: ReplyExtra; fresh: boolean };
export function ReplyAnswerCard({
  answer,
  onSelect,
  onLater,
  drawing = false,
}: {
  answer: string;
  drawing?: boolean;
  onSelect?: (value: ReplyPayload["answer"]) => void;
  onLater?: () => void;
}) {
  return (
    <div
      className="rsvp-answer-card"
      role={onSelect ? "group" : undefined}
      aria-label="Your reply"
    >
      {choices.map(({ label, value }) => (
        <button
          type="button"
          key={value}
          className="rsvp-answer"
          aria-pressed={answer === value}
          disabled={!onSelect}
          onClick={() => onSelect?.(value)}
        >
          {label}
          {answer === value && (
            <span className="reply-circle" data-drawing={drawing || undefined}>
              <FigmaAsset asset={assets["577-4518"].imgVector151} />
            </span>
          )}
        </button>
      ))}
      {onLater ? (
        <button type="button" className="rsvp-later" onClick={onLater}>
          Decide later
        </button>
      ) : (
        <span className="rsvp-later" aria-hidden="true">
          Decide later
        </span>
      )}
    </div>
  );
}
function ReplyEnvelope({
  event,
  answer,
}: {
  event: EventBlock;
  answer: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setScale(Math.min(1, entry.contentRect.width / 368)),
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  const art = assets["577-4564"];
  return (
    <div className="rsvp-envelope" ref={ref} style={{ height: 452 * scale }}>
      <div
        className="rsvp-envelope-art"
        style={{ transform: `scale(${scale})` }}
      >
        <FigmaAsset className="rsvp-envelope-back" asset={art.imgUnion} />
        <div className="rsvp-envelope-invite">
          <EventBlockCard event={event} />
        </div>
        <div className="rsvp-envelope-answer">
          <ReplyAnswerCard answer={answer} />
        </div>
        <FigmaAsset className="rsvp-envelope-left" asset={art.imgFront1} />
        <FigmaAsset className="rsvp-envelope-right" asset={art.imgFront2} />
        <FigmaAsset className="rsvp-envelope-front" asset={art.imgFront3} />
      </div>
    </div>
  );
}
export function ReplyExtraList({
  extras,
  onEdit,
}: {
  extras: ReplyExtra[];
  onEdit?: (extra: ReplyExtra) => void;
}) {
  return (
    <div className="rsvp-extra-list">
      {extras.map((extra) => (
        <div className="rsvp-extra-item" key={extra.id}>
          {extra.type === "voice" ? (
            <article className="rsvp-voice-card">
              <span>Voice note</span>
              <audio src={extra.src} controls aria-label="Voice note" />
              {onEdit && (
                <button
                  type="button"
                  aria-label="Edit voice note"
                  onClick={() => onEdit(extra)}
                >
                  <Pencil size={18} />
                </button>
              )}
            </article>
          ) : (
            <BlockStack blocks={[extra]} audience="your host" onEdit={onEdit} />
          )}
        </div>
      ))}
    </div>
  );
}
function VoiceIcon() {
  const a = assets["577-4668"];
  const parts = [
    [a.imgVector145, 0, 7],
    [a.imgVector146, 7.36, 0],
    [a.imgVector147, 16.82, 6.33],
    [a.imgVector148, 28.47, 2.56],
    [a.imgVector149, 36.44, 5.77],
    [a.imgVector150, 44.17, 11.66],
  ] as const;
  return (
    <span className="rsvp-voice-icon" aria-hidden="true">
      {parts.map(([asset, x, y], i) => (
        <span key={i} style={{ left: x, top: y }}>
          <FigmaAsset asset={asset} />
        </span>
      ))}
    </span>
  );
}
function ReplyTray({
  onSelect,
  onClose,
}: {
  onSelect: (type: "photo" | "drawing" | "note" | "voice") => void;
  onClose: () => void;
}) {
  return (
    <HostSheet label="Add to your reply" variant="tray" onDismiss={onClose}>
      <button
        type="button"
        className="rsvp-tray-handle"
        aria-label="Close extras"
        onClick={onClose}
      >
        <FigmaAsset asset={assets["577-4668"].imgSheetHandle} />
      </button>
      <div className="rsvp-tray-grid">
        {(["photo", "drawing", "note", "voice"] as const).map((type) => (
          <button
            type="button"
            key={type}
            aria-label={`Add ${type === "drawing" ? "a drawing" : type === "voice" ? "a voice note" : `a ${type}`}`}
            onClick={() => onSelect(type)}
          >
            <span className="rsvp-tray-art">
              {type === "voice" ? (
                <VoiceIcon />
              ) : (
                <Image
                  src={`/figma-rsvp/${type}.png`}
                  width={type === "photo" ? 111 : type === "drawing" ? 90 : 109}
                  height={type === "photo" ? 98 : type === "drawing" ? 103 : 78}
                  alt=""
                  unoptimized
                />
              )}
            </span>
            <span>
              {type === "photo"
                ? "Add photo"
                : type === "drawing"
                  ? "Draw doodle"
                  : type === "note"
                    ? "Add a note"
                    : "Voice note"}
            </span>
          </button>
        ))}
      </div>
    </HostSheet>
  );
}
function newExtra(type: "photo" | "drawing" | "note" | "voice"): ReplyExtra {
  const id = crypto.randomUUID();
  if (type === "voice") return { id, type, src: "", seconds: 0 };
  const base = {
    id,
    color: "neutral",
    size: "compact",
    paper: "plain",
  } as const;
  if (type === "note")
    return {
      ...base,
      type,
      color: "pink",
      paper: "punched",
      typeface: "sans",
      text: "",
    };
  if (type === "photo") return { ...base, type, photo: null, caption: "" };
  return { ...base, type, marks: [] };
}
export function RsvpFlow({
  step,
  onStep,
  onResponse,
  invitation,
  onInvitation,
}: {
  step: string;
  onStep: (step: ReplyStep) => void;
  onResponse: (answer: string) => void;
  invitation?: DemoInvitation;
  onInvitation: () => void;
}) {
  const identity = replyIdentity(invitation);
  const event = invitation
    ? comparableInvitation(invitation).event
    : {
        ...defaultEventBlock,
        color: "neutral" as const,
        typeface: "sans" as const,
      };
  const [record, setRecord] = useState<ReplyRecord>({
    identity,
    draft: emptyReply,
    kept: false,
  });
  const [loaded, setLoaded] = useState(false);
  const [selection, setSelection] = useState<ReplyPayload["answer"]>("");
  const [geometry, setGeometry] = useState({ scale: 1, height: 831 });
  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry.contentRect.width) return;
      const scale = entry.contentRect.width / 402;
      setGeometry({ scale, height: entry.contentRect.height / scale });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const [modal, setModal] = useState<Modal | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [undo, setUndo] = useState<{ extra: ReplyExtra; index: number } | null>(
    null,
  );
  const trigger = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setRecord(
        readReply(identity) ?? { identity, draft: emptyReply, kept: false },
      );
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [identity]);
  useEffect(() => {
    if (!loaded) return;
    try {
      writeReply(record);
    } catch {
      queueMicrotask(() =>
        setError(
          "Your draft could not be saved. Remove a large attachment and try again.",
        ),
      );
    }
  }, [record, loaded]);
  useEffect(() => {
    main.current?.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [step]);
  useEffect(() => {
    if (step !== "sending") return;
    const timer = setTimeout(
      () => onStep("sent"),
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 700,
    );
    return () => clearTimeout(timer);
  }, [step, onStep]);
  useEffect(() => {
    if (!selection || step !== "reply") return;
    const timer = setTimeout(
      () => {
        setSelection("");
        onStep("ps");
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 80 : 850,
    );
    return () => clearTimeout(timer);
  }, [selection, step, onStep]);
  const draft = record.draft;
  const active = [
    "reply",
    "ps",
    "draw",
    "tuck",
    "sending",
    "sent",
    "guestlist",
    "end",
  ].includes(step);
  const confirmed = step === "sent" || step === "end" || step === "guestlist";
  const edit = (change: Partial<ReplyPayload>) =>
    setRecord((r) => ({ ...r, draft: { ...r.draft, ...change } }));
  function open(next: Modal) {
    trigger.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setBusy(false);
    setError("");
    setModal(next);
  }
  function close() {
    setModal(null);
    setBusy(false);
    setError("");
    requestAnimationFrame(() => {
      if (trigger.current?.isConnected)
        trigger.current.focus({ preventScroll: true });
      else heading.current?.focus({ preventScroll: true });
    });
  }
  function go(next: ReplyStep) {
    setSelection("");
    setError("");
    onStep(next);
  }
  function saveExtra(value: ReplyExtra, move = 0) {
    if (!replyExtraFilled(value)) return;
    const extras = [...draft.extras];
    const index = extras.findIndex((e) => e.id === value.id);
    if (index < 0) {
      if (extras.length >= 8) return;
      extras.push(value);
    } else {
      extras.splice(index, 1);
      extras.splice(
        Math.max(0, Math.min(extras.length, index + move)),
        0,
        value,
      );
    }
    edit({ extras });
    close();
  }
  function send() {
    if (!draft.answer) {
      go("reply");
      return;
    }
    const next = {
      ...record,
      submitted: structuredClone(draft),
      submittedAt: new Date().toISOString(),
    };
    try {
      writeReply(next);
      setRecord(next);
      go("sending");
    } catch {
      setError(
        "Your reply could not be saved. Remove a large attachment and try again.",
      );
    }
  }
  function keep() {
    const next = {
      ...record,
      kept: true,
      ...(invitation ? { keptInvitation: JSON.stringify(invitation) } : {}),
    };
    try {
      writeReply(next);
      setRecord(next);
      go("end");
    } catch {
      setError(
        "This invitation could not be kept. Try again when browser storage is available.",
      );
    }
  }
  const back = () =>
    step === "reply"
      ? onInvitation()
      : step === "ps"
        ? go("reply")
        : step === "tuck"
          ? go("ps")
          : onInvitation();
  const navigate = (direction: number) => {
    if (direction < 0) {
      setSelection("");
      back();
    } else if (step === "reply" && draft.answer && !selection) go("ps");
    else if (step === "ps" || step === "draw") go("tuck");
  };
  const swipe = useSwipeNavigation(
    navigate,
    loaded &&
      !modal &&
      !selection &&
      ["reply", "ps", "draw", "tuck"].includes(step),
  );
  return (
    <div
      ref={viewport}
      className="rsvp-flow ps-block-host ps-figma-host ps-block-recipient"
      data-reply-step={step}
      data-sample={!invitation || undefined}
      hidden={!active}
    >
      <main
        ref={main}
        className="rsvp-main"
        {...swipe.handlers}
        tabIndex={0}
        data-dragging={Boolean(swipe.offset)}
        style={{
          width: 402,
          height: geometry.height,
          transform: `scale(${geometry.scale})`,
        }}
        inert={Boolean(modal)}
        aria-hidden={Boolean(modal) || undefined}
      >
        <OpeningStoryProgress
          stage={4}
          progress={
            confirmed && record.submitted ? 1 : step === "reply" ? 0.5 : 0.75
          }
        />
        <nav className="rsvp-nav" aria-label="Reply navigation">
          <button
            type="button"
            className="rsvp-back"
            onClick={() => {
              setSelection("");
              back();
            }}
          >
            Back
          </button>
          {(step === "ps" || step === "draw") && (
            <FigmaButton onClick={() => go("tuck")} label="Review reply">
              Review reply
            </FigmaButton>
          )}
        </nav>
        {["reply", "ps", "draw", "tuck"].includes(step) && (
          <>
            <button
              type="button"
              className="rsvp-edge rsvp-edge-left"
              data-swipe-target
              aria-label="Previous view"
              onClick={() => navigate(-1)}
            />
            <button
              type="button"
              className="rsvp-edge rsvp-edge-right"
              data-swipe-target
              aria-label="Next view"
              disabled={
                step === "tuck" ||
                (step === "reply" && (!draft.answer || Boolean(selection)))
              }
              onClick={() => navigate(1)}
            />
          </>
        )}
        {!loaded ? (
          <p role="status">Opening your reply…</p>
        ) : step === "reply" ? (
          <>
            <h1 ref={heading} tabIndex={-1}>
              Your RSVP
            </h1>
            <ReplyAnswerCard
              answer={draft.answer}
              drawing={Boolean(selection)}
              onSelect={(answer) => {
                edit({ answer });
                onResponse(answer);
                setSelection(answer);
              }}
              onLater={() => {
                setSelection("");
                onInvitation();
              }}
            />
            <div className="rsvp-still-life" aria-hidden="true">
              <FigmaAsset
                className="rsvp-still-punched"
                asset={assets["560-3295"].imgPunchedCard}
              />
              <FigmaAsset
                className="rsvp-still-envelope"
                asset={assets["560-3295"].imgEnvelopeOpen}
              />
              <div className="rsvp-still-invite">
                <EventBlockCard event={event} />
              </div>
            </div>
          </>
        ) : step === "ps" || step === "draw" ? (
          <>
            <h1 ref={heading} tabIndex={-1}>
              Make your RSVP
              <br />
              extra special
            </h1>
            <div className="rsvp-collage">
              <button
                className="rsvp-add-extra"
                type="button"
                aria-label="Add to your reply"
                aria-haspopup="dialog"
                disabled={draft.extras.length >= 8}
                onClick={() => open({ kind: "tray" })}
              >
                <FigmaAsset asset={assets["577-4564"].imgGroup19} />
              </button>
              <ReplyExtraList
                extras={draft.extras}
                onEdit={(value) => open({ kind: "extra", value, fresh: false })}
              />
            </div>
            <ReplyEnvelope event={event} answer={draft.answer} />
            <footer className="rsvp-extras-footer">
              {!draft.extras.length && (
                <button type="button" onClick={() => go("tuck")}>
                  Skip
                </button>
              )}
              {undo && (
                <button
                  type="button"
                  onClick={() => {
                    if (draft.extras.length < 8) {
                      const extras = [...draft.extras];
                      extras.splice(undo.index, 0, undo.extra);
                      edit({ extras });
                      setUndo(null);
                    }
                  }}
                >
                  Undo remove
                </button>
              )}
              <span>
                {draft.extras.length >= 8
                  ? "8 extras maximum"
                  : "Extras are optional"}
              </span>
            </footer>
          </>
        ) : step === "tuck" || step === "sending" ? (
          <>
            <h1 ref={heading} tabIndex={-1}>
              {step === "sending" ? "Sending your RSVP…" : "Your reply"}
            </h1>
            <button
              type="button"
              className="rsvp-summary"
              aria-label="Change RSVP answer"
              disabled={step === "sending"}
              onClick={() => go("reply")}
            >
              <span className="reply-mail-answer">
                {draft.answer || "Choose an answer"}
              </span>
              <Pencil size={20} />
            </button>
            <ReplyExtraList
              extras={draft.extras}
              onEdit={
                step === "sending"
                  ? undefined
                  : (value) => open({ kind: "extra", value, fresh: false })
              }
            />
            {!draft.extras.length && (
              <p className="rsvp-quiet">Just your RSVP.</p>
            )}
            <ReplyEnvelope event={event} answer={draft.answer} />
            <footer className="rsvp-submit">
              <FigmaButton
                primary
                disabled={step === "sending" || !draft.answer}
                onClick={send}
              >
                {step === "sending"
                  ? "Sending…"
                  : record.submitted
                    ? "Update RSVP"
                    : "Send RSVP"}
              </FigmaButton>
            </footer>
          </>
        ) : confirmed ? (
          <>
            <h1 ref={heading} tabIndex={-1} aria-live="polite">
              {!record.submitted
                ? "Keep this invitation"
                : record.kept && step === "end"
                  ? "Invitation kept"
                  : "RSVP sent"}
            </h1>
            {record.submitted ? (
              <>
                <div className="rsvp-confirmed">
                  <Check size={28} />
                  <span>{record.submitted.answer}</span>
                </div>
                <p className="rsvp-quiet">
                  {invitation?.guest ? `${invitation.guest} · ` : ""}
                  {event.title}
                </p>
              </>
            ) : (
              <p className="rsvp-quiet">You can RSVP whenever you’re ready.</p>
            )}
            <div className="rsvp-kept-invite">
              <EventBlockCard event={event} />
            </div>
            <div className="rsvp-completion-actions">
              {record.submitted && !record.kept && (
                <FigmaButton primary onClick={keep}>
                  <Bookmark size={18} />
                  Keep invitation
                </FigmaButton>
              )}
              <FigmaButton onClick={onInvitation}>View invitation</FigmaButton>
              <button type="button" onClick={() => go("reply")}>
                {record.submitted ? "Change RSVP" : "RSVP"}
              </button>
            </div>
          </>
        ) : null}
        {error && (
          <p className="fc-error" role="alert">
            {error}
          </p>
        )}
      </main>
      {modal?.kind === "tray" && (
        <ReplyTray
          onClose={close}
          onSelect={(type) =>
            setModal({ kind: "extra", value: newExtra(type), fresh: true })
          }
        />
      )}
      {modal?.kind === "extra" && (
        <HostSheet
          label={`Edit ${modal.value.type === "voice" ? "voice note" : modal.value.type}`}
          onDismiss={close}
        >
          <div className="ps-block-editor" data-edit-kind={modal.value.type}>
            <div className="ps-block-top">
              <button type="button" onClick={close}>
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || !replyExtraFilled(modal.value)}
                onClick={() => saveExtra(modal.value)}
              >
                {modal.fresh ? "Add to reply" : "Save"}
              </button>
            </div>
            {modal.value.type === "voice" ? (
              <ReplyVoiceEditor
                value={modal.value}
                onBusy={setBusy}
                onChange={(value) => setModal({ ...modal, value })}
              />
            ) : (
              <EditableArtifact
                value={modal.value}
                event={event}
                audience="your host"
                onLoadingChange={setBusy}
                onChange={(value) => setModal({ ...modal, value })}
                onPhotoChange={(photo) =>
                  setModal((current) =>
                    current?.kind === "extra" && current.value.type === "photo"
                      ? { ...current, value: { ...current.value, photo } }
                      : current,
                  )
                }
              />
            )}
            {!modal.fresh && (
              <div
                className="ps-block-manage"
                role="group"
                aria-label="Manage extra"
              >
                <button
                  type="button"
                  aria-label="Remove extra"
                  onClick={() => {
                    setUndo({
                      extra: modal.value,
                      index: draft.extras.findIndex(
                        (e) => e.id === modal.value.id,
                      ),
                    });
                    edit({
                      extras: draft.extras.filter(
                        (e) => e.id !== modal.value.id,
                      ),
                    });
                    close();
                  }}
                >
                  <Trash2 size={20} />
                </button>
                <button
                  type="button"
                  aria-label="Move up"
                  disabled={busy || draft.extras[0]?.id === modal.value.id}
                  onClick={() => saveExtra(modal.value, -1)}
                >
                  <ArrowUp size={20} />
                </button>
                <button
                  type="button"
                  aria-label="Move down"
                  disabled={busy || draft.extras.at(-1)?.id === modal.value.id}
                  onClick={() => saveExtra(modal.value, 1)}
                >
                  <ArrowDown size={20} />
                </button>
              </div>
            )}
          </div>
        </HostSheet>
      )}
    </div>
  );
}
