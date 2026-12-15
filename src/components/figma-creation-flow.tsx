"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { ArrowLeft, Eye } from "lucide-react";
import assets from "@/lib/figma-current-assets.json";
import { blockColors, eventColors, paperColors } from "@/lib/demo-block-styles";
import type { ArtifactBlock, EventBlock } from "@/lib/demo-invitation";
import { BlockPalette } from "./demo-block-controls";
import { EventBlockCard, BlockStack } from "./demo-block-cards";

type Asset = { src: string; width: number; height: number };
export type CreationStage = "basic" | "paper" | "typography" | "envelope";
export type OptionalDetail = "requests" | "dressCode" | "note";
export const detailLabels: Record<OptionalDetail, string> = {
  requests: "Requests",
  dressCode: "Dress code",
  note: "Note",
};
type Appearance = Pick<
  EventBlock,
  "color" | "paper" | "typeface" | "layout" | "size"
>;

export function FigmaAsset({
  asset,
  scale = 1,
  className = "",
}: {
  asset: Asset;
  scale?: number;
  className?: string;
}) {
  return (
    <span
      className={`fc-asset ${className}`}
      style={{ width: asset.width * scale, height: asset.height * scale }}
      aria-hidden="true"
    >
      <Image
        src={asset.src}
        width={asset.width}
        height={asset.height}
        alt=""
        unoptimized
        loading="eager"
        style={{ transform: `scale(${scale})` }}
      />
    </span>
  );
}

export function FigmaButton({
  children,
  onClick,
  primary = false,
  type = "button",
  disabled = false,
  label,
}: {
  children: ReactNode;
  onClick?: () => void;
  primary?: boolean;
  type?: "button" | "submit";
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      className="fc-button"
      type={type}
      data-primary={primary || undefined}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
    >
      <span className="fc-button-label">{children}</span>
    </button>
  );
}

export function MaterialChoices<T extends Appearance>({
  value,
  onChange,
  compact = false,
}: {
  value: T;
  onChange: (next: T) => void;
  compact?: boolean;
}) {
  return (
    <div
      className="fc-materials"
      data-compact={compact || undefined}
      role="group"
      aria-label="Paper material"
    >
      {(["plain", "punched", "torn"] as const).map((paper) => (
        <button
          type="button"
          key={paper}
          aria-label={`${paper} paper`}
          aria-pressed={(value.paper ?? "plain") === paper}
          onClick={() => onChange({ ...value, paper })}
        >
          <span
            className={`fc-paper-sample ${paper === "plain" ? "fc-plain-sample" : ""}`}
            data-paper={paper}
            style={{ "--paper-fill": paperColors[value.color] } as CSSProperties}
            aria-hidden="true"
          >
            {paper !== "plain" && (
              <FigmaAsset
                asset={paper === "punched"
                  ? assets["550-10265"].imgPunchedCard
                  : assets["550-10265"].imgGroup23}
              />
            )}
          </span>
        </button>
      ))}
    </div>
  );
}

export function TypeChoices<T extends Appearance>({
  value,
  onChange,
}: {
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div className="fc-types" role="group" aria-label="Type style">
      {(["elegant", "bold", "handwritten"] as const).map((typeface) => (
        <button
          type="button"
          key={typeface}
          data-typeface={typeface}
          aria-label={`${typeface} type`}
          aria-pressed={value.typeface === typeface}
          onClick={() => onChange({ ...value, typeface })}
        >
          Aa
        </button>
      ))}
    </div>
  );
}

export function FigmaAppearanceControls<T extends Appearance>({
  value,
  onChange,
  note = false,
}: {
  value: T;
  onChange: (next: T) => void;
  note?: boolean;
}) {
  return (
    <div className="fc-extra-appearance">
      {note && <TypeChoices value={value} onChange={onChange} />}
      <BlockPalette
        colors={eventColors}
        value={value.color}
        onChange={(color) => onChange({ ...value, color })}
        label="Paper color"
      />
      <MaterialChoices value={value} onChange={onChange} compact />
    </div>
  );
}

