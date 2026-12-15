import "./opening-story-progress.css";

const stages = ["Open", "Overview", "Details", "RSVP"] as const;

export function OpeningStoryProgress({
  stage,
  progress = 0.5,
  opening = false,
}: {
  stage: 0 | 1 | 2 | 3;
  progress?: number;
  opening?: boolean;
}) {
  const fraction = Math.max(0, Math.min(1, progress));
  return (
    <div
      className="opening-story-progress"
      role="progressbar"
      aria-label="Invitation progress"
      aria-valuemin={0}
      aria-valuemax={stages.length}
      aria-valuenow={stage + fraction}
      aria-valuetext={`${stages[stage]}, step ${stage + 1} of ${stages.length}`}
      data-stage={stages[stage].toLowerCase()}
      data-opening={opening || undefined}
    >
      {stages.map((label, i) => (
        <span className="opening-story-track" key={label} aria-hidden="true">
          <span
            className="opening-story-fill"
            data-current={i === stage || undefined}
            style={{
              width: `${(i < stage ? 1 : i === stage ? fraction : 0) * 100}%`,
            }}
          />
        </span>
      ))}
    </div>
  );
}
