"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type CSSProperties,
} from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Image from "next/image";
import { EventBlockCard } from "./demo-block-cards";
import { DemoInvitePaper } from "./demo-invite-paper";
import { demoEvent, type DemoInvitation } from "@/lib/demo-invitation";
import { OpeningStoryProgress } from "./opening-story-progress";
import { DemoEnvelope } from "./demo-art";
import "./guest-reply.css";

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
type Point = [number, number];
type Stroke = { points: Point[]; width: number };
type Sheet = { strokes: Stroke[]; stamp: boolean };
const answers = ["Going", "Maybe", "Can’t make it"];
const dimensions: Record<string, [number, number]> = {
  e2ec9: [53.37, 159.888],
  "709a6": [17.7701, 17.3402],
  d6d86: [80.27, 98.1091],
  f1ac9: [78.91, 3.87],
  "04097": [37.7547, 114.808],
  "39c3f": [13.2659, 99.7501],
  af3f7: [43, 41.7098],
  b7fff: [108, 79.5167],
  a1711: [302.352, 194.428],
  "16f50": [304.124, 164.808],
  fcca4: [195.781, 137.171],
  e9318: [195.781, 137.169],
  e2774: [305.619, 113.23],
};
function Art({ name, style }: { name: string; style?: CSSProperties }) {
  const [width, height] = dimensions[name];
  // Native export dimensions are preserved; whole artwork groups scale together.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="reply-art"
      src={`/reply-art/${name}.svg`}
      alt=""
      width={width}
      height={height}
      style={style}
      draggable={false}
    />
  );
}
function House({ heart = false }: { heart?: boolean }) {
  return (
    <span
      className={`reply-scan ${heart ? "reply-heart" : ""}`}
      aria-hidden="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/reply-art/34542.png" alt="" draggable={false} />
    </span>
  );
}
function Marks({ sheet, live }: { sheet: Sheet; live?: Stroke | null }) {
  return (
    <>
      <svg className="reply-marks" viewBox="0 0 275 320" aria-hidden="true">
        {[...sheet.strokes, ...(live ? [live] : [])].map((s, i) => (
          <path
            key={i}
            d={`M ${s.points.map((p) => p.join(" ")).join(" L ")}`}
            fill="none"
            stroke="#242424"
            strokeWidth={s.width}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
      {sheet.stamp && <House />}
    </>
  );
}
export function HandDrawnTools({
  tool,
  setTool,
  penOnly = false,
}: {
  tool: string;
  penOnly?: boolean;
  setTool: (s: string) => void;
}) {
  return (
    <div
      className={`reply-tools${penOnly ? " reply-tools-single" : ""}`}
      role="group"
      aria-label="Drawing tools"
    >
      {!penOnly && (
        <>
          <button
            aria-label="Pencil"
            aria-pressed={tool === "pencil"}
            onClick={() => setTool("pencil")}
          >
            <Art name="e2ec9" style={{ left: 16.5, top: 0.5 }} />
            <Art name="709a6" style={{ left: 32.5, top: 0.5 }} />
          </button>
          <button
            aria-label="Eraser"
            aria-pressed={tool === "eraser"}
            onClick={() => setTool("eraser")}
          >
            <Art name="d6d86" style={{ left: 14.5, top: 64.5 }} />
            <Art name="f1ac9" style={{ left: 15.5, top: 102 }} />
          </button>
        </>
      )}
      <button
        aria-label="Pen"
        aria-pressed={tool === "pen"}
        onClick={() => setTool("pen")}
      >
        <Art name="04097" style={{ left: 38.5, top: 48.5 }} />
        <Art name="39c3f" style={{ left: 73.5, top: 65 }} />
      </button>
    </div>
  );
}
function EnvelopeBack() {
  return (
    <div className="reply-envelope-back">
      <Art name="a1711" style={{ left: 0, top: 162.8 }} />
      <Art
        name="16f50"
        style={{ left: 0, top: 0, transform: "rotate(180deg)" }}
      />
    </div>
  );
}
function EnvelopePocket() {
  return (
    <div className="reply-envelope-pocket">
      <Art
        name="fcca4"
        style={{ left: -29, top: 192, transform: "rotate(-90deg)" }}
      />
      <Art
        name="e9318"
        style={{ left: 138, top: 192, transform: "rotate(90deg) scaleX(-1)" }}
      />
      <Art
        name="e2774"
        style={{ left: -0.7, top: 244.4, transform: "rotate(180deg)" }}
      />
    </div>
  );
}

export function GuestReply({
  step,
  onStep,
  onResponse,
  minimalInvitation,
  onInvitation,
}: {
  minimalInvitation?: DemoInvitation | null;
  onInvitation?: () => void;
  step: string;
  onStep: (s: ReplyStep) => void;
  onResponse: (s: string) => void;
}) {
  const minimal = minimalInvitation !== undefined;
  const viewport = useRef<HTMLDivElement>(null);
  const [canvasHeight, setCanvasHeight] = useState(831);
  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0)
        setCanvasHeight(
          (entry.contentRect.height * 402) / entry.contentRect.width,
        );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const [answer, setAnswer] = useState("");
  const [sheets, setSheets] = useState<Sheet[]>([
    { strokes: [], stamp: true },
    { strokes: [], stamp: false },
    { strokes: [], stamp: false },
  ]);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [includeDrawing, setIncludeDrawing] = useState(false);
  const [tool, setTool] = useState("pencil");
  const [live, setLive] = useState<Stroke | null>(null);
  const [relationship, setRelationship] = useState("");
  const drawing = useRef<Stroke | null>(null);
  const sheet = sheets[sheetIndex];
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (replySteps.includes(step))
      heading.current?.focus({ preventScroll: true });
  }, [step]);
  useEffect(() => {
    if (step !== "sending") return;
    const timer = setTimeout(
      () => onStep("sent"),
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1400,
    );
    return () => clearTimeout(timer);
  }, [step, onStep]);
  function select(value: string) {
    setAnswer(value);
    onResponse(value);
  }
  function point(e: PointerEvent<HTMLDivElement>): Point {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      Math.max(0, Math.min(275, ((e.clientX - r.left) / r.width) * 275)),
      Math.max(0, Math.min(320, ((e.clientY - r.top) / r.height) * 320)),
    ];
  }
  function updateSheet(fn: (s: Sheet) => Sheet) {
    setSheets((all) => all.map((s, i) => (i === sheetIndex ? fn(s) : s)));
  }
  function erase(p: Point) {
    updateSheet((s) => ({
      stamp:
        s.stamp && !(Math.abs(p[0] - 137) < 45 && Math.abs(p[1] - 160) < 55),
      strokes: s.strokes.filter(
        (stroke) =>
          !stroke.points.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 18),
      ),
    }));
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = point(e);
    drawing.current = {
      points: [p],
      width: step === "reply" || tool === "pen" ? 3 : 1.8,
    };
    setLive(drawing.current);
    if (step === "draw" && tool === "eraser") erase(p);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    if (!drawing.current) return;
    const p = point(e);
    if (step === "draw" && tool === "eraser") {
      erase(p);
      return;
    }
    if (drawing.current.points.length < 500) {
      drawing.current = {
        ...drawing.current,
        points: [...drawing.current.points, p],
      };
      setLive(drawing.current);
    }
  }
  function finish() {
    const stroke = drawing.current;
    drawing.current = null;
    setLive(null);
    if (!stroke) return;
    if (step === "reply" && stroke.points.length <= 6) {
      const [x, y] = stroke.points[0];
      const hit = [
        [70, 121],
        [200, 121],
        [138, 233],
      ].findIndex(([cx, cy]) => Math.abs(cx - x) < 60 && Math.abs(cy - y) < 34);
      if (hit >= 0) select(answers[hit]);
    } else if (step === "reply" && stroke.points.length > 6) {
      const xs = stroke.points.map((p) => p[0]),
        ys = stroke.points.map((p) => p[1]);
      const minX = Math.min(...xs),
        maxX = Math.max(...xs),
        minY = Math.min(...ys),
        maxY = Math.max(...ys);
      const positions = [
        [70, 121],
        [200, 121],
        [138, 233],
      ];
      const hit = positions.findIndex(
        ([x, y]) => x >= minX && x <= maxX && y >= minY && y <= maxY,
      );
      if (hit >= 0) select(answers[hit]);
    } else if (step === "draw" && tool !== "eraser")
      updateSheet((s) => ({
        ...s,
        strokes: [...s.strokes, stroke].slice(-80),
      }));
  }
  function keep() {
    try {
      localStorage.setItem(
        "ps-demo-keepsake",
        JSON.stringify({
          answer,
          drawing: includeDrawing ? sheet : null,
          relationship,
        }),
      );
    } catch {
      /* Keeping works for this visit when browser storage is unavailable. */
    }
    onStep("end");
  }
  const title =
    step === "reply"
      ? minimal
        ? "RSVP"
        : "Circle your answer"
      : step === "ps"
        ? "A little something for Maya?"
        : step === "draw"
          ? "for Maya"
          : step === "tuck" || step === "sending"
            ? "To Maya"
            : step === "sent"
              ? "Reply sent"
              : step === "guestlist"
                ? "How do you know Maya?"
                : "Saved to your keepsakes";
  return (
    <div
      ref={viewport}
      hidden={!replySteps.includes(step)}
      className={`guest-reply${minimal && step === "reply" ? " paper-rsvp ps-block-recipient" : ""}`}
      data-reply-step={step}
      data-sample={!minimalInvitation || undefined}
    >
      <div
        className="reply-canvas"
        style={
          minimal
            ? {
                height:
                  step === "reply" ? canvasHeight : Math.max(803, canvasHeight),
              }
            : undefined
        }
      >
        {minimal && step === "reply" && <OpeningStoryProgress stage={4} />}
        <h2
          className="reply-heading"
          ref={heading}
          tabIndex={-1}
          role={step === "sent" || step === "end" ? "status" : undefined}
        >
          {title}
        </h2>
        {step === "reply" && minimal && (
          <>
            <button
              className="paper-rsvp-back"
              aria-label="Back to invitation"
              onClick={onInvitation}
            >
              <ArrowLeft size={22} />
            </button>
            <div
              className="paper-rsvp-options"
              role="group"
              aria-label="Your reply"
            >
              {[
                { label: "Yes", value: "Going" },
                { label: "No", value: "Can’t make it" },
              ].map(({ label, value }) => (
                <button
                  key={value}
                  aria-pressed={answer === value}
                  className="paper-rsvp-choice"
                  onClick={() => select(value)}
                >
                  {label}
                  {answer === value && (
                    <span className="reply-circle" aria-hidden="true">
                      <Art name="b7fff" />
                    </span>
                  )}
                </button>
              ))}
              <button className="paper-rsvp-later" onClick={onInvitation}>
                Decide later
              </button>
            </div>
            {answer && (
              <button
                type="button"
                className="paper-rsvp-continue"
                aria-label="Continue"
                onClick={() => onStep("ps")}
              >
                <ArrowRight size={24} />
              </button>
            )}
            <div className="paper-rsvp-still-life" aria-hidden="true">
              <Image
                className="paper-rsvp-punched"
                src="/opening-flow/rsvp-punched.svg"
                width={283.527}
                height={188.311}
                alt=""
                unoptimized
              />
              <Image
                className="paper-rsvp-envelope"
                src="/opening-flow/empty-envelope.svg"
                width={264.056}
                height={322.908}
                alt=""
                unoptimized
              />
              <div className="paper-rsvp-invite">
                {minimalInvitation?.version === 1 ? (
                  <DemoInvitePaper design={minimalInvitation.design} />
                ) : (
                  <EventBlockCard
                    event={
                      minimalInvitation?.version === 2
                        ? minimalInvitation.event
                        : { ...demoEvent, color: "neutral", size: "compact" }
                    }
                  />
                )}
              </div>
            </div>
          </>
        )}
        {step === "reply" && !minimal && (
          <>
            <div
              className="reply-paper reply-answer-paper"
              aria-label="Circle an answer on the paper"
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={finish}
              onPointerCancel={() => {
                drawing.current = null;
                setLive(null);
              }}
            >
              <div role="group" aria-label="Your reply">
                {answers.map((a, i) => (
                  <button
                    className={`reply-answer reply-answer-${i}`}
                    key={a}
                    aria-pressed={answer === a}
                    onClick={() => select(a)}
                  >
                    {a}
                    {answer === a && (
                      <span className="reply-circle">
                        <Art name="b7fff" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
              {live && (
                <Marks sheet={{ strokes: [], stamp: false }} live={live} />
              )}
            </div>
            {answer ? (
              <button className="reply-action" onClick={() => onStep("ps")}>
                Continue
              </button>
            ) : (
              <HandDrawnTools penOnly tool="pen" setTool={setTool} />
            )}
          </>
        )}
        {step === "ps" && (
          <>
            <button
              className="reply-paper reply-add-paper"
              aria-label="Add a drawing"
              onClick={() => {
                setIncludeDrawing(true);
                onStep("draw");
              }}
            >
              <Art name="af3f7" />
            </button>
            <button
              className="reply-action reply-action-upper"
              onClick={() => {
                setIncludeDrawing(true);
                onStep("draw");
              }}
            >
              Add a drawing
            </button>
            <button
              className="reply-action"
              onClick={() => {
                setIncludeDrawing(false);
                onStep("tuck");
              }}
            >
              Skip
            </button>
          </>
        )}
        {step === "draw" && (
          <>
            <div
              className="reply-sheets"
              role="group"
              aria-label="Drawing sheets"
            >
              {sheets.map((s, i) => (
                <button
                  key={i}
                  aria-label={`Drawing sheet ${i + 1}`}
                  aria-pressed={sheetIndex === i}
                  onClick={() => setSheetIndex(i)}
                >
                  <div>
                    <Marks sheet={s} />
                  </div>
                </button>
              ))}
            </div>
            <div
              className="reply-paper reply-drawing-paper"
              aria-label="Draw a reply for Maya"
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={finish}
              onPointerCancel={() => {
                drawing.current = null;
                setLive(null);
              }}
            >
              <Marks sheet={sheet} live={tool === "eraser" ? null : live} />
            </div>
            <div className="reply-edit-actions">
              <button
                onClick={() =>
                  updateSheet((s) => ({
                    ...s,
                    strokes: s.strokes.slice(0, -1),
                  }))
                }
                disabled={!sheet.strokes.length}
              >
                Undo
              </button>
              <button
                onClick={() =>
                  updateSheet(() => ({ strokes: [], stamp: false }))
                }
              >
                Clear
              </button>
              <button
                onClick={() => updateSheet((s) => ({ ...s, stamp: true }))}
              >
                Add house
              </button>
              <button onClick={() => onStep("tuck")}>Done</button>
            </div>
            <HandDrawnTools tool={tool} setTool={setTool} />
          </>
        )}
        {(step === "tuck" || step === "sending") && (
          <>
            <div className="reply-mail-scene" data-sending={step === "sending"}>
              <EnvelopeBack />
              <div className="reply-paper reply-mail-paper">
                <span
                  className="reply-mail-answer"
                  data-long={answer === answers[2]}
                >
                  {answer || "Your reply"}
                  <span className="reply-circle">
                    <Art name="b7fff" />
                  </span>
                </span>
                {includeDrawing && (
                  <div className="reply-mail-drawing">
                    <Marks sheet={sheet} />
                  </div>
                )}
              </div>
              <EnvelopePocket />
            </div>
            {step === "tuck" ? (
              <button
                className="reply-action"
                onClick={() => onStep("sending")}
              >
                Send reply
              </button>
            ) : (
              <p className="reply-action" role="status">
                Sending…
              </p>
            )}
          </>
        )}
        {step === "sent" && (
          <>
            <div className="reply-sent-envelope">
              <DemoEnvelope address="To Maya" />
            </div>
            <button
              className="reply-action reply-action-upper"
              onClick={() => onStep("guestlist")}
            >
              Add yourself to the guest list
            </button>
            <button className="reply-action" onClick={keep}>
              Keep invitation
            </button>
          </>
        )}
        {step === "guestlist" && (
          <>
            <div className="reply-relations">
              {["School", "Work", "Neighborhood", "Other"].map((r) => (
                <button
                  key={r}
                  aria-pressed={relationship === r}
                  onClick={() => setRelationship(r)}
                >
                  {r}
                </button>
              ))}
            </div>
            {relationship && (
              <p className="reply-joined" role="status">
                Added to the guest list · {relationship}
              </p>
            )}
            <button
              className="reply-action"
              onClick={relationship ? keep : () => onStep("sent")}
            >
              {relationship ? "Keep invitation" : "Skip"}
            </button>
          </>
        )}
        {step === "end" && (
          <>
            <div className="reply-paper reply-keepsake-back" />
            <div className="reply-paper reply-keepsake">
              <p>
                Maya’s
                <br />
                housewarming
              </p>
              <p>Saturday · 7 pm</p>
              <p>Maya’s place</p>
            </div>
            <div className="reply-paper reply-heart-paper">
              <House heart />
            </div>
          </>
        )}
        {step !== "reply" && step !== "sending" && step !== "end" && (
          <button
            className="reply-back"
            onClick={() =>
              onStep(
                step === "ps"
                  ? "reply"
                  : step === "draw"
                    ? "ps"
                    : step === "guestlist"
                      ? "sent"
                      : step === "sent"
                        ? "reply"
                        : includeDrawing
                          ? "draw"
                          : "ps",
              )
            }
          >
            Back
          </button>
        )}
      </div>
    </div>
  );
}
