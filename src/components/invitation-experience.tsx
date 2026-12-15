"use client";
import { useEffect, useState } from "react";
import type { DemoInvitation } from "@/lib/demo-invitation";
import { replySteps, type ReplyStep } from "@/lib/demo-rsvp";
import { RsvpFlow } from "./rsvp-flow";
import { PaperOpeningExperience } from "./paper-opening-experience";
import "./invitation-experience.css";
type Step = ReplyStep | "sealed" | "opening" | "contents";
const steps = [
  { step: "sealed", title: "Open the envelope" },
  { step: "contents", title: "Explore the keepsakes" },
  { step: "reply", title: "Mail your RSVP" },
  { step: "end", title: "Keep the invitation" },
] as const;
export function InvitationExperience({
  invitation,
}: {
  invitation?: DemoInvitation;
}) {
  const [version, setVersion] = useState(0);
  const [step, setStep] = useState<Step>("sealed");
  useEffect(() => {
    if (step !== "opening") return;
    const timer = setTimeout(
      () => setStep("contents"),
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1150,
    );
    return () => clearTimeout(timer);
  }, [step]);
  const active =
    step === "opening"
      ? "sealed"
      : step !== "end" && replySteps.includes(step)
        ? "reply"
        : step;
  return (
    <div className="env-workbench" data-paper-opening>
      <nav className="env-timeline" aria-label="Envelope experience timeline">
        <ol>
          {steps.map((item) => (
            <li key={item.step}>
              <button
                aria-current={active === item.step ? "step" : undefined}
                onClick={() => setStep(item.step)}
              >
                <strong>{item.title}</strong>
              </button>
            </li>
          ))}
        </ol>
        <button
          className="env-reset"
          onClick={() => {
            setStep("sealed");
            setVersion((v) => v + 1);
          }}
        >
          Restart
        </button>
      </nav>
      <div className="env-phone">
        <div className="env-status" aria-hidden="true">
          <span>9:41</span>
          <span>••• ▰</span>
        </div>
        <main id="main" className="env-screen" data-step={step}>
          <div
            className="guest-opening-layer"
            hidden={!["sealed", "opening", "contents"].includes(step)}
          >
            <PaperOpeningExperience
              key={`opening-${version}`}
              step={step === "sealed" || step === "opening" ? step : "contents"}
              invitation={invitation}
              onOpen={() => setStep("opening")}
              onReply={() => setStep("reply")}
            />
          </div>
          <RsvpFlow
            key={`reply-${version}`}
            step={step}
            onStep={setStep}
            invitation={invitation}
            onInvitation={() => setStep("contents")}
          />
        </main>
        <div className="env-home" aria-hidden="true" />
      </div>
    </div>
  );
}
