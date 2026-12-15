"use client";

import { useState } from "react";
import { RouteModal } from "@/components/route-modal";
import { EventForm } from "@/components/event-form";

const titles = ["Event details", "Customize", "Draw on anything"];

export function EventCreatorModal() {
  const [step, setStep] = useState(0);

  return (
    <RouteModal
      title={titles[step]}
      label="Create invitation"
      step={`${step + 1} of ${titles.length}`}
      closeHref="/host"
      closeLabel="Close invitation creator"
      returnFocusHref="/host/events/new"
    >
      <EventForm step={step} onStepChange={setStep} />
    </RouteModal>
  );
}
