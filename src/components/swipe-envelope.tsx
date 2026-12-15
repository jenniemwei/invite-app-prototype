"use client";
import Image from "next/image";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { StationeryMarks } from "./stationery-art";
import type { Stationery } from "@/lib/stationery";
import "./envelope-playground.css";

export const envelopeArt = "/till-then/envelope-style/";
export const envelopeOpenMs = 1100;
export const envelopeMailMs = 1500;

export function SwipeEnvelope({
  opening,
  onOpen,
  children,
  stationery,
}: {
  opening: boolean;
  onOpen: () => void;
  children: ReactNode;
  stationery?: Stationery | null;
}) {
  const [progress, setProgress] = useState(0);
  const pointer = useRef<{ x: number; width: number } | null>(null);

  function commit() {
    setProgress(1);
    onOpen();
  }
  const amount = opening ? 1 : progress;

  return (
    <div
      className="env-object"
      role="button"
      tabIndex={opening ? -1 : 0}
      aria-label="Open invitation envelope"
      aria-disabled={opening}
      data-open={opening}
      data-envelope={stationery?.envelope}
      style={
        {
          "--open": amount,
          "--turn": `${-180 * amount}deg`,
        } as CSSProperties
      }
      onKeyDown={(e) => {
        if (!opening && ["Enter", " "].includes(e.key)) {
          e.preventDefault();
          commit();
        }
      }}
      onClick={(e) => {
        if (e.detail === 0 && !opening) commit();
      }}
      onPointerDown={(e) => {
        if (opening || !e.isPrimary || e.button !== 0) return;
        pointer.current = {
          x: e.clientX,
          width: e.currentTarget.getBoundingClientRect().width,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (e.isPrimary && pointer.current && !opening) {
          setProgress(
            Math.max(
              0,
              Math.min(
                1,
                (e.clientX - pointer.current.x) /
                  (pointer.current.width * 0.65),
              ),
            ),
          );
        }
      }}
      onPointerUp={(e) => {
        if (!e.isPrimary || !pointer.current || opening) return;
        const distance = e.clientX - pointer.current.x;
        const threshold = pointer.current.width * 0.42;
        pointer.current = null;
        if (distance >= threshold || Math.abs(distance) < 6) commit();
        else setProgress(0);
      }}
      onPointerCancel={() => {
        pointer.current = null;
        setProgress(0);
      }}
      onLostPointerCapture={() => {
        if (pointer.current) {
          pointer.current = null;
          setProgress(0);
        }
      }}
    >
      <div className="env-back" />
      <div className="env-peeking" aria-hidden="true">
        {children}
      </div>
      <div className="env-pocket" aria-hidden="true">
        <Image
          className="env-fold-left"
          src={`${envelopeArt}envelope-left.svg`}
          alt=""
          width={236}
          height={159}
          unoptimized
          draggable={false}
        />
        <Image
          className="env-fold-right"
          src={`${envelopeArt}envelope-right.svg`}
          alt=""
          width={236}
          height={159}
          unoptimized
          draggable={false}
        />
        <Image
          className="env-fold-bottom"
          src={`${envelopeArt}envelope-bottom.svg`}
          alt=""
          width={378}
          height={147}
          unoptimized
          draggable={false}
        />
      </div>
      <div className="env-flap" aria-hidden="true">
        <Image
          src={`${envelopeArt}envelope-flap.svg`}
          alt=""
          width={372}
          height={148}
          unoptimized
          draggable={false}
        />
      </div>
      {!!stationery?.cover.length && (
        <div className="env-envelope-decoration">
          <StationeryMarks marks={stationery.cover} />
        </div>
      )}
    </div>
  );
}
