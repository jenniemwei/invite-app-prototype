"use client";

import Image from "next/image";
import {
  blockColors,
  type BlockColor,
  type BlockSize,
} from "@/lib/demo-block-styles";

export function BlockPalette({
  colors,
  value,
  onChange,
  label = "Block color",
  compact = false,
}: {
  colors: readonly BlockColor[];
  value: BlockColor;
  onChange: (color: BlockColor) => void;
  label?: string;
  compact?: boolean;
}) {
  return (
    <div
      className="ps-block-palette"
      data-compact={compact || undefined}
      role="group"
      aria-label={label}
    >
      {colors.map((color) => (
        <button
          key={color}
          type="button"
          aria-label={blockColors[color].label}
          aria-pressed={value === color}
          onClick={() => onChange(color)}
        >
          <span style={{ background: blockColors[color].fill }} />
          {value === color && color === "peach" && (
            <Image
              src="/host-blocks/peach-selection.svg"
              width={30}
              height={30}
              alt=""
              unoptimized
            />
          )}
        </button>
      ))}
    </div>
  );
}

export function BlockSizeChoices({
  value,
  onChange,
}: {
  value: BlockSize;
  onChange: (size: BlockSize) => void;
}) {
  return (
    <div className="ps-block-size" role="group" aria-label="Block size">
      <button
        type="button"
        aria-pressed={value === "compact"}
        onClick={() => onChange("compact")}
      >
        Compact
      </button>
      <button
        type="button"
        aria-pressed={value === "expanded"}
        onClick={() => onChange("expanded")}
      >
        Expanded
      </button>
    </div>
  );
}
