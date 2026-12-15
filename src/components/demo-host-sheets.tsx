"use client";

import Image from "next/image";
import { useEffect, useRef, type ReactNode } from "react";
import type { ArtifactType } from "@/lib/demo-invitation";

export function HostSheet({
  children,
  label,
  onDismiss,
  variant = "editor",
}: {
  children: ReactNode;
  label: string;
  onDismiss: () => void;
  variant?: "editor" | "tray" | "guest";
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="ps-block-overlay">
      <div className="ps-block-scrim" onClick={onDismiss} aria-hidden="true" />
      <div
        className="ps-block-sheet"
        data-sheet={variant}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        ref={ref}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            onDismiss();
          }
          if (event.key !== "Tab") return;
          const controls = [
            ...event.currentTarget.querySelectorAll<HTMLElement>(
              'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]',
            ),
          ].filter((node) => node.getClientRects().length > 0);
          const first = controls[0],
            last = controls.at(-1);
          if (
            event.shiftKey &&
            (document.activeElement === first ||
              document.activeElement === ref.current)
          ) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }}
      >
        {variant === "editor" && (
          <Image
            className="fc-sheet-handle"
            src="/figma-current/46325a72f85dfd2c.svg"
            width={46.2702}
            height={7.78914}
            alt=""
            unoptimized
          />
        )}
        {children}
      </div>
    </div>
  );
}

const types = [
  ["photo", "Photo", "Add a photo"],
  ["drawing", "Drawing", "Add a drawing"],
  ["note", "Note", "Add a note"],
] as const;

export function ArtifactSelector({
  onDismiss,
  onSelect,
}: {
  onDismiss: () => void;
  onSelect: (artifact: ArtifactType) => void;
}) {
  return (
    <HostSheet label="Add a block" variant="tray" onDismiss={onDismiss}>
      <button
        className="ps-block-tray-handle"
        type="button"
        aria-label="Close block selector"
        onClick={onDismiss}
      >
        <Image
          src="/host-blocks/tray-handle.svg"
          width={46.2702}
          height={7.78914}
          alt=""
          unoptimized
        />
      </button>
      <div className="ps-block-tray-grid">
        {types.map(([type, label, action]) => (
          <button
            type="button"
            key={type}
            aria-label={action}
            data-kind={type}
            onClick={() => onSelect(type)}
          >
            <span className="ps-tray-layer" aria-hidden="true">
              <span className="ps-tray-card">
                {type === "photo" && (
                  <Image
                    src="/host-blocks/tray-photo.png"
                    width={114}
                    height={104}
                    alt=""
                    unoptimized
                  />
                )}
                {type === "drawing" && (
                  <Image
                    src="/host-blocks/tray-drawing.svg"
                    width={114}
                    height={104}
                    alt=""
                    unoptimized
                  />
                )}
                {type === "note" && (
                  <span className="ps-tray-note">
                    Bring a<br />
                    record.
                  </span>
                )}
              </span>
            </span>
            <span>{label}</span>
          </button>
        ))}
      </div>
    </HostSheet>
  );
}
