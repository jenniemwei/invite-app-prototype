"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, ErrorNotice, Field } from "./ui";
import { DrawingEditor, StationeryChoices } from "./stationery-editor";
import { sampleEvent } from "@/lib/sample";
import { formatDate, localInput, type Event } from "@/lib/domain";
import { initialStationery } from "@/lib/stationery";
import { post } from "@/lib/client";

export function EventForm({
  step,
  onStepChange,
}: {
  step: number;
  onStepChange: (step: number) => void;
}) {
  const router = useRouter();
  const [values, setValues] = useState({
    title: "",
    hostName: "",
    description: "",
    location: "",
    startsAt: "",
    deadline: "",
    deadlineReason: "",
  });
  const [design, setDesign] = useState(initialStationery);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function set(key: keyof typeof values, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  function go(next: number) {
    onStepChange(next);
    setError("");
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (step === 0) {
      const start = Date.parse(values.startsAt);
      const deadline = values.deadline ? Date.parse(values.deadline) : start;
      const now = Date.now();
      if (!(start > now && deadline > now && deadline <= start)) {
        setError(
          "Choose a future event time and a reply deadline no later than the event.",
        );
        return;
      }
      if (
        ![values.title, values.hostName, values.location].every((v) => v.trim())
      ) {
        setError("Add an event name, your name, and a place.");
        return;
      }
    }
    if (step < 2) {
      go(step + 1);
      return;
    }

    setBusy(true);
    setError("");
    try {
      const event = await post<Event>("/api/events", {
        ...values,
        startsAt: new Date(values.startsAt).toISOString(),
        deadline: new Date(values.deadline || values.startsAt).toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        stationery: design,
      });
      router.replace(`/host/events/${event.id}`, { scroll: false });
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  function fill() {
    const sample = sampleEvent();
    setValues({
      ...sample,
      startsAt: localInput(new Date(sample.startsAt)),
      deadline: localInput(new Date(sample.deadline)),
    });
  }

  const date =
    step > 0 ? formatDate(new Date(values.startsAt).toISOString()) : "";
  const preview = {
    design,
    update: setDesign,
    title: values.title,
    date,
    location: values.location,
  };

  return (
    <form onSubmit={submit} className="form-stack stationery-wizard">
      {step === 0 && (
        <>
          <Field label="Event title">
            <input
              required
              maxLength={120}
              placeholder="Dinner at mine"
              value={values.title}
              onChange={(e) => set("title", e.target.value)}
            />
          </Field>
          <Field label="Date and time">
            <input
              required
              type="datetime-local"
              value={values.startsAt}
              onChange={(e) => set("startsAt", e.target.value)}
            />
          </Field>
          <Field label="Place">
            <input
              required
              maxLength={250}
              placeholder="An address or a place name"
              value={values.location}
              onChange={(e) => set("location", e.target.value)}
            />
          </Field>
          <Field label="Your name">
            <input
              required
              autoComplete="given-name"
              maxLength={80}
              placeholder="How your guests know you"
              value={values.hostName}
              onChange={(e) => set("hostName", e.target.value)}
            />
          </Field>
          <details className="stationery-event-options">
            <summary>More event details</summary>
            <Field label="About the event">
              <textarea
                maxLength={2000}
                rows={2}
                value={values.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </Field>
            <Field label="Reply by" hint="Defaults to the event start.">
              <input
                type="datetime-local"
                value={values.deadline}
                onChange={(e) => set("deadline", e.target.value)}
              />
            </Field>
            <Field label="Why you need a reply">
              <input
                maxLength={400}
                value={values.deadlineReason}
                onChange={(e) => set("deadlineReason", e.target.value)}
              />
            </Field>
          </details>
          <Button
            secondary
            type="button"
            className="stationery-sample-button"
            onClick={fill}
          >
            Fill with sample details
          </Button>
        </>
      )}
      {step === 1 && <StationeryChoices {...preview} />}
      {step === 2 && <DrawingEditor {...preview} />}
      <ErrorNotice message={error} />
      <div className="stationery-footer">
        {step > 0 && (
          <Button
            secondary
            type="button"
            disabled={busy}
            onClick={() => go(step - 1)}
          >
            Back
          </Button>
        )}
        <Button busy={busy}>
          {step === 0
            ? "Continue to customize"
            : step === 1
              ? "Continue to drawing"
              : "Create event"}
        </Button>
      </div>
    </form>
  );
}
