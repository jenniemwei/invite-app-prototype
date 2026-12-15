"use client";

import { useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import { BlockPalette } from "./demo-block-controls";
import { eventColors } from "@/lib/demo-block-styles";
import { HandDrawnTools } from "./guest-reply";
import "./drawing-studio.css";
import { Pencil, Undo2 } from "lucide-react";
import { EnvelopeArtwork, EnvelopeOpening } from "./figma-envelope";
import { StationeryMarks } from "./stationery-art";
import {
  drawingPalette,
  figmaEnvelopes,
  inks,
  maxMarks,
  maxPoints,
  templates,
  type Ink,
  type Mark,
  type Point,
  type Stationery,
  type Surface,
} from "@/lib/stationery";

type Update = (update: (current: Stationery) => Stationery) => void;
const inkIds = Object.keys(inks) as Ink[];

function Sample({
  design,
  surface,
  title,
  date,
  location,
}: {
  design: Stationery;
  surface: Surface;
  title: string;
  date: string;
  location: string;
}) {
  if (surface === "cover" && design.envelope in figmaEnvelopes) {
    return <EnvelopeArtwork variant={design.envelope} title={title} />;
  }
  return surface === "card" ? (
    <div
      className="stationery-paper stationery-card-sample"
      data-template={design.template}
    >
      <strong>{title || "Your event"}</strong>
      {date && <small>{date}</small>}
      {location && <small>{location}</small>}
    </div>
  ) : (
    <div
      className="stationery-paper stationery-envelope-sample"
      data-envelope={design.envelope}
    >
      <span className="stationery-envelope-flap" />
      <span className="stationery-envelope-address">For your guest</span>
    </div>
  );
}

export function StationeryPreview({
  design,
  title,
  date,
  location,
}: {
  design: Stationery;
  title: string;
  date: string;
  location: string;
}) {
  const [surface, setSurface] = useState<Surface>("card");
  return (
    <div className="stationery-choices">
      <div
        className="stationery-segment"
        role="group"
        aria-label="Preview surface"
      >
        <button
          type="button"
          aria-pressed={surface === "card"}
          onClick={() => setSurface("card")}
        >
          Invitation
        </button>
        <button
          type="button"
          aria-pressed={surface === "cover"}
          onClick={() => setSurface("cover")}
        >
          Envelope
        </button>
      </div>
      <div
        className="stationery-custom-preview"
        aria-label={
          surface === "card" ? "Invitation preview" : "Envelope preview"
        }
      >
        {surface === "cover" && design.envelope in figmaEnvelopes ? (
          <EnvelopeOpening
            key={design.envelope}
            design={design}
            title={title}
          />
        ) : (
          <>
            <Sample
              design={design}
              surface={surface}
              title={title}
              date={date}
              location={location}
            />
            <StationeryMarks marks={design[surface]} />
          </>
        )}
      </div>
    </div>
  );
}

export function StationeryChoices({
  step,
  design,
  update,
  title,
  date,
  location,
}: {
  step?: "Template" | "Envelope";
  design: Stationery;
  update: Update;
  title: string;
  date: string;
  location: string;
}) {
  const [selectedTray, setTray] = useState<
    "Template" | "Envelope"
  >("Template");
  const tray = step ?? selectedTray;
  const surface = tray === "Envelope" ? "cover" : "card";

  return (
    <div
      className={`stationery-choices ${tray === "Envelope" ? "stationery-envelope-picker" : ""}`}
    >
      <div className="stationery-custom-preview">
        {surface === "cover" && design.envelope in figmaEnvelopes ? (
          <EnvelopeOpening
            showCard={false}
            key={design.envelope}
            design={design}
            title={title}
          />
        ) : (
          <>
            <Sample
              design={design}
              surface={surface}
              title={title}
              date={date}
              location={location}
            />
            <StationeryMarks marks={design[surface]} />
          </>
        )}
      </div>
      {!step && (
        <div className="stationery-segment" role="group" aria-label="Customize">
          {(["Template", "Envelope"] as const).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={tray === name}
              onClick={() => setTray(name)}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      {tray === "Template" && (
        <fieldset>
          <legend className="sr-only">Invite template</legend>
          <div className="stationery-option-row">
            {(Object.keys(templates) as (keyof typeof templates)[]).map(
              (id) => (
                <button
                  key={id}
                  type="button"
                  className="stationery-option"
                  aria-pressed={design.template === id}
                  onClick={() => update((d) => ({ ...d, template: id }))}
                >
                  <span
                    className="stationery-template-chip"
                    data-template={id}
                    aria-hidden="true"
                  >
                    Aa
                  </span>
                  {templates[id]}
                </button>
              ),
            )}
          </div>
        </fieldset>
      )}
      {tray === "Envelope" && (
        <fieldset>
          <legend className="sr-only">Envelope styles</legend>
          <div className="stationery-option-row">
            {(
              Object.keys(figmaEnvelopes) as (keyof typeof figmaEnvelopes)[]
            ).map((id) => (
              <button
                key={id}
                type="button"
                className="stationery-option"
                aria-pressed={design.envelope === id}
                onClick={() => update((d) => ({ ...d, envelope: id }))}
              >
                <span className="figma-envelope-mini" aria-hidden="true">
                  <EnvelopeArtwork variant={id} showCard={false} />
                </span>
                {figmaEnvelopes[id]}
              </button>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}

type Tool = { kind: "pen" | "pencil" | "eraser" };

const blockInks = {
  neutral: "neutral",
  peach: "blockPeach",
  yellow: "yellow",
  green: "lime",
  blue: "sky",
  violet: "violet",
} as const;

export function DrawingEditor({
  illustrated = false,
  blankPaper = false,
  cardOnly = false,
  blockMode = false,
  design,
  update,
  title,
  date,
  location,
}: {
  illustrated?: boolean;
  blankPaper?: boolean;
  cardOnly?: boolean;
  blockMode?: boolean;
  design: Stationery;
  update: Update;
  title: string;
  date: string;
  location: string;
}) {
  const [surface, setSurface] = useState<Surface>("card");
  const [ink, setInk] = useState<Ink>(
    blockMode ? "black" : illustrated ? "coral" : "plum",
  );
  const [tool, setTool] = useState<Tool>({
    kind: illustrated ? "pencil" : "pen",
  });
  const [live, setLive] = useState<Mark | null>(null);
  const stroke = useRef<{
    id: number;
    mark: Extract<Mark, { kind: "stroke" }>;
  } | null>(null);
  const erasing = useRef(false);
  const marks = design[surface];
  function erase(at: Point) {
    update((d) => ({
      ...d,
      [surface]: d[surface].filter((m) =>
        (m.kind === "sticker" ? [m.point] : m.points).every(
          (p) => Math.hypot(p[0] - at[0], p[1] - at[1]) > 45,
        ),
      ),
    }));
  }
  const full = marks.length >= maxMarks;

  function point(e: PointerEvent<HTMLElement>): Point {
    const box = e.currentTarget.getBoundingClientRect();
    const norm = (value: number) =>
      Math.round(Math.max(0, Math.min(1000, value * 1000)));
    return [
      norm((e.clientX - box.left) / box.width),
      norm((e.clientY - box.top) / box.height),
    ];
  }

  function add(mark: Mark) {
    update((d) =>
      d[surface].length < maxMarks
        ? { ...d, [surface]: [...d[surface], mark] }
        : d,
    );
  }

  function down(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    if (tool.kind === "eraser") {
      erasing.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      erase(point(e));
      return;
    }
    if (full) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const mark = {
      kind: "stroke",
      ink,
      weight: tool.kind,
      points: [point(e)],
    } as const;
    stroke.current = {
      id: e.pointerId,
      mark: { ...mark, points: [...mark.points] },
    };
    setLive(stroke.current.mark);
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    if (erasing.current) {
      erase(point(e));
      return;
    }
    const active = stroke.current;
    if (
      !active ||
      active.id !== e.pointerId ||
      active.mark.points.length >= maxPoints
    )
      return;
    const next = point(e);
    const last = active.mark.points.at(-1)!;
    if (Math.hypot(next[0] - last[0], next[1] - last[1]) < 4) return;
    active.mark = { ...active.mark, points: [...active.mark.points, next] };
    setLive(active.mark);
  }

  function end(e: PointerEvent<HTMLDivElement>, save: boolean) {
    erasing.current = false;
    const active = stroke.current;
    if (!active || active.id !== e.pointerId) return;
    stroke.current = null;
    setLive(null);
    if (save) add(active.mark);
  }

  function undo() {
    update((d) => ({ ...d, [surface]: d[surface].slice(0, -1) }));
  }

  const blockInk =
    eventColors.find((color) => blockInks[color] === ink) ?? "peach";

  return (
    <div
      className={`stationery-editor ${illustrated ? "drawing-studio" : ""}`}
      data-block-mode={blockMode || undefined}
    >
      {!blankPaper &&
        !cardOnly &&
        (illustrated ? (
          <div
            className="drawing-surface-picker"
            role="group"
            aria-label="Drawing surface"
          >
            <button
              type="button"
              aria-label="Previous surface"
              onClick={() => setSurface(surface === "card" ? "cover" : "card")}
            >
              <Image
                src="/reply-art/e56f6.svg"
                width={13.7717}
                height={22.4346}
                alt=""
                unoptimized
              />
            </button>
            {(["card", "cover"] as Surface[]).map((item) => (
              <button
                type="button"
                key={item}
                className="drawing-surface-thumb"
                aria-label={item === "card" ? "Invitation" : "Envelope"}
                aria-pressed={surface === item}
                onClick={() => setSurface(item)}
              >
                <span className="drawing-thumb-art">
                  <Sample
                    design={design}
                    surface={item}
                    title={title}
                    date={date}
                    location={location}
                  />
                  <StationeryMarks marks={design[item]} />
                </span>
              </button>
            ))}
            <button
              type="button"
              aria-label="Next surface"
              onClick={() => setSurface(surface === "card" ? "cover" : "card")}
            >
              <Image
                src="/reply-art/d8ebe.svg"
                width={13.7717}
                height={22.4346}
                alt=""
                unoptimized
                style={{ transform: "scaleX(-1)" }}
              />
            </button>
          </div>
        ) : (
          <div
            className="stationery-segment"
            role="group"
            aria-label="Drawing surface"
          >
            <button
              type="button"
              aria-pressed={surface === "card"}
              onClick={() => setSurface("card")}
            >
              Invitation
            </button>
            <button
              type="button"
              aria-pressed={surface === "cover"}
              onClick={() => setSurface("cover")}
            >
              Envelope
            </button>
          </div>
        ))}
      <div
        className="stationery-board"
        data-blank-paper={blankPaper || undefined}
        data-surface={surface}
        data-tool={tool.kind}
        aria-label={
          surface === "card"
            ? "Invitation drawing area"
            : "Envelope drawing area"
        }
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => end(e, true)}
        onPointerCancel={(e) => end(e, false)}
        onLostPointerCapture={(e) => end(e, false)}
      >
        {!blankPaper && (
          <Sample
            design={design}
            surface={surface}
            title={title}
            date={date}
            location={location}
          />
        )}
        <StationeryMarks marks={live ? [...marks, live] : marks} />
      </div>
      {blockMode ? (
        <>
          <BlockPalette
            colors={eventColors}
            label="Ink colors"
            value={blockInk}
            onChange={(color) => {
              if (color === "pink" || color === "sage") return;
              setInk(blockInks[color]);
              setTool({ kind: "pencil" });
            }}
          />
          <div
            className="ps-block-size"
            role="group"
            aria-label="Drawing tools"
          >
            <button
              type="button"
              aria-label="Undo last mark"
              disabled={!marks.length}
              onClick={undo}
            >
              Undo
            </button>
            <button
              type="button"
              aria-pressed={tool.kind === "eraser"}
              onClick={() =>
                setTool({ kind: tool.kind === "eraser" ? "pencil" : "eraser" })
              }
            >
              Erase
            </button>
          </div>
        </>
      ) : illustrated ? (
        <div className="drawing-studio-tools">
          <HandDrawnTools
            tool={tool.kind}
            setTool={(kind) =>
              setTool({ kind: kind as "pencil" | "pen" | "eraser" })
            }
          />
          <div className="drawing-palette" role="group" aria-label="Ink colors">
            {(
              Object.keys(drawingPalette) as (keyof typeof drawingPalette)[]
            ).map((id) => (
              <button
                key={id}
                type="button"
                aria-label={`${id} ink`}
                aria-pressed={ink === id}
                onClick={() => {
                  setInk(id);
                  if (tool.kind === "eraser")
                    setTool({ kind: "pencil" });
                }}
              >
                <span style={{ background: drawingPalette[id] }} />
                {ink === id && (
                  <Image
                    src="/reply-art/efdd4.svg"
                    alt=""
                    width={30}
                    height={30}
                    unoptimized
                  />
                )}
              </button>
            ))}
          </div>
          <button
            className="drawing-undo"
            type="button"
            aria-label="Undo last mark"
            disabled={!marks.length}
            onClick={() =>
              update((d) => ({ ...d, [surface]: d[surface].slice(0, -1) }))
            }
          >
            Undo
          </button>
        </div>
      ) : (
        <div
          className="stationery-tool-strip"
          role="group"
          aria-label="Drawing tools"
        >
          <button
            type="button"
            aria-label="Pen"
            aria-pressed={tool.kind === "pen"}
            onClick={() => setTool({ kind: "pen" })}
          >
            <Pencil size={17} />
          </button>
          {inkIds.map((id) => (
            <button
              key={id}
              type="button"
              aria-label={`${id} ink`}
              aria-pressed={tool.kind === "pen" && ink === id}
              onClick={() => {
                setInk(id);
                setTool({ kind: "pen" });
              }}
            >
              <span
                className="stationery-ink"
                style={{ background: inks[id] }}
              />
            </button>
          ))}
          <button
            type="button"
            aria-label="Undo last mark"
            disabled={!marks.length}
            onClick={() =>
              update((d) => ({ ...d, [surface]: d[surface].slice(0, -1) }))
            }
          >
            <Undo2 size={17} />
          </button>
        </div>
      )}
      {full && (
        <p role="status">This surface is full. Undo a mark to add another.</p>
      )}
    </div>
  );
}
