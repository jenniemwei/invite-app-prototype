import Image from "next/image";
import type { EventBlock } from "@/lib/demo-invitation";
import type { Mark } from "@/lib/stationery";
import { EventBlockCard } from "./demo-block-cards";

const envelopes = {
  shared: { width: 330.578, height: 403.804 },
  personal: { width: 255.996, height: 312.702 },
  preview: { width: 275.183, height: 336.138 },
};

export function EnvelopeComposition({
  event,
  marks,
  variant,
  onEdit,
}: {
  event: EventBlock;
  marks: readonly Mark[];
  variant: keyof typeof envelopes;
  onEdit?: () => void;
}) {
  return (
    <div className="ps-envelope-composition" data-variant={variant}>
      <Image
        src={`/creation-flow/envelope-${variant}.png`}
        {...envelopes[variant]}
        alt=""
        unoptimized
        loading="eager"
      />
      <div className="ps-envelope-invitation">
        <EventBlockCard event={event} marks={marks} onClick={onEdit} />
      </div>
    </div>
  );
}

export function ExtraTile({
  kind,
  label,
  accessibleLabel,
  onClick,
}: {
  kind: "note" | "photo" | "extra";
  label: string;
  accessibleLabel?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="ps-extra-tile"
      data-kind={kind}
      aria-label={accessibleLabel ?? label}
      aria-haspopup="dialog"
      onClick={onClick}
    >
      <Image
        src={`/creation-flow/add-${kind === "note" ? "note" : "extra"}.svg`}
        width={26.3976}
        height={26.3977}
        alt=""
        unoptimized
        loading="eager"
      />
      <span>{label}</span>
    </button>
  );
}
