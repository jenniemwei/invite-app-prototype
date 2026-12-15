"use client";

import { useId, useRef, useState, type PointerEvent } from "react";
import {
  Layers,
  PenLine,
  Sparkles,
  Sun,
  Undo2,
  Redo2,
  Trash2,
  Download,
  Flower2,
  Check,
  RotateCcw,
} from "lucide-react";
import "./effects-lab.css";

type Tool = "finish" | "paper" | "draw" | "light";
type Finish = "emboss" | "deboss" | "ink" | "foil";
type Paper = "cotton" | "linen" | "handmade" | "smooth";
type Stroke = { d: string; width: number };
type Point = { x: number; y: number };
const samples: Stroke[] = [
  { d: "M242 319 C231 282 253 242 240 202", width: 3.6 },
  {
    d: "M239 287 C203 286 185 265 186 251 C208 249 230 263 239 287 M244 264 C269 267 290 247 292 233 C272 229 253 244 244 264",
    width: 3.6,
  },
  {
    d: "M237 183 C206 181 191 162 201 148 C211 134 231 143 239 167 C230 142 231 119 247 117 C265 116 270 142 253 167 C271 145 293 141 300 156 C308 174 281 187 259 180 C281 185 296 204 284 216 C270 230 250 209 247 191 C245 215 230 234 216 225 C200 215 215 192 237 183 Z",
    width: 3.6,
  },
  {
    d: "M251 178 C255 185 245 193 240 187 C232 179 244 171 251 178 Z",
    width: 3.4,
  },
  { d: "M204 331 Q242 320 281 329", width: 2.2 },
];
const papers: { id: Paper; name: string; note: string }[] = [
  { id: "cotton", name: "Cotton", note: "Soft, fine grain" },
  { id: "linen", name: "Linen", note: "Woven crosshatch" },
  { id: "handmade", name: "Handmade", note: "Organic, uneven fibers" },
  { id: "smooth", name: "Smooth", note: "Clean cardstock" },
];
const finishes: { id: Finish; name: string; note: string }[] = [
  { id: "emboss", name: "Raised", note: "Lift the drawing off the paper" },
  { id: "deboss", name: "Pressed", note: "Sink the drawing into the surface" },
  { id: "ink", name: "Ink", note: "A soft, printed impression" },
  { id: "foil", name: "Gold foil", note: "A reflective metallic finish" },
];
const colors = [
  { name: "Ivory", value: "#f4efe3" },
  { name: "Blush", value: "#efddd7" },
  { name: "Sage", value: "#dce3d5" },
  { name: "Blue", value: "#dde5eb" },
];
const tools = [
  { id: "finish" as const, name: "Finishes", icon: Sparkles },
  { id: "paper" as const, name: "Paper", icon: Layers },
  { id: "draw" as const, name: "Draw", icon: PenLine },
  { id: "light" as const, name: "Lighting", icon: Sun },
];

