"use client";

import Image from "next/image";
import type { DemoExtras } from "@/lib/demo-invitation";
import { StationeryMarks } from "./stationery-art";
import { useEffect, useRef, useState } from "react";
import { type Sticker } from "@/lib/stationery";
import "./guest-attachments.css";

export type GuestAttachments = {
  photo: { src: string; name: string } | null;
  stickers: Sticker[];
  card: "soon" | "thanks" | "because" | null;
  message: string;
};
export const emptyAttachments: GuestAttachments = {
  photo: null,
  stickers: [],
  card: null,
  message: "",
};
type Props = {
  value: GuestAttachments;
  onChange: (change: Partial<GuestAttachments>) => void;
  guest: string;
};

export function PhotoAttachment({
  value,
  onChange,
  guest,
  compact = false,
  onLoadingChange,
}: Props & {
  compact?: boolean;
  onLoadingChange?: (loading: boolean) => void;
}) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const reader = useRef<FileReader | null>(null);
  function updateLoading(value: boolean) {
    setLoading(value);
    onLoadingChange?.(value);
  }
  useEffect(() => () => reader.current?.abort(), []);
  return (
    <div className="ps-attachments">
      <p className="till-muted">
        {guest === "everyone"
          ? "This photo goes with every invitation."
          : `A memory, a hint, or a photo just for ${guest}.`}
      </p>
      {value.photo ? (
        <figure className="ps-attached-photo">
          <Image
            src={value.photo.src}
            alt={`Photo attached for ${guest}`}
            width={320}
            height={280}
            unoptimized
          />
          <figcaption>{value.photo.name}</figcaption>
        </figure>
      ) : (
        <div className="ps-photo-empty">A photo for {guest}</div>
      )}
      <label className="ps-photo-upload">
        {value.photo ? "Replace photo" : "Choose a photo"}
        <input
          aria-label="Attach a photo"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            reader.current?.abort();
            updateLoading(false);
            setError("");
            if (
              !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(
                file.type,
              )
            ) {
              setError("Choose a JPG, PNG, WebP, or GIF image.");
              return;
            }
            if (file.size > 10 * 1024 * 1024) {
              setError("Choose a photo smaller than 10 MB.");
              return;
            }
            const next = new FileReader();
            reader.current = next;
            updateLoading(true);
            next.onload = () => {
              const src = String(next.result);
              const image = new window.Image();
              image.onload = () => {
                if (reader.current !== next) return;
                let photo = src;
                // Keep prototype photos small enough to travel with the invitation link.
                if (compact && src.length > 90_000) {
                  const canvas = document.createElement("canvas");
                  const scale = Math.min(
                    1,
                    480 / Math.max(image.width, image.height),
                  );
                  canvas.width = Math.max(1, Math.round(image.width * scale));
                  canvas.height = Math.max(1, Math.round(image.height * scale));
                  const context = canvas.getContext("2d");
                  if (context) {
                    context.fillStyle = "#fff";
                    context.fillRect(0, 0, canvas.width, canvas.height);
                    context.drawImage(image, 0, 0, canvas.width, canvas.height);
                    photo = canvas.toDataURL("image/jpeg", 0.65);
                  }
                }
                if (compact && photo.length > 180_000) {
                  setError("Choose a smaller photo for the invitation link.");
                  updateLoading(false);
                  return;
                }
                onChange({
                  photo: { src: photo, name: file.name.slice(0, 255) },
                });
                updateLoading(false);
              };
              image.onerror = () => {
                if (reader.current !== next) return;
                setError("This photo couldn’t be opened. Try another image.");
                updateLoading(false);
              };
              image.src = src;
            };
            next.onerror = () => {
              setError("This photo couldn’t be opened. Try again.");
              updateLoading(false);
            };
            next.readAsDataURL(file);
          }}
        />
      </label>
      {loading && <p role="status">Adding photo…</p>}
      {error && <p role="alert">{error}</p>}
      {value.photo && (
        <button
          className="ps-attachment-remove"
          onClick={() => {
            reader.current?.abort();
            reader.current = null;
            updateLoading(false);
            onChange({ photo: null });
          }}
        >
          Remove photo
        </button>
      )}
    </div>
  );
}
export function AttachmentPreview({
  value,
  guest,
}: {
  value: GuestAttachments;
  guest: string;
}) {
  if (!value.photo) return null;
  return (
    <div className="ps-attachments" aria-label={`Attachments for ${guest}`}>
      {value.photo && (
        <figure className="ps-attached-photo">
          <Image
            src={value.photo.src}
            alt={`Photo attached for ${guest}`}
            width={320}
            height={280}
            unoptimized
          />
        </figure>
      )}
    </div>
  );
}

export function hasExtras(extras: DemoExtras) {
  const { attachments } = extras;
  return Boolean(
    extras.note.trim() ||
    extras.drawing.some((mark) => mark.kind !== "sticker") ||
    attachments.photo,
  );
}

export function DemoExtrasPreview({
  extras,
  audience,
}: {
  extras: DemoExtras;
  audience: string;
}) {
  return (
    <>
      {extras.note.trim() && (
        <div className="till-note">
          <p>{extras.note}</p>
        </div>
      )}
      {extras.drawing.length > 0 && (
        <div
          role="img"
          aria-label={`Hand-drawn keepsake for ${audience}`}
          className="ps-extra-drawing"
        >
          <StationeryMarks marks={extras.drawing} />
        </div>
      )}
      <AttachmentPreview value={extras.attachments} guest={audience} />
    </>
  );
}
