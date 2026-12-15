"use client";

import Image from "next/image";
import { Grid2X2, Send, Users } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  demoEvent,
  oldExtrasToBlocks,
  type ArtifactBlock,
  type DemoInvitation,
} from "@/lib/demo-invitation";
import { readReply, replyIdentity, replyChangedEvent } from "@/lib/demo-rsvp";
import { blockColors } from "@/lib/demo-block-styles";
import { BlockStack, EventBlockCard } from "./demo-block-cards";
import { DemoInvitePaper } from "./demo-invite-paper";
import { StationeryMarks } from "./stationery-art";
import { OpeningStoryProgress } from "./opening-story-progress";
import "./paper-opening-experience.css";
import { useSwipeNavigation } from "./use-swipe-navigation";

function subscribeToReply(notify: () => void) {
  window.addEventListener(replyChangedEvent, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(replyChangedEvent, notify);
    window.removeEventListener("storage", notify);
  };
}

const sampleBlocks: ArtifactBlock[] = [
  {
    id: "sample-photo",
    type: "photo",
    paper: "punched",
    color: "pink",
    size: "compact",
    photo: {
      src: "/till-then/envelope-style/photo.png",
      name: "A photo from Maya",
    },
    caption: "",
  },
  {
    id: "sample-note",
    type: "note",
    paper: "torn",
    color: "sage",
    size: "compact",
    typeface: "handwritten",
    text: "P.S. can’t wait to see you.",
  },
];

function Art({
  name,
  width,
  height,
  className,
}: {
  name: string;
  width: number;
  height: number;
  className?: string;
}) {
  return (
    <Image
      className={className}
      src={`/opening-flow/${name}`}
      width={width}
      height={height}
      alt=""
      unoptimized
      loading="eager"
      draggable={false}
    />
  );
}
function OpenEnvelope({ children }: { children: ReactNode }) {
  return (
    <div className="po-envelope">
      <Art
        name="back.svg"
        width={356}
        height={435}
        className="po-envelope-back"
      />
      <div className="po-envelope-letter">{children}</div>
      <Art
        name="front-left.svg"
        width={155}
        height={257}
        className="po-front-left"
      />
      <Art
        name="front-right.svg"
        width={155}
        height={257}
        className="po-front-right"
      />
      <Art
        name="front-bottom.svg"
        width={355}
        height={146}
        className="po-front-bottom"
      />
    </div>
  );
}