export function FigmaEnvelope({
  event,
  variant = "large",
  onEdit,
}: {
  event: EventBlock;
  variant?: "large" | "picker";
  onEdit?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const art = variant === "picker" ? assets["567-1946"] : assets["564-14805"];
  const width = variant === "picker" ? 304.055 : 355.09;
  const height = variant === "picker" ? 371.863 : 434.281;
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setScale(Math.min(1, entry.contentRect.width / width)),
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [width]);
  const ratio = variant === "picker" ? 302 / 352.69 : 1;
  return (
    <div
      ref={ref}
      className="fc-envelope"
      data-envelope-color={event.envelopeColor ?? "neutral"}
      style={
        {
          maxWidth: width,
          height: height * scale,
          "--envelope-tint": blockColors[event.envelopeColor ?? "neutral"].fill,
        } as CSSProperties
      }
    >
      <div
        className="fc-envelope-art"
        style={{ width, height, transform: `scale(${scale})` }}
      >
        <div
          className="fc-envelope-layer fc-envelope-back"
          style={
            { "--envelope-mask": `url(${art.imgUnion.src})` } as CSSProperties
          }
        >
          <FigmaAsset asset={art.imgUnion} />
        </div>
        <div
          className="fc-envelope-paper"
          style={{
            left: 30 * ratio,
            top: 55 * ratio,
            width: 291 * ratio,
            height: 322 * ratio,
          }}
        >
          <EventBlockCard event={event} onClick={onEdit} />
        </div>
        <div
          className="fc-envelope-layer fc-envelope-right"
          style={
            {
              "--envelope-mask": `url(${art.imgFront2.src})`,
              left: 199.6 * ratio,
              top: 177.86 * ratio,
            } as CSSProperties
          }
        >
          <FigmaAsset asset={art.imgFront2} />
        </div>
        <div
          className="fc-envelope-layer fc-envelope-left"
          style={
            {
              "--envelope-mask": `url(${art.imgFront1.src})`,
              left: 0,
              top: 177.86 * ratio,
            } as CSSProperties
          }
        >
          <FigmaAsset asset={art.imgFront1} />
        </div>
        <div
          className="fc-envelope-layer fc-envelope-front"
          style={
            {
              "--envelope-mask": `url(${art.imgFront3.src})`,
              left: 0,
              top: 289 * ratio,
            } as CSSProperties
          }
        >
          <FigmaAsset asset={art.imgFront3} />
        </div>
      </div>
    </div>
  );
}

