"use client";

import Image from "next/image";
import { useState } from "react";
import { demoEvent, type EventBlock } from "@/lib/demo-invitation";
import { BlockPalette, BlockSizeChoices } from "./demo-block-controls";
import { eventColors } from "@/lib/demo-block-styles";
import "./minimal-invite-editor.css";

type Appearance = Pick<
  EventBlock,
  "color" | "size" | "paper" | "typeface" | "layout"
> &
  Partial<Pick<EventBlock, "title" | "date" | "location" | "photo">>;
type Tool = "layout" | "paper" | "type";
const materials = ["plain", "punched", "lined", "torn"] as const;
const typefaces = ["elegant", "bold", "handwritten"] as const;
export function AppearanceTools<T extends Appearance>({
  value,
  onChange,
  note = false,
  inline = false,
}: {
  value: T;
  onChange: (value: T) => void;
  note?: boolean;
  inline?: boolean;
}) {
  const [tool, setTool] = useState<Tool | null>(inline ? "layout" : null);
  const titles = {
    layout: "Layout options",
    paper: "Paper options",
    type: "Text options",
  };
  const tools: Tool[] = note
    ? ["paper", "type", "layout"]
    : ["paper", "layout", "type"];
  return (
    <div className="ps-minimal-customization" data-inline={inline || undefined}>
      {inline && (
        <BlockPalette
          colors={eventColors}
          value={value.color}
          onChange={(color) => onChange({ ...value, color })}
        />
      )}
      {tool && (
        <section
          className="ps-context-sheet"
          aria-label={titles[tool]}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !inline) {
              event.stopPropagation();
              setTool(null);
            }
          }}
        >
          {!inline && (
            <header>
              <span>{titles[tool]}</span>
              <button
                type="button"
                aria-label="Close options"
                onClick={() => setTool(null)}
              >
                ×
              </button>
            </header>
          )}
          {tool === "paper" && (
            <>
              <div
                className="ps-material-options"
                role="group"
                aria-label="Paper material"
              >
                {materials.map((paper) => (
                  <button
                    type="button"
                    key={paper}
                    aria-label={`${paper} paper`}
                    aria-pressed={(value.paper ?? "plain") === paper}
                    onClick={() => onChange({ ...value, paper })}
                  >
                    {paper === "plain" ? (
                      <span className="ps-plain-sample" />
                    ) : (
                      <Image
                        src={`/editor/${paper}.png`}
                        width={126}
                        height={106}
                        alt=""
                        unoptimized
                        loading="eager"
                      />
                    )}
                  </button>
                ))}
              </div>
              {!inline && (
                <BlockPalette
                  colors={note ? ["sage", ...eventColors] : eventColors}
                  value={value.color}
                  onChange={(color) => onChange({ ...value, color })}
                />
              )}
            </>
          )}
          {tool === "type" && (
            <div
              className="ps-type-options"
              role="group"
              aria-label="Type style"
            >
              {typefaces.map((typeface) => (
                <button
                  type="button"
                  key={typeface}
                  data-typeface={typeface}
                  aria-label={`${typeface} type`}
                  aria-pressed={(value.typeface ?? "elegant") === typeface}
                  onClick={() => onChange({ ...value, typeface })}
                >
                  Aa
                </button>
              ))}
            </div>
          )}
          {tool === "layout" && (
            <>
              {!note && (
                <div
                  className="ps-layout-options"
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
                      <span
                        className="ps-layout-miniature"
                        data-layout={layout}
                      >
                        <span className="ps-mini-title">
                          {value.title || demoEvent.title}
                        </span>
                        <span className="ps-mini-details">
                          <span>{value.date || demoEvent.date}</span>
                          <span>{value.location || demoEvent.location}</span>
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
              <BlockSizeChoices
                value={value.size}
                onChange={(size) => onChange({ ...value, size })}
              />
            </>
          )}
        </section>
      )}
      {(inline || !tool) && (
        <nav className="ps-editor-tools" aria-label="Customize invitation">
          {tools.map((item) => (
            <button
              type="button"
              key={item}
              aria-label={`Open ${item} options`}
              aria-expanded={tool === item}
              aria-pressed={tool === item}
              onClick={() => setTool(item)}
            >
              <Image
                src={`/editor/${item}.svg`}
                width={
                  item === "layout" ? 30 : item === "paper" ? 24.6663 : 27.27
                }
                height={item === "layout" ? 30 : 31.4}
                alt=""
                unoptimized
              />
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
