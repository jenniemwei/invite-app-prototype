"use client";
import { useRef, useState, type PointerEvent } from "react";
import { BlockPalette } from "./demo-block-controls";
import { eventColors } from "@/lib/demo-block-styles";
import { StationeryMarks } from "./stationery-art";
import {
  maxMarks,
  maxPoints,
  type Ink,
  type Mark,
  type Point,
  type Stationery,
} from "@/lib/stationery";
import "./drawing-studio.css";
const blockInks = {
  neutral: "neutral",
  peach: "blockPeach",
  yellow: "yellow",
  green: "lime",
  blue: "sky",
  violet: "violet",
} as const;
export function DrawingEditor({
  design,
  update,
}: {
  design: Stationery;
  update: (change: (current: Stationery) => Stationery) => void;
}) {
  const [ink, setInk] = useState<Ink>("black");
  const [tool, setTool] = useState<{ kind: "pencil" | "eraser" }>({
    kind: "pencil",
  });
  const [live, setLive] = useState<Mark | null>(null);
  const stroke = useRef<{
    id: number;
    mark: Extract<Mark, { kind: "stroke" }>;
  } | null>(null);
  const erasing = useRef(false);
  const marks = design.card;
  function erase(at: Point) {
    update((d) => ({
      ...d,
      card: d.card.filter((m) =>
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
      d.card.length < maxMarks ? { ...d, card: [...d.card, mark] } : d,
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
    update((d) => ({ ...d, card: d.card.slice(0, -1) }));
  }

  const blockInk =
    eventColors.find((color) => blockInks[color] === ink) ?? "peach";

  return (
    <div className="stationery-editor drawing-studio" data-block-mode>
      <div
        className="stationery-board"
        data-blank-paper
        data-surface="card"
        data-tool={tool.kind}
        aria-label="Invitation drawing area"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => end(e, true)}
        onPointerCancel={(e) => end(e, false)}
        onLostPointerCapture={(e) => end(e, false)}
      >
        <StationeryMarks marks={live ? [...marks, live] : marks} />
      </div>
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
      <div className="ps-block-size" role="group" aria-label="Drawing tools">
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
      {full && (
        <p role="status">This surface is full. Undo a mark to add another.</p>
      )}
    </div>
  );
}