export function FigmaCreationStage({
  stage,
  value,
  onChange,
  onBack,
  onNext,
  onDetail,
  onSchedule,
  error,
}: {
  stage: CreationStage;
  value: EventBlock;
  onChange: (value: EventBlock) => void;
  onBack: () => void;
  onNext: () => void;
  onDetail: (field: OptionalDetail) => void;
  onSchedule: () => void;
  error: string;
}) {
  return (
    <form
      className="fc-stage"
      data-stage={stage}
      onSubmit={(e) => {
        e.preventDefault();
        onNext();
      }}
    >
      <header className="fc-stage-nav">
        <button type="button" aria-label="Back" onClick={onBack}>
          <FigmaAsset asset={assets["567-1811"].imgProperty1Caret} />
        </button>
        <h1 className="sr-only">
          {stage === "basic"
            ? "Create event invitation"
            : stage === "paper"
              ? "Choose invitation paper"
              : stage === "typography"
                ? "Style invitation"
                : "Pick your envelope"}
        </h1>
      </header>
      {stage === "basic" ? (
        <div className="fc-basic-paper">
          <input
            className="fc-event-title"
            aria-label="Event name"
            placeholder="Event name"
            maxLength={100}
            required
            value={value.title}
            onChange={(e) => onChange({ ...value, title: e.target.value })}
          />
          <button
            type="button"
            className="fc-date"
            onClick={onSchedule}
            aria-label="Date and time"
            aria-haspopup="dialog"
          >
            {value.date || "Date and time"}
          </button>
          <input
            className="fc-location"
            aria-label="Location"
            placeholder="Location"
            maxLength={100}
            required
            value={value.location}
            onChange={(e) => onChange({ ...value, location: e.target.value })}
          />
          <div className="fc-additive-fields">
            {(Object.keys(detailLabels) as OptionalDetail[]).map((field) => (
              <button
                type="button"
                key={field}
                onClick={() => onDetail(field)}
                aria-haspopup="dialog"
                aria-label={`Edit ${detailLabels[field].toLowerCase()}`}
              >
                <span>
                  {value[field]
                    ? detailLabels[field]
                    : `+ ${detailLabels[field]}`}
                </span>
                {value[field] && <small>{value[field]}</small>}
              </button>
            ))}
          </div>
        </div>
      ) : stage === "envelope" ? (
        <>
          <h2 className="fc-envelope-title">Pick your envelope</h2>
          <FigmaEnvelope event={value} variant="picker" />
          <div className="fc-options-scroll">
            <BlockPalette
              colors={eventColors}
              value={value.envelopeColor ?? "neutral"}
              onChange={(envelopeColor) =>
                onChange({ ...value, envelopeColor })
              }
              label="Envelope color"
            />
            <button
              type="button"
              className="fc-envelope-choice"
              aria-pressed="true"
              aria-label="Classic envelope"
            >
              <FigmaAsset asset={assets["567-1946"].imgEnvelopeClosed} />
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="fc-main-preview" aria-label="Live invitation preview">
            <EventBlockCard event={value} />
          </div>
          <div
            className="fc-options-scroll"
            aria-label={
              stage === "paper" ? "Paper options" : "Type and layout options"
            }
          >
            {stage === "paper" ? (
              <>
                <BlockPalette
                  colors={eventColors}
                  value={value.color}
                  onChange={(color) => onChange({ ...value, color })}
                  label="Paper color"
                />
                <MaterialChoices value={value} onChange={onChange} />
              </>
            ) : (
              <>
                <TypeChoices value={value} onChange={onChange} />
                <div
                  className="fc-layouts"
                  role="group"
                  aria-label="Invitation layout"
                >
                  {(["left", "center", "right"] as const).map((layout) => (
                    <button
                      type="button"
                      key={layout}
                      aria-label={`${layout} layout`}
                      aria-pressed={(value.layout ?? "left") === layout}
                      onClick={() => onChange({ ...value, layout })}
                    >
                      {layout === "center" ? (
                        <FigmaAsset asset={assets["550-11119"].imgGroup27} />
                      ) : (
                        <span className="fc-layout-shapes" data-layout={layout}>
                          <i />
                          <i />
                          <i />
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </>
      )}
      {error && (
        <p className="fc-error" role="alert">
          {error}
        </p>
      )}
      <footer className="fc-stage-footer">
        <FigmaButton type="submit" primary={stage === "basic"}>
          {stage === "basic" ? "Create event" : "Next"}
        </FigmaButton>
      </footer>
    </form>
  );
}

export function FigmaExtrasScene({
  event,
  blocks,
  onAdd,
  onEditBlock,
  onEditEvent,
  onBack,
  onContinue,
  onPreview,
  undo,
  onUndo,
}: {
  event: EventBlock;
  blocks: ArtifactBlock[];
  onAdd: () => void;
  onEditBlock: (block: ArtifactBlock) => void;
  onEditEvent: () => void;
  onBack: () => void;
  onContinue: () => void;
  onPreview: () => void;
  undo: boolean;
  onUndo: () => void;
}) {
  return (
    <div className="fc-extras">
      <header className="fc-extras-nav">
        <button type="button" aria-label="Back to envelope" onClick={onBack}>
          <ArrowLeft size={24} />
        </button>
        <FigmaButton primary onClick={onContinue}>
          Save invite
        </FigmaButton>
      </header>
      {blocks.length > 0 && <h1 className="sr-only">Your invitation extras</h1>}
      {!blocks.length && (
        <h1 className="fc-extras-title">
          Add more to your
          <br />
          invite envelope
        </h1>
      )}
      <div className="fc-collage" data-count={Math.min(blocks.length, 3)}>
        <button
          className="fc-add-extra"
          type="button"
          aria-label={blocks.length >= 16 ? "Maximum 16 extras" : "Add a block"}
          disabled={blocks.length >= 16}
          aria-haspopup="dialog"
          onClick={onAdd}
        >
          <FigmaAsset asset={assets["564-14805"].imgGroup19} />
        </button>
        {blocks.map((block, index) => (
          <div className="fc-collage-item" data-position={index} key={block.id}>
            <BlockStack
              blocks={[block]}
              audience="everyone"
              onEdit={onEditBlock}
            />
            <span className="sr-only">Item {index + 1}</span>
          </div>
        ))}
      </div>
      <FigmaEnvelope event={event} onEdit={onEditEvent} />
      <footer className="fc-extras-footer">
        <button type="button" onClick={onPreview}>
          <Eye size={20} />
          Preview
        </button>
        {!blocks.length && <span>Extras are optional</span>}
        {undo && (
          <button type="button" onClick={onUndo}>
            Undo remove
          </button>
        )}
      </footer>
    </div>
  );
}