export function PaperOpeningExperience({
  step,
  invitation,
  onOpen,
  onReply,
  onRewind,
}: {
  step: "sealed" | "opening" | "contents";
  invitation?: DemoInvitation;
  onOpen: () => void;
  onReply: () => void;
  onRewind: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const identity = replyIdentity(invitation);
  const submittedAnswer = useSyncExternalStore(subscribeToReply, () => readReply(identity)?.submitted?.answer ?? "", () => "");
  const [scale, setScale] = useState(1);
  const [viewportHeight, setViewportHeight] = useState(831);
  const [gallery, setGallery] = useState(true);
  const [showGuests, setShowGuests] = useState(false);
  const [index, setIndex] = useState(0);
  const [pull, setPull] = useState(0);
  const [drag, setDrag] = useState(0);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const suppressClick = useRef(false);
  const gridButton = useRef<HTMLButtonElement>(null);
  const guestHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (showGuests) guestHeading.current?.focus({ preventScroll: true });
  }, [showGuests]);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const resize = new ResizeObserver(([entry]) => {
      setScale(entry.contentRect.width / 402);
      setViewportHeight(entry.contentRect.height);
    });
    resize.observe(element);
    return () => resize.disconnect();
  }, []);
  const shared =
    invitation?.version === 2
      ? invitation.shared
      : invitation
        ? oldExtrasToBlocks(invitation.shared, false)
        : sampleBlocks;
  const personal =
    invitation?.version === 2
      ? invitation.personal
      : invitation
        ? oldExtrasToBlocks(invitation.personal, true)
        : [];
  const blocks = [
    ...shared.filter((block) => block.type !== "keepsakes").map((block) => ({ block, audience: "everyone" })),
    ...personal.filter((block) => block.type !== "keepsakes").map((block) => ({
      block,
      audience: invitation?.guest ?? "Sam",
    })),
  ];
  const labels = [
    "Invitation",
    ...blocks.map(({ block, audience }, i) =>
      !invitation
        ? ["Photo", "Note"][i]
        : block.type === "note"
          ? audience === "everyone"
            ? "Shared note"
            : `P.S. to ${audience}`
          : block.type === "photo"
              ? "Photo"
              : "Drawing",
    ),
  ];
  const event =
    invitation?.version === 2
      ? invitation.event
      : { ...demoEvent, color: "neutral" as const, size: "compact" as const };
  const eventCard =
    invitation?.version === 1 ? (
      <DemoInvitePaper design={invitation.design} />
    ) : (
      <EventBlockCard event={event} marks={invitation?.design.card} />
    );
  function card(i: number) {
    return i === 0 ? (
      eventCard
    ) : (
      <BlockStack
        blocks={[blocks[i - 1].block]}
        audience={blocks[i - 1].audience}
      />
    );
  }
  function openInvitation() {
    setShowGuests(false);
    setGallery(true);
    setIndex(0);
    setPull(0);
    onOpen();
  }
  function select(i: number) {
    setIndex(i);
    setGallery(false);
    setDrag(0);
    host.current?.querySelector<HTMLElement>(".po-canvas")?.focus({ preventScroll: true });
  }
  function next(delta: number) {
    if (delta > 0 && index === labels.length - 1) {
      setShowGuests(true);
      return;
    }
    setIndex((i) => Math.max(0, Math.min(labels.length - 1, i + delta)));
    setDrag(0);
  }
  function begin(e: React.PointerEvent<HTMLElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    pointer.current = { x: e.clientX, y: e.clientY };
    suppressClick.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function cancel() {
    pointer.current = null;
    setDrag(0);
    setPull(0);
    suppressClick.current = true;
  }
  function navigate(delta: number) {
    if (step === "opening") return;
    if (step === "sealed") {
      if (delta > 0) openInvitation();
      return;
    }
    if (showGuests) {
      if (delta > 0) onReply();
      else {
        setShowGuests(false);
        setGallery(false);
        setIndex(labels.length - 1);
      }
    } else if (gallery) {
      if (delta > 0) select(0);
      else onRewind();
    } else if (delta < 0 && index === 0) setGallery(true);
    else next(delta);
  }
  const swipe = useSwipeNavigation(navigate, step === "contents");
  const availableHeight = viewportHeight / scale;
  const canvasHeight =
    gallery && !showGuests && step === "contents"
      ? Math.max(
          availableHeight,
          labels.length > 4
            ? 650 + Math.ceil((labels.length - 4) / 2) * 235
            : 0,
        )
      : availableHeight;
  return (
    <div
      ref={host}
      className="paper-opening ps-block-recipient"
      data-envelope-color={
        "envelopeColor" in event
          ? (event.envelopeColor ?? "neutral")
          : "neutral"
      }
      data-phase={step}
      data-gallery={gallery}
      data-guests={showGuests}
      data-sample={!invitation || undefined}
      style={{ "--po-scale": scale } as CSSProperties}
    >
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        style={{ position: "absolute" }}
      >
        <defs>
          {Object.entries(blockColors).map(([name, value]) => {
            const rgb = [1, 3, 5].map(
              (i) => parseInt(value.fill.slice(i, i + 2), 16) / 255,
            );
            return (
              <filter
                key={name}
                id={`po-tone-${name}`}
                colorInterpolationFilters="sRGB"
              >
                <feColorMatrix
                  type="matrix"
                  values={
                    rgb
                      .map(
                        (c) => `${0.2126 * c} ${0.7152 * c} ${0.0722 * c} 0 0`,
                      )
                      .join(" ") + " 0 0 0 1 0"
                  }
                />
              </filter>
            );
          })}
        </defs>
      </svg>
      <div
        className="po-canvas"
        {...swipe.handlers}
        tabIndex={0}
        aria-label="Invitation pages. Click either side or drag to turn the page."
        data-dragging={Boolean(swipe.offset)}
        style={
          {
            height: canvasHeight,
            "--po-canvas-height": `${canvasHeight}px`,
            transform: `translateX(-50%) scale(${scale})`,
          } as CSSProperties
        }
      >
        <OpeningStoryProgress
          stage={step !== "contents" ? 0 : showGuests ? 3 : gallery ? 1 : 2}
          progress={
            step === "sealed"
              ? 0.2 + pull * 0.35
              : step === "opening"
                ? 0.9
                : !gallery && !showGuests
                  ? 0.5 + index / (labels.length * 2)
                  : 0.5
          }
          opening={step === "opening"}
        />
        {step === "contents" && (
          <>
            <button
              type="button"
              className="po-edge po-edge-left"
              data-swipe-target
              aria-label="Previous view"
              onClick={() => navigate(-1)}
            />
            <button
              type="button"
              className="po-edge po-edge-right"
              data-swipe-target
              aria-label="Next view"
              onClick={() => navigate(1)}
            />
          </>
        )}
        {step === "sealed" && (
          <>
            <button
              type="button"
              className="po-open-prompt"
              aria-label="Open invitation"
              onClick={openInvitation}
            >
              Swipe to open...
            </button>
            <div className="po-swipe-line">
              <Art name="swipe-line.svg" width={340} height={1} />
            </div>
            <button
              type="button"
              className="po-closed"
              aria-label={
                invitation
                  ? `Open invitation for ${invitation.guest}`
                  : "Open invitation from Maya"
              }
              onClick={() => {
                if (!suppressClick.current) openInvitation();
                suppressClick.current = false;
              }}
              style={{
                transform: `translateY(${-pull * 45}px) rotate(${pull * 1.93}deg)`,
              }}
              onPointerDown={begin}
              onPointerMove={(e) => {
                if (!pointer.current) return;
                const dx = e.clientX - pointer.current.x;
                const dy = pointer.current.y - e.clientY;
                if (Math.hypot(dx, dy) > 5) suppressClick.current = true;
                setPull(Math.min(1, Math.max(0, Math.max(dx, dy) / 100)));
              }}
              onPointerUp={(e) => {
                if (!pointer.current) return;
                const dx = e.clientX - pointer.current.x;
                const dy = pointer.current.y - e.clientY;
                pointer.current = null;
                if (Math.max(dx, dy) > 45) openInvitation();
                else setPull(0);
              }}
              onPointerCancel={cancel}
              onLostPointerCapture={() => {
                if (pointer.current) cancel();
              }}
            >
              <Art name="closed.png" width={372} height={269} />
              {invitation && (
                <div className="po-cover-marks">
                  <StationeryMarks marks={invitation.design.cover} />
                </div>
              )}
            </button>
          </>
        )}
        {step === "opening" && (
          <section className="po-reveal" aria-label="Opening your invitation">
            <Art name="turn.png" width={381} height={281} className="po-turn" />
            <div className="po-reveal-papers" aria-hidden="true">
              {blocks.length > 1 && (
                <Art
                  name="torn.png"
                  width={265}
                  height={209}
                  className="po-reveal-torn"
                />
              )}
              {blocks.length > 0 && (
                <Art
                  name="punched.png"
                  width={268}
                  height={192}
                  className="po-reveal-punched"
                />
              )}
              <OpenEnvelope>{eventCard}</OpenEnvelope>
            </div>
          </section>
        )}
        {step === "contents" && (
          <>
            <div className="po-toolbar">
              <button
                type="button"
                ref={gridButton}
                aria-label="All keepsakes"
                aria-pressed={gallery && !showGuests}
                onClick={() => {
                  setShowGuests(false);
                  setGallery(showGuests ? true : !gallery);
                }}
              >
                <Grid2X2 size={22} />
              </button>
              <button
                type="button"
                aria-label="Guest overview"
                aria-pressed={showGuests}
                onClick={() => setShowGuests((v) => !v)}
              >
                <Users size={22} />
              </button>
              <button type="button" aria-label="Reply" onClick={onReply}>
                <Send size={22} />
              </button>
            </div>
            {showGuests ? (
              <section className="po-guests" aria-label="Guest overview">
                {submittedAnswer && <p className="po-rsvp-status" role="status">Your RSVP: {submittedAnswer}</p>}
                {[
                  {
                    title: "Who’s going",
                    names: [...(invitation ? [] : ["Sophia", "Meera", "Steven"]), ...(submittedAnswer === "Going" ? ["You"] : [])],
                  },
                  {
                    title: "Waiting on...",
                    names: [...(invitation ? [] : ["Brenda", "Julia"]), ...(!submittedAnswer ? ["You"] : [])],
                  },
                ].map((group, groupIndex) => (
                  <div className="po-guest-group" key={group.title}>
                    <h2
                      ref={groupIndex === 0 ? guestHeading : undefined}
                      tabIndex={-1}
                    >
                      {group.title}
                    </h2>
                    <ul>
                      {group.names.map((name, i) => (
                        <li key={name}>
                          <span className="po-guest-envelope">
                            <Art
                              name={`guest-envelope-${name === "You" ? 3 : i}.svg`}
                              width={82.6546}
                              height={
                                i === 0 && groupIndex === 0
                                  ? 97.7597
                                  : i === 2
                                    ? 97.7596
                                    : 97.7591
                              }
                            />
                          </span>
                          <span>{name}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                <button
                  type="button"
                  className="po-rsvp-button"
                  onClick={onReply}
                >
                  {submittedAnswer ? "Change RSVP" : "RSVP"}
                </button>
              </section>
            ) : (
              <div className="po-items">
                {labels.map((label, i) => (
                  <div
                    key={i}
                    className={`po-item ${!gallery && i === index ? "po-active" : ""}`}
                    data-item={i}
                    aria-hidden={!gallery && i !== index}
                    inert={!gallery && i !== index}
                    style={
                      {
                        "--po-x": `${(i === index + 1 ? 209 : (i - index) * 350) + drag + swipe.offset / scale}px`,
                        "--po-y":
                          i > 3
                            ? `${650 + Math.floor((i - 4) / 2) * 235}px`
                            : undefined,
                        "--po-column": i % 2 ? "218px" : "24px",
                      } as CSSProperties
                    }
                  >
                    <div className="po-item-face" inert={gallery}>
                      {i === 0 && gallery ? (
                        <OpenEnvelope>{eventCard}</OpenEnvelope>
                      ) : (
                        card(i)
                      )}
                    </div>
                    {gallery && (
                      <button
                        type="button"
                        className="po-item-hit"
                        data-swipe-target
                        aria-label={`View ${label.toLowerCase()}`}
                        onClick={() => select(i)}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
            {!gallery && !showGuests && (
              <>
                <div
                  className="po-pagination"
                  aria-label="Invitation keepsakes"
                >
                  {labels.map((label, i) => (
                    <button
                      key={i}
                      type="button"
                      className="po-dot"
                      aria-label={`View ${label.toLowerCase()}`}
                      aria-current={i === index ? "true" : undefined}
                      onClick={() => select(i)}
                    >
                      <span />
                    </button>
                  ))}
                </div>
                <p className="sr-only" role="status">
                  {labels[index]}, {index + 1} of {labels.length}
                </p>
                <div className="po-empty-envelope">
                  <Art
                    name="empty-envelope.svg"
                    width={264.056}
                    height={322.908}
                  />
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
