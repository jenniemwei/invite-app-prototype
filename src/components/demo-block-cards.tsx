import Image from "next/image";
import "./minimal-invite-editor.css";
import "./figma-paper-materials.css";
import { Children, Fragment, type CSSProperties, type ReactNode } from "react";
import { paperColors } from "@/lib/demo-block-styles";
import type {
  ArtifactBlock,
  ArtifactType,
  EventBlock,
} from "@/lib/demo-invitation";
import { StationeryMarks } from "./stationery-art";
import type { Mark } from "@/lib/stationery";

export const artifactLabels: Record<ArtifactType, string> = {
  note: "Note",
  drawing: "Drawing",
  photo: "Photo",
  keepsakes: "Stickers & cards",
};

export function EventBlockCard({
  event,
  children,
  mono = false,
  plain = false,
  onClick,
  marks = [],
}: {
  event: EventBlock;
  children?: ReactNode;
  mono?: boolean;
  plain?: boolean;
  onClick?: () => void;
  marks?: readonly Mark[];
}) {
  const content = (
    <>
      <span className="ps-block-event-rows">
        {Children.toArray(
          children ?? [
            <span key="title">{event.title}</span>,
            <span key="date">{event.date}</span>,
            <span key="location">{event.location}</span>,
            ...(event.dressCode
              ? [<span key="dressCode">Dress code · {event.dressCode}</span>]
              : []),
            ...(event.requests
              ? [<span key="requests">{event.requests}</span>]
              : []),
            ...(event.note ? [<span key="note">{event.note}</span>] : []),
          ],
        ).map((field, index) => (
          <Fragment key={index}>
            {field}
          </Fragment>
        ))}
      </span>
      {marks.length > 0 && <StationeryMarks marks={marks} />}
    </>
  );
  const props = {
    className: "ps-block-event",
    "data-size": event.size,
    "data-paper": event.paper ?? "plain",
    "data-typeface": event.typeface ?? "sans",
    "data-layout": event.layout ?? "left",
    "data-mono": mono || undefined,
    "data-plain": plain || undefined,
    "data-color": event.color,
    style: { "--block-fill": paperColors[event.color] } as CSSProperties,
  };
  return onClick ? (
    <button
      type="button"
      aria-label="Edit event details"
      aria-haspopup="dialog"
      onClick={onClick}
      {...props}
    >
      {content}
    </button>
  ) : (
    <div {...props}>{content}</div>
  );
}

export function BlockStack({
  blocks,
  audience,
  onEdit,
}: {
  blocks: ArtifactBlock[];
  audience: string;
  onEdit?: (block: ArtifactBlock) => void;
}) {
  return blocks.filter((block) => block.type !== "keepsakes").map((block) => {
    const label =
      block.type === "note"
        ? audience === "everyone"
          ? "Note for everyone"
          : `P.S. to ${audience}`
        : artifactLabels[block.type];
    const contents = (
      <>
        <span className="ps-block-card-label">{label}</span>
        {block.type === "note" && (
          <span className="ps-block-card-note">{block.text}</span>
        )}
        {block.type === "photo" && block.photo && (
          <>
            <Image
              src={block.photo.src}
              width={320}
              height={240}
              alt={`Photo attached for ${audience}`}
              unoptimized
            />
            {block.caption && (
              <span className="ps-block-card-caption">{block.caption}</span>
            )}
          </>
        )}
        {block.type === "drawing" && (
          <span
            role="img"
            aria-label={`Hand-drawn keepsake for ${audience}`}
            className="ps-block-card-drawing"
          >
            <StationeryMarks marks={block.marks} />
          </span>
        )}
      </>
    );
    const style = {
      "--block-fill": paperColors[block.color],
    } as CSSProperties;
    // The preview may contain figures and headings, so the edit control sits above the card.
    return (
      <article
        key={block.id}
        className="ps-block-card"
        data-size={block.size}
        data-paper={block.paper ?? "plain"}
        data-typeface={block.typeface ?? "elegant"}
        data-kind={block.type}
        data-color={block.color}
        style={style}
      >
        {contents}
        {onEdit && (
          <button
            type="button"
            className="ps-block-card-hit"
            aria-label={`Edit ${artifactLabels[block.type].toLowerCase()}`}
            aria-haspopup="dialog"
            onClick={() => onEdit(block)}
          />
        )}
      </article>
    );
  });
}