function pathFrom(points: Point[]) {
  if (points.length < 2) return `M${points[0].x} ${points[0].y} l0.01 0`;
  let d = `M${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i],
      n = points[i + 1];
    d += ` Q${p.x.toFixed(1)} ${p.y.toFixed(1)} ${((p.x + n.x) / 2).toFixed(1)} ${((p.y + n.y) / 2).toFixed(1)}`;
  }
  const last = points[points.length - 1];
  return `${d} L${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
}

function Slider({
  label,
  value,
  min = 0,
  max = 100,
  unit = "%",
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  unit?: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="fx-slider">
      <span>
        {label}
        <output>
          {value}
          {unit}
        </output>
      </span>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function EffectsLab() {
  const [tool, setTool] = useState<Tool>("finish");
  const [finish, setFinish] = useState<Finish>("emboss");
  const [paper, setPaper] = useState<Paper>("cotton");
  const [color, setColor] = useState(colors[0].value);
  const [grain, setGrain] = useState(45);
  const [depth, setDepth] = useState(55);
  const [angle, setAngle] = useState(135);
  const [strength, setStrength] = useState(65);
  const [width, setWidth] = useState(4);
  const [showText, setShowText] = useState(true);
  const [compare, setCompare] = useState(false);
  const [history, setHistory] = useState<Stroke[][]>([samples]);
  const [cursor, setCursor] = useState(0);
  const [draft, setDraft] = useState<Stroke | null>(null);
  const points = useRef<Point[]>([]);
  const drawingPointer = useRef<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState("");
  const id = useId().replace(/:/g, "");
  const strokes = history[cursor];
  const commit = (next: Stroke[]) => {
    setHistory((prev) => [...prev.slice(0, cursor + 1), next]);
    setCursor(cursor + 1);
    setMessage("");
  };
  const localPoint = (e: PointerEvent<SVGSVGElement>) => {
    const matrix = e.currentTarget.getScreenCTM();
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      matrix!.inverse(),
    );
    return {
      x: Math.max(0, Math.min(480, point.x)),
      y: Math.max(0, Math.min(620, point.y)),
    };
  };
  const start = (e: PointerEvent<SVGSVGElement>) => {
    if (tool !== "draw" || e.button !== 0 || drawingPointer.current !== null)
      return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingPointer.current = e.pointerId;
    points.current = [localPoint(e)];
    setDraft({ d: pathFrom(points.current), width });
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (drawingPointer.current !== e.pointerId) return;
    const p = localPoint(e),
      last = points.current[points.current.length - 1];
    if (Math.hypot(p.x - last.x, p.y - last.y) < 1) return;
    points.current.push(p);
    setDraft({ d: pathFrom(points.current), width });
  };
  const end = (e: PointerEvent<SVGSVGElement>) => {
    if (drawingPointer.current !== e.pointerId) return;
    if (e.type !== "pointercancel")
      commit([...strokes, { d: pathFrom(points.current), width }]);
    drawingPointer.current = null;
    points.current = [];
    setDraft(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  };
  const finishName = finishes.find((f) => f.id === finish)!.name;
  const radians = (angle * Math.PI) / 180;
  const distance = 0.5 + depth / 22;
  const direction = finish === "deboss" ? 1 : -1;
  const dx = Math.cos(radians) * distance * direction,
    dy = -Math.sin(radians) * distance * direction;
  const activeFinish = compare ? "ink" : finish;
  const artworkFill =
    activeFinish === "foil"
      ? `url(#${id}-gold)`
      : activeFinish === "ink"
        ? "#47614f"
        : color;
  const filtered = !compare && (finish === "emboss" || finish === "deboss");

  async function exportPng() {
    if (!svg.current) return;
    setExporting(true);
    setMessage("");
    let url = "";
    try {
      const clone = svg.current.cloneNode(true) as SVGSVGElement;
      clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      clone.setAttribute("width", "1440");
      clone.setAttribute("height", "1860");
      const blob = new Blob([new XMLSerializer().serializeToString(clone)], {
        type: "image/svg+xml;charset=utf-8",
      });
      url = URL.createObjectURL(blob);
      const img = new Image();
      img.src = url;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 1440;
      canvas.height = 1860;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");
      ctx.drawImage(img, 0, 0);
      const result = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Export failed"))),
          "image/png",
        ),
      );
      const download = URL.createObjectURL(result),
        a = document.createElement("a");
      a.href = download;
      a.download = `invitation-${paper}-${finish}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(download), 1000);
      setMessage("PNG downloaded · 1440 × 1860");
    } catch {
      setMessage("Couldn’t export this time. Please try again.");
    } finally {
      if (url) URL.revokeObjectURL(url);
      setExporting(false);
    }
  }

  return (
    <section className="effects-lab" aria-label="Invitation effects editor">
      <header className="fx-header">
        <div>
          <h1>Effects playground</h1>
          <span className="fx-local-label">
            Experiment with your invitation
          </span>
        </div>
        <button className="fx-export" onClick={exportPng} disabled={exporting}>
          <Download size={16} aria-hidden="true" />
          {exporting ? "Exporting…" : "Export PNG"}
        </button>
      </header>
      <div className="fx-workspace">
        <nav className="fx-rail" aria-label="Effect categories">
          {tools.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={tool === t.id}
              onClick={() => setTool(t.id)}
            >
              <t.icon size={21} strokeWidth={1.6} aria-hidden="true" />
              <span>{t.name}</span>
            </button>
          ))}
        </nav>
        <aside
          className="fx-panel"
          aria-label={`${tools.find((t) => t.id === tool)!.name} controls`}
        >
          <h2>
            {tool === "finish"
              ? "Finishes"
              : tool === "paper"
                ? "Paper"
                : tool === "draw"
                  ? "Draw"
                  : "Lighting"}
          </h2>
          {tool === "finish" && (
            <>
              <div className="fx-finish-grid">
                {finishes.map((f) => (
                  <button
                    className="fx-finish-option"
                    key={f.id}
                    aria-pressed={finish === f.id}
                    onClick={() => {
                      setFinish(f.id);
                      setCompare(false);
                    }}
                  >
                    <span className={`fx-finish-sample fx-sample-${f.id}`}>
                      <Flower2 size={43} strokeWidth={1.3} />
                      {finish === f.id && (
                        <span className="fx-selected">
                          <Check size={11} />
                        </span>
                      )}
                    </span>
                    <span>{f.name}</span>
                  </button>
                ))}
              </div>
              <p className="fx-note">
                {finishes.find((f) => f.id === finish)!.note}.
              </p>
              {(finish === "emboss" || finish === "deboss") && (
                <Slider label="Depth" value={depth} onChange={setDepth} />
              )}
              <label className="fx-checkbox">
                <input
                  type="checkbox"
                  checked={showText}
                  onChange={(e) => setShowText(e.target.checked)}
                />
                Include invitation text
              </label>
              <button
                className="fx-panel-link"
                onClick={() => setTool("light")}
              >
                <Sun size={16} />
                Adjust the lighting
              </button>
            </>
          )}
          {tool === "paper" && (
            <>
              <div className="fx-paper-list">
                {papers.map((p) => (
                  <button
                    key={p.id}
                    aria-pressed={paper === p.id}
                    onClick={() => setPaper(p.id)}
                  >
                    <span className={`fx-paper-swatch fx-paper-${p.id}`} />
                    <span>
                      <strong>{p.name}</strong>
                      <small>{p.note}</small>
                    </span>
                    {paper === p.id && <Check size={16} />}
                  </button>
                ))}
              </div>
              <fieldset className="fx-color-field">
                <legend>Paper color</legend>
                <div className="fx-colors">
                  {colors.map((c) => (
                    <button
                      key={c.name}
                      aria-label={c.name}
                      title={c.name}
                      aria-pressed={color === c.value}
                      style={{ background: c.value }}
                      onClick={() => setColor(c.value)}
                    >
                      {color === c.value && <Check size={17} />}
                    </button>
                  ))}
                </div>
              </fieldset>
              {paper !== "smooth" && (
                <Slider
                  label="Texture strength"
                  value={grain}
                  onChange={setGrain}
                />
              )}
            </>
          )}
          {tool === "draw" && (
            <>
              <p className="fx-note">
                Draw directly on the paper with your mouse, finger, or pen.
              </p>
              <Slider
                label="Stroke width"
                min={1}
                max={18}
                unit=" px"
                value={width}
                onChange={setWidth}
              />
              <div className="fx-brush-preview">
                <span style={{ height: width, background: "#47614f" }} />
              </div>
              <button
                className="fx-wide-button"
                onClick={() => commit(samples)}
              >
                <Flower2 size={17} />
                Use sample flower
              </button>
              <button
                className="fx-wide-button"
                disabled={!strokes.length}
                onClick={() => commit([])}
              >
                <Trash2 size={16} />
                Clear drawing
              </button>
              <label className="fx-checkbox">
                <input
                  type="checkbox"
                  checked={showText}
                  onChange={(e) => setShowText(e.target.checked)}
                />
                Show invitation text
              </label>
              <p className="fx-note fx-bottom-note">
                Try a heart, a little flower, or your initials. Switch finishes
                to compare the same drawing.
              </p>
            </>
          )}
          {tool === "light" && (
            <>
              <div className="fx-light-dial" aria-hidden="true">
                <span style={{ transform: `rotate(${-angle}deg)` }}>
                  <i />
                </span>
                <div />
              </div>
              <Slider
                label="Light direction"
                max={360}
                unit="°"
                value={angle}
                onChange={setAngle}
              />
              <Slider
                label="Light contrast"
                value={strength}
                onChange={setStrength}
              />
              <p className="fx-note">
                Light changes raised, pressed, and foil finishes. Ink stays
                flat.
              </p>
              <button
                className="fx-panel-link"
                onClick={() => {
                  setAngle(135);
                  setStrength(65);
                }}
              >
                <RotateCcw size={15} />
                Reset lighting
              </button>
            </>
          )}
        </aside>
        <div className="fx-stage">
          <div className="fx-canvas-toolbar">
            <div className="fx-history">
              <button
                aria-label="Undo drawing"
                disabled={cursor === 0 || !!draft}
                onClick={() => setCursor(cursor - 1)}
              >
                <Undo2 size={17} />
              </button>
              <button
                aria-label="Redo drawing"
                disabled={cursor === history.length - 1 || !!draft}
                onClick={() => setCursor(cursor + 1)}
              >
                <Redo2 size={17} />
              </button>
              <span />{" "}
              <button
                aria-label="Draw on invitation"
                aria-pressed={tool === "draw"}
                onClick={() => setTool(tool === "draw" ? "finish" : "draw")}
              >
                <PenLine size={17} />
              </button>
            </div>
            <button
              className="fx-compare"
              aria-pressed={compare}
              onClick={() => setCompare(!compare)}
            >
              {compare ? "Show finish" : "Compare with ink"}
            </button>
          </div>
          <div className="fx-canvas-area">
            <div className="fx-paper-card">
              <svg
                ref={svg}
                viewBox="0 0 480 620"
                className={`fx-canvas ${tool === "draw" ? "fx-drawing" : ""}`}
                role="img"
                aria-label="Invitation canvas with the current drawing, paper texture, and finish."
                onPointerDown={start}
                onPointerMove={move}
                onPointerUp={end}
                onPointerCancel={end}
                onLostPointerCapture={() => {
                  drawingPointer.current = null;
                  setDraft(null);
                }}
              >
                <defs>
                  <filter
                    id={`${id}-relief`}
                    x="-15%"
                    y="-15%"
                    width="130%"
                    height="130%"
                    colorInterpolationFilters="sRGB"
                  >
                    <feGaussianBlur
                      in="SourceAlpha"
                      stdDeviation="0.65"
                      result="soft"
                    />
                    <feOffset in="soft" dx={dx} dy={dy} result="offsetLight" />
                    <feComposite
                      in="soft"
                      in2="offsetLight"
                      operator="out"
                      result="lightEdge"
                    />
                    <feOffset in="soft" dx={-dx} dy={-dy} result="offsetDark" />
                    <feComposite
                      in="soft"
                      in2="offsetDark"
                      operator="out"
                      result="darkEdge"
                    />
                    <feFlood
                      floodColor="#ffffff"
                      floodOpacity={0.4 + strength / 170}
                    />
                    <feComposite
                      in2="lightEdge"
                      operator="in"
                      result="highlight"
                    />
                    <feFlood
                      floodColor="#594936"
                      floodOpacity={0.16 + strength / 190}
                    />
                    <feComposite in2="darkEdge" operator="in" result="shadow" />
                    <feMerge>
                      <feMergeNode in="SourceGraphic" />
                      <feMergeNode in="shadow" />
                      <feMergeNode in="highlight" />
                    </feMerge>
                  </filter>
                  <filter
                    id={`${id}-grain`}
                    x="0"
                    y="0"
                    width="100%"
                    height="100%"
                    colorInterpolationFilters="sRGB"
                  >
                    <feTurbulence
                      type="fractalNoise"
                      baseFrequency={paper === "handmade" ? ".055 .24" : ".72"}
                      numOctaves={paper === "handmade" ? 3 : 2}
                      seed="12"
                      stitchTiles="stitch"
                    />
                    <feColorMatrix type="saturate" values="0" />
                    <feBlend in="SourceGraphic" mode="multiply" />
                  </filter>
                  <pattern
                    id={`${id}-linen`}
                    width="5"
                    height="5"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M0 1 H5 M1 0 V5"
                      stroke="#77654e"
                      strokeOpacity=".22"
                      strokeWidth=".6"
                    />
                    <path
                      d="M0 2 H5 M2 0 V5"
                      stroke="white"
                      strokeOpacity=".55"
                      strokeWidth=".65"
                    />
                  </pattern>
                  <linearGradient
                    id={`${id}-gold`}
                    x1={`${50 - Math.cos(radians) * 50}%`}
                    y1={`${50 + Math.sin(radians) * 50}%`}
                    x2={`${50 + Math.cos(radians) * 50}%`}
                    y2={`${50 - Math.sin(radians) * 50}%`}
                  >
                    <stop offset="0" stopColor="#80602a" />
                    <stop offset=".3" stopColor="#bd964d" />
                    <stop
                      offset=".46"
                      stopColor={strength > 40 ? "#f6df9a" : "#c7a560"}
                    />
                    <stop offset=".58" stopColor="#9b7636" />
                    <stop offset="1" stopColor="#d4b574" />
                  </linearGradient>
                </defs>
                <rect width="480" height="620" fill={color} />
                <g
                  filter={filtered ? `url(#${id}-relief)` : undefined}
                  fill={artworkFill}
                >
                  <g
                    fill="none"
                    stroke={artworkFill}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    data-drawing="true"
                  >
                    {[...strokes, ...(draft ? [draft] : [])].map((s, i) => (
                      <path key={i} d={s.d} strokeWidth={s.width} />
                    ))}
                  </g>
                  {showText && (
                    <g textAnchor="middle">
                      <text
                        x="240"
                        y="400"
                        fontFamily="Georgia, serif"
                        fontSize="38"
                        letterSpacing="-1.2"
                      >
                        Dinner at mine
                      </text>
                      <text
                        x="240"
                        y="439"
                        fontFamily="Arial, sans-serif"
                        fontSize="11"
                        letterSpacing="2"
                      >
                        SATURDAY, OCTOBER 17 · 7 PM
                      </text>
                      <text
                        x="240"
                        y="483"
                        fontFamily="Georgia, serif"
                        fontSize="17"
                        fontStyle="italic"
                      >
                        A little food, a little company.
                      </text>
                      <text
                        x="240"
                        y="507"
                        fontFamily="Georgia, serif"
                        fontSize="17"
                        fontStyle="italic"
                      >
                        A seat just for you.
                      </text>
                    </g>
                  )}
                </g>
                {paper !== "smooth" && (
                  <rect
                    width="480"
                    height="620"
                    fill={color}
                    filter={`url(#${id}-grain)`}
                    opacity={grain / (paper === "handmade" ? 240 : 330)}
                    style={{ mixBlendMode: "multiply" }}
                    pointerEvents="none"
                  />
                )}
                {paper === "linen" && (
                  <rect
                    width="480"
                    height="620"
                    fill={`url(#${id}-linen)`}
                    opacity={grain / 70}
                    pointerEvents="none"
                  />
                )}
              </svg>
            </div>
          </div>
          <div className="fx-canvas-footer">
            <span>
              {papers.find((p) => p.id === paper)!.name} paper{" "}
              <span aria-hidden="true">/</span>{" "}
              {compare ? "Ink comparison" : finishName}
            </span>
            <span>{tool === "draw" ? "Draw on the paper" : "480 × 620"}</span>
          </div>
          <div className="fx-status" role="status">
            {message}
          </div>
        </div>
      </div>
    </section>
  );
}
