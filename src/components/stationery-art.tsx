import { inks, type Mark } from "@/lib/stationery";
import "./host-stationery.css";

export function StationeryMarks({ marks }: { marks: readonly Mark[] }) {
  return (
    <div className="stationery-marks" aria-hidden="true">
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none">
        {marks.map((mark, i) => {
          if (mark.kind !== "stroke") return null;
          const [x, y] = mark.points[0];
          const d =
            mark.points.length === 1
              ? `M ${x} ${y} l 0.01 0`
              : `M ${mark.points.map((point) => point.join(" ")).join(" L ")}`;
          return (
            <path
              key={i}
              d={d}
              stroke={inks[mark.ink]}
              strokeWidth={mark.weight === "pencil" ? 1.4 : 2.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              fill="none"
            />
          );
        })}
      </svg>
    </div>
  );
}
