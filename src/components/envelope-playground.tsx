"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import Image from "next/image";
import type { DemoInvitation } from "@/lib/demo-invitation";
import { DemoInvitePaper } from "./demo-invite-paper";
import { BlockStack, EventBlockCard } from "./demo-block-cards";
import { DemoExtrasPreview, hasExtras } from "./guest-attachments";
import { replySteps, type ReplyStep } from "./guest-reply";
import { RsvpFlow } from "./rsvp-flow";
import { PaperOpeningExperience } from "./paper-opening-experience";
import {
  SwipeEnvelope,
  envelopeArt as art,
  envelopeMailMs,
  envelopeOpenMs,
} from "./swipe-envelope";
function InviteArt() {
  return (
    <Image
      src={`${art}invite.png`}
      alt="Maya’s housewarming — green invitation with a hand-drawn house and white border"
      width={270}
      height={364}
      draggable={false}
      unoptimized
    />
  );
}

type Step =
  ReplyStep | "sealed" | "opening" | "contents" | "reply" | "mailing" | "end";
const steps: { step: Step; title: string; note: string }[] = [
  {
    step: "sealed",
    title: "Open the envelope",
    note: "Slide the seal; the flap follows your hand.",
  },
  {
    step: "contents",
    title: "Explore the keepsakes",
    note: "Swipe through four items. Drag to pick one up.",
  },
  {
    step: "reply",
    title: "Mail your RSVP",
    note: "Choose a response and send it on its way.",
  },
  {
    step: "end",
    title: "Keep the invitation",
    note: "Event details, downloads, and a way back in.",
  },
];
const names = ["Invitation", "Photo", "Voice memo", "Sticker"];
const paperNames = ["Invitation", "Photo", "Note"];
const responses = ["I’m coming", "Maybe", "I can’t make it"];
const demoOpenMs = 1150;

function saveFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function EnvelopePlayground({
  demo = false,
  invitation,
}: {
  demo?: boolean;
  invitation?: DemoInvitation;
}) {
  const [replyVersion, setReplyVersion] = useState(0);
  const [step, setStep] = useState<Step>("sealed");
  const [index, setIndex] = useState(0);
  const [gallery, setGallery] = useState(false);
  const galleryToggle = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [response, setResponse] = useState("");
  const [sent, setSent] = useState(false);
  const [notice, setNotice] = useState("");
  const [playing, setPlaying] = useState(false);
  const pointer = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (step !== "opening" && step !== "mailing") return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timer = setTimeout(
      () => {
        if (step === "opening") {
          setStep("contents");
        } else {
          setSent(true);
          setStep("end");
        }
      },
      reduced
        ? 0
        : step === "opening"
          ? demo
            ? demoOpenMs
            : envelopeOpenMs
          : envelopeMailMs,
    );
    return () => clearTimeout(timer);
  }, [demo, step]);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setPlaying(false), 5000);
    return () => clearTimeout(timer);
  }, [playing]);

  function jump(next: Step) {
    setStep(next);
    setGallery(next === "contents" && demo && !invitation);
    setOffset({ x: 0, y: 0 });
    setDragging(false);
    setPlaying(false);
    setNotice("");
    pointer.current = null;
  }
  function restart() {
    jump("sealed");
    setIndex(0);
    setResponse("");
    setSent(false);
    setReplyVersion((v) => v + 1);
  }
  function open() {
    setIndex(0);
    setGallery(demo && !invitation);
    setStep("opening");
  }
  function begin(e: PointerEvent<HTMLElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    pointer.current = {
      x: e.clientX,
      y: e.clientY,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  }
  function next(delta: number) {
    setIndex((i) => Math.max(0, Math.min(paperNames.length - 1, i + delta)));
    setOffset({ x: 0, y: 0 });
    setPlaying(false);
  }
  function selectPaper(i: number) {
    setIndex(i);
    setOffset({ x: 0, y: 0 });
    setPlaying(false);
    setGallery(false);
    galleryToggle.current?.focus();
  }
  const active =
    step === "opening"
      ? "sealed"
      : step === "mailing" || (step !== "end" && replySteps.includes(step))
        ? "reply"
        : step;

  return (
    <div className="env-workbench" data-paper-opening={demo || undefined}>
      <nav className="env-timeline" aria-label="Envelope experience timeline">
        {!demo && <h1>Envelope playground</h1>}

        {!demo && (
          <button className="env-reset" onClick={restart}>
            Restart
          </button>
        )}
        <ol>
          {steps.map((s) => (
            <li key={s.step}>
              <button
                aria-current={active === s.step ? "step" : undefined}
                onClick={() => jump(s.step)}
              >
                <strong>{s.title}</strong>
              </button>
            </li>
          ))}
        </ol>
        {demo ? (
          <>
            <button className="env-reset" onClick={restart}>
              Restart
            </button>
          </>
        ) : (
          <p className="env-demo-note">Demo · no replies are sent</p>
        )}
      </nav>
      <div className="env-phone">
        <div className="env-status" aria-hidden="true">
          <span>9:41</span>
          <span>••• ▰</span>
        </div>
        <main id="main" className="env-screen" data-step={step}>
          <header hidden={demo}>
            {step !== "end" && (
              <button className="env-skip" onClick={() => jump("end")}>
                skip to end{" "}
                <Image
                  src={`${art}skip.svg`}
                  alt=""
                  width={36}
                  height={29}
                  unoptimized
                />
              </button>
            )}
          </header>
          {demo && (
            <div
              className="guest-opening-layer"
              hidden={!["sealed", "opening", "contents"].includes(step)}
            >
              <PaperOpeningExperience
                key={`opening-${replyVersion}`}
                step={
                  step === "sealed" || step === "opening" ? step : "contents"
                }
                invitation={invitation}
                onOpen={open}
                onReply={() => jump("reply")}
                onRewind={() => jump("sealed")}
              />
            </div>
          )}
          {!demo && (step === "sealed" || step === "opening") && (
            <section className="env-opening">
              <button
                className="env-open-hint"
                onClick={() => open()}
                disabled={step === "opening"}
              >
                {step === "opening" ? "" : "swipe to open..."}
              </button>
              <SwipeEnvelope opening={step === "opening"} onOpen={open}>
                <InviteArt />
              </SwipeEnvelope>
            </section>
          )}
          {!demo && step === "contents" && invitation?.version === 1 && (
            <section className="ps-opened-copy">
              <DemoInvitePaper design={invitation?.design} />
              {hasExtras(invitation.shared) && (
                <div className="ps-copy-extras">
                  <h2>For everyone</h2>
                  <DemoExtrasPreview
                    extras={invitation.shared}
                    audience="everyone"
                  />
                </div>
              )}
              {hasExtras(invitation.personal) && (
                <div className="ps-copy-extras">
                  <h2>P.S. to {invitation.guest}</h2>
                  <DemoExtrasPreview
                    extras={invitation.personal}
                    audience={invitation.guest}
                  />
                </div>
              )}
              <button className="env-primary" onClick={() => jump("reply")}>
                Reply
              </button>
            </section>
          )}
          {!demo && step === "contents" && invitation?.version === 2 && (
            <section className="ps-opened-copy ps-block-recipient">
              <EventBlockCard
                event={invitation.event}
                marks={invitation.design.card}
              />
              <div className="ps-copy-extras">
                <BlockStack blocks={invitation.shared} audience="everyone" />
                {invitation.personal.length > 0 && (
                  <h2>P.S. to {invitation.guest}</h2>
                )}
                <BlockStack
                  blocks={invitation.personal}
                  audience={invitation.guest}
                />
              </div>
              <button className="env-primary" onClick={() => jump("reply")}>
                Reply
              </button>
            </section>
          )}
          {!demo && step === "contents" && !invitation && (
            <section
              className={`env-contents ${demo ? "ps-simple-contents" : ""}`}
              data-gallery={demo && gallery}
            >
              {demo && (
                <div className="ps-paper-toolbar">
                  <p>{gallery ? "From Maya" : paperNames[index]}</p>
                  <button
                    type="button"
                    ref={galleryToggle}
                    aria-pressed={gallery}
                    onClick={() => {
                      setGallery(!gallery);
                      setPlaying(false);
                    }}
                  >
                    All keepsakes
                  </button>
                </div>
              )}
              <div className="env-stack">
                {[2, 1, 0].map((i) => (
                  <div
                    key={i}
                    className={`env-keepsake env-item-${i} ${index === i ? "env-active" : ""}`}
                    aria-hidden={!gallery && index !== i}
                    inert={!gallery && index !== i}
                    style={
                      {
                        zIndex: index === i ? 10 : 4 - i,
                        transform: demo
                          ? undefined
                          : index === i
                            ? `translate(${offset.x}px, ${offset.y}px) rotate(${offset.x / 18}deg)`
                            : `translate(${(i - index) * 7}px, ${Math.abs(i - index) * 9}px) rotate(${(i - index) * 5}deg)`,
                        "--paper-x": `${(i - index) * 350 + offset.x}px`,
                        "--paper-y": `${offset.y}px`,
                        "--paper-angle": `${(i % 2 ? 2 : -2) + offset.x / 22}deg`,
                        "--gallery-column": i % 2 ? 1 : -1,
                        "--gallery-row": i < 2 ? -1 : 1,
                      } as CSSProperties
                    }
                    onPointerDown={(e) => {
                      if (
                        !gallery &&
                        index === i &&
                        !(e.target as HTMLElement).closest("button")
                      )
                        begin(e);
                    }}
                    onPointerMove={(e) => {
                      if (!e.isPrimary || !pointer.current) return;
                      const distance = e.clientX - pointer.current.x;
                      const scale = demo
                        ? e.currentTarget.getBoundingClientRect().width /
                          e.currentTarget.offsetWidth
                        : 1;
                      const atEdge =
                        (index === 0 && distance > 0) ||
                        (index === paperNames.length - 1 && distance < 0);
                      setOffset({
                        x: (distance / scale) * (atEdge ? 0.3 : 1),
                        y: ((e.clientY - pointer.current.y) / scale) * 0.35,
                      });
                    }}
                    onPointerUp={(e) => {
                      if (!e.isPrimary || !pointer.current) return;
                      const distance = e.clientX - pointer.current.x;
                      if (distance < -55) next(1);
                      else if (distance > 55) next(-1);
                      else setOffset({ x: 0, y: 0 });
                      pointer.current = null;
                      setDragging(false);
                    }}
                    onPointerCancel={() => {
                      pointer.current = null;
                      setDragging(false);
                      setOffset({ x: 0, y: 0 });
                    }}
                    data-dragging={dragging && (demo || index === i)}
                  >
                    <div className="ps-paper-face" inert={gallery}>
                      {i === 0 && (demo ? <DemoInvitePaper /> : <InviteArt />)}
                      {i === 1 && (
                        <Image
                          className="env-photo"
                          src={`${art}photo.png`}
                          alt="A photo from Maya"
                          width={149}
                          height={236}
                          unoptimized
                          draggable={false}
                        />
                      )}
                      {i === 2 && (
                        <>
                          <h3>
                            {demo ? "P.S. can’t wait to see you." : ":))))"}
                          </h3>
                          <div
                            className="env-wave"
                            data-playing={playing}
                            aria-hidden="true"
                          >
                            {Array.from({ length: 22 }, (_, n) => (
                              <i
                                key={n}
                                style={{
                                  height: `${12 + ((n * 17) % 43)}px`,
                                  animationDelay: `${n * 0.06}s`,
                                }}
                              />
                            ))}
                          </div>
                          <button
                            className="env-primary"
                            onClick={() => setPlaying((p) => !p)}
                          >
                            {playing ? "Pause preview" : "Play preview"}
                          </button>

                          <small>Silent preview</small>
                        </>
                      )}
                    </div>
                    {gallery && (
                      <button
                        type="button"
                        className="ps-paper-thumbnail"
                        aria-label={`View ${paperNames[i].toLowerCase()}`}
                        onClick={() => selectPaper(i)}
                      >
                        {paperNames[i]}
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div className="env-browse" hidden={gallery}>
                <button
                  aria-label="Previous item"
                  disabled={index === 0}
                  onClick={() => next(-1)}
                >
                  Previous
                </button>
                <span>{index + 1} / 4</span>
                <button
                  aria-label="Next item"
                  disabled={index === paperNames.length - 1}
                  onClick={() => next(1)}
                >
                  Next
                </button>
              </div>
              {!demo && (
                <div className="env-dots">
                  {names.map((name, i) => (
                    <button
                      key={name}
                      aria-label={`View ${name.toLowerCase()}`}
                      aria-pressed={i === index}
                      onClick={() => {
                        setIndex(i);
                        setOffset({ x: 0, y: 0 });
                        setPlaying(false);
                      }}
                    />
                  ))}
                </div>
              )}
              {(demo || index === paperNames.length - 1) && (
                <button className="env-primary" onClick={() => jump("reply")}>
                  Reply
                </button>
              )}
            </section>
          )}
          {!demo && (step === "reply" || step === "mailing") && (
            <section className="env-reply">
              <div className="env-return" data-mailing={step === "mailing"}>
                <span>To Maya</span>
                <p>{response || "Your reply"}</p>
                <small>From {demo ? "Sam" : "Jo"}</small>
              </div>
              {step === "reply" ? (
                <>
                  <fieldset>
                    <legend>Your reply</legend>
                    {responses.map((r) => (
                      <button
                        key={r}
                        aria-pressed={response === r}
                        onClick={() => setResponse(r)}
                      >
                        {r}
                      </button>
                    ))}
                  </fieldset>
                  <button
                    className="env-primary"
                    disabled={!response}
                    onClick={() => jump("mailing")}
                  >
                    Send
                  </button>
                  <button className="env-text" onClick={() => jump("contents")}>
                    Back
                  </button>
                </>
              ) : (
                <p role="status">Sending…</p>
              )}
            </section>
          )}
          {!demo && step === "end" && (
            <section className="env-end">
              <p role="status">{sent ? "Reply delivered" : "You’re invited"}</p>
              <div className="env-summary-paper">
                <InviteArt />
                <div className="env-details">
                  <p>
                    Saturday, November 28, 2026
                    <br />
                    6–9 pm · Eastern
                  </p>
                  <p>Maya’s place · Brooklyn</p>
                  {sent && (
                    <p>
                      Your reply: <strong>{response}</strong>
                    </p>
                  )}
                </div>
              </div>
              <button className="env-primary" onClick={() => jump("reply")}>
                {sent ? "Change reply" : "RSVP"}
              </button>
              <div className="env-exports">
                <a
                  href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=Maya%27s+housewarming&dates=20261128T230000Z/20261129T020000Z&details=Sample+invitation+from+the+envelope+prototype&location=Brooklyn"
                  target="_blank"
                  rel="noreferrer"
                >
                  Add to Google Calendar
                </a>
                <button
                  onClick={() =>
                    saveFile(
                      "housewarming.ics",
                      "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Till then//Envelope prototype//EN\r\nBEGIN:VEVENT\r\nUID:sample-housewarming-20261128@tillthen.local\r\nDTSTAMP:20261123T120000Z\r\nDTSTART:20261128T230000Z\r\nDTEND:20261129T020000Z\r\nSUMMARY:Maya's housewarming (sample)\r\nLOCATION:Brooklyn\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n",
                      "text/calendar",
                    )
                  }
                >
                  Download calendar file
                </button>
                <button
                  onClick={() =>
                    setNotice(
                      "Apple Wallet is a placeholder here. A real pass requires a signed Wallet integration.",
                    )
                  }
                >
                  Apple Wallet · preview
                </button>
                <a href={`${art}invite.png`} download="maya-invitation.png">
                  Save invitation
                </a>
              </div>
              {notice && (
                <p className="env-notice" role="status">
                  {notice}
                </p>
              )}
              <button
                className="env-text"
                onClick={() => {
                  setIndex(0);
                  jump("sealed");
                }}
              >
                Open again
              </button>
            </section>
          )}
          {demo && (
            <RsvpFlow
              key={`reply-${replyVersion}`}
              step={step}
              onStep={jump}
              onResponse={setResponse}
              invitation={invitation}
              onInvitation={() => jump("contents")}
            />
          )}
        </main>
        <div className="env-home" aria-hidden="true" />
      </div>
    </div>
  );
}
