"use client";
import type { CSSProperties } from "react";
import { initialStationery } from "@/lib/stationery";
import {
  emptyDemoExtras,
  type ArtifactBlock,
  type EventBlock,
} from "@/lib/demo-invitation";
import { paperColors } from "@/lib/demo-block-styles";
import { PhotoAttachment } from "./guest-attachments";
import { DrawingEditor } from "./stationery-editor";
import { FigmaAppearanceControls } from "./figma-creation-flow";
export function EditableArtifact({
  value,
  audience,
  event,
  onChange,
  onLoadingChange,
  onPhotoChange,
}: {
  value: ArtifactBlock;
  audience: string;
  event: EventBlock;
  onChange: (block: ArtifactBlock) => void;
  onLoadingChange: (loading: boolean) => void;
  onPhotoChange: (
    photo: Extract<ArtifactBlock, { type: "photo" }>["photo"],
  ) => void;
}) {
  switch (value.type) {
    case "note":
      return (
        <>
          <textarea
            className="ps-block-note-input"
            data-size={value.size}
            data-paper={value.paper ?? "plain"}
            data-typeface={value.typeface ?? "elegant"}
            style={
              { "--block-fill": paperColors[value.color] } as CSSProperties
            }
            aria-label={
              audience === "everyone"
                ? "Note for everyone"
                : `P.S. to ${audience}`
            }
            maxLength={500}
            value={value.text}
            placeholder="Write a note"
            onChange={(event) =>
              onChange({ ...value, text: event.target.value })
            }
          />
          <FigmaAppearanceControls value={value} onChange={onChange} note />
        </>
      );
    case "drawing":
      return (
        <div
          className="fc-drawing"
          data-paper={value.paper ?? "plain"}
          style={
            {
              "--block-fill":
                value.color === "neutral"
                  ? "#fff"
                  : paperColors[value.color],
            } as CSSProperties
          }
        >
          <DrawingEditor
            {...event}
            illustrated
            blankPaper
            cardOnly
            blockMode
            design={{ ...initialStationery, card: value.marks }}
            update={(change) =>
              onChange({
                ...value,
                marks: change({ ...initialStationery, card: value.marks }).card,
              })
            }
          />
          <FigmaAppearanceControls value={value} onChange={onChange} />
        </div>
      );
    case "photo":
      return (
        <>
          <PhotoAttachment
            compact
            guest={audience}
            value={{ ...emptyDemoExtras.attachments, photo: value.photo }}
            onChange={(change) => {
              if (change.photo !== undefined) onPhotoChange(change.photo);
            }}
            onLoadingChange={onLoadingChange}
          />
          <label className="ps-block-field">
            <small>Caption (optional)</small>
            <input
              maxLength={300}
              value={value.caption}
              onChange={(event) =>
                onChange({ ...value, caption: event.target.value })
              }
            />
          </label>
        </>
      );
    case "keepsakes":
      return null;
  }
}
