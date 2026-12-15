"use client";

import { useState } from "react";
import { figmaEnvelopes, type Stationery } from "@/lib/stationery";
import { StationeryMarks } from "./stationery-art";
import "./figma-envelope.css";

type Variant = keyof typeof figmaEnvelopes;
const layers: Record<Variant, string[]> = {
  classic: ["back", "front1", "front2", "front3", "flap"],
  pocket: ["back", "front1", "front2", "front3", "flap"],
  petal: ["back", "flqp2", "flap1", "flap4", "flap3"],
};

/** Original Figma vector layers, each kept on its original viewBox. */
export function EnvelopeArtwork({
  variant,
  open = false,
  title = "You're invited",
  design,
  showCard = true,
}: {
  variant: Stationery["envelope"];
  open?: boolean;
  showCard?: boolean;
  title?: string;
  design?: Stationery;
}) {
  const style: Variant =
    variant in figmaEnvelopes ? (variant as Variant) : "classic";
  return (
    <div
      className="figma-envelope-stage"
      data-variant={style}
      data-open={open}
      aria-hidden="true"
    >
      <div className="figma-envelope-body">
        {layers[style].map((layer, index) => (
          <span key={layer} className={`figma-envelope-layer layer-${layer}`}>
            {/* SVG filters preserve Figma's translucent, textured paper. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/envelopes/${style}-${layer}.svg`}
              alt=""
              draggable={false}
            />
            {index === 0 && showCard && (
              <span
                className="figma-envelope-insert"
                data-template={design?.template}
              >
                <span>{title || "You're invited"}</span>
                {design && <StationeryMarks marks={design.card} />}
              </span>
            )}
          </span>
        ))}
        {style === "petal" && (
          <span className="figma-envelope-cord">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/envelopes/cord.svg" alt="" draggable={false} />
          </span>
        )}
      </div>
      {design && (
        <div className="figma-envelope-decoration">
          <StationeryMarks marks={design.cover} />
        </div>
      )}
    </div>
  );
}

export function EnvelopeOpening({
  design,
  title,
  showCard = true,
}: {
  design: Stationery;
  title: string;
  showCard?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className={`figma-envelope-preview${!showCard ? " figma-envelope-direct" : ""}`}
    >
      <EnvelopeArtwork
        variant={design.envelope}
        open={open}
        design={design}
        title={title}
        showCard={showCard}
      />
      <button
        className="figma-envelope-toggle"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "Close envelope" : "Open envelope"}
      </button>
    </div>
  );
}
