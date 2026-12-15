"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button, ErrorNotice } from "./ui";
import { InvitationCard } from "./invitation-card";
import { scrollToAppTop } from "@/lib/client";
import { formatDate, type Event, type GuestDetail } from "@/lib/domain";
import { StationeryMarks } from "./stationery-art";
import { ResponseForm } from "./response-form";
import { ResponseCompletion } from "./response-completion";
import {
  SwipeEnvelope,
  envelopeOpenMs,
  envelopeMailMs,
} from "./swipe-envelope";

type Step = "sealed" | "opening" | "contents" | "reply" | "mailing" | "end";

function CalendarDownload({ event }: { event: Event }) {
  const stamp = (date: string) =>
    new Date(date).toISOString().replace(/[-:]|\.\d{3}/g, "");
  const escape = (text: string) =>
    text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
  function download() {
    const file = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Till then//Invitations//EN",
      "BEGIN:VEVENT",
      `UID:${event.id}@tillthen`,
      `DTSTAMP:${stamp(event.createdAt)}`,
      `DTSTART:${stamp(event.startsAt)}`,
      `SUMMARY:${escape(event.title)}`,
      `LOCATION:${escape(event.location)}`,
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ].join("\r\n");
    const url = URL.createObjectURL(
      new Blob([file], { type: "text/calendar;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "invitation.ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <Button secondary onClick={download}>
      Download calendar file
    </Button>
  );
}

export function GuestExperience({ token }: { token: string }) {
  const [detail, setDetail] = useState<GuestDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [step, setStep] = useState<Step>("sealed");
  const [showNote, setShowNote] = useState(false);
  const heading = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const c = new AbortController();
    fetch(`/api/invitations/${token}`, { signal: c.signal, cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        setDetail(d);
        setStep(d.response.status === "unanswered" ? "sealed" : "end");
      })
      .catch((e) => {
        if (e.name !== "AbortError")
          setError(e.message || "Your invitation could not be loaded.");
      })
      .finally(() => {
        if (!c.signal.aborted) setLoading(false);
      });
    return () => c.abort();
  }, [token, retry]);

  useEffect(() => {
    if (step !== "opening" && step !== "mailing") return;
    const timer = setTimeout(
      () => setStep(step === "opening" ? "contents" : "end"),
      step === "opening" ? envelopeOpenMs : envelopeMailMs,
    );
    return () => clearTimeout(timer);
  }, [step]);

  useEffect(() => {
    if (loading || step === "opening" || step === "mailing") return;
    scrollToAppTop();
    heading.current?.focus({ preventScroll: true });
  }, [step, loading]);

  function animate(next: "opening" | "mailing") {
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    setStep(reduce ? (next === "opening" ? "contents" : "end") : next);
  }

  if (loading)
    return (
      <section className="guest-state" aria-live="polite">
        <LoaderCircle size={30} className="spin" aria-hidden="true" />
        <h1>Opening your invitation</h1>
      </section>
    );

  if (!detail)
    return (
      <section className="guest-state">
        <h1>We couldn’t open this invitation.</h1>
        <ErrorNotice message={error} />
        <p>Check the link with your host, or try again.</p>
        <Button
          secondary
          onClick={() => {
            setLoading(true);
            setError("");
            setRetry(retry + 1);
          }}
        >
          Try again
        </Button>
      </section>
    );

  const { event, invitation, response } = detail;
  const note = invitation.personalNote;
  const hasReply = response.status !== "unanswered";
  const plainInvitation = { ...invitation, personalNote: "" };

  return (
    <div
      className="guest-envelope-flow"
      data-step={step}
      ref={heading}
      tabIndex={-1}
    >
      {(step === "sealed" || step === "opening") && (
        <>
          <header>
            <h1>An invitation from {event.hostName}</h1>
            <p>For {invitation.guestName}</p>
          </header>
          <div className="guest-envelope-stage">
            <SwipeEnvelope
              opening={step === "opening"}
              stationery={event.stationery}
              onOpen={() => animate("opening")}
            >
              <div
                className={`guest-envelope-paper${event.stationery ? " stationery-guest-card" : ""}`}
                data-template={event.stationery?.template}
              >
                {event.stationery && (
                  <StationeryMarks marks={event.stationery.card} />
                )}
                <small>For {invitation.guestName}</small>
                <strong>{event.title}</strong>
                <span>{formatDate(event.startsAt, event.timeZone)}</span>
              </div>
            </SwipeEnvelope>
          </div>
          <div className="guest-envelope-actions">
            <Button
              disabled={step === "opening"}
              onClick={() => animate("opening")}
            >
              Open invitation
            </Button>
            <p>Swipe right or tap to open.</p>
            <Button secondary onClick={() => setStep("contents")}>
              Skip envelope
            </Button>
          </div>
        </>
      )}
      {step === "contents" && (
        <>
          {note && (
            <div
              className="guest-keepsake-switch"
              role="group"
              aria-label="Envelope contents"
            >
              <Button
                secondary
                aria-pressed={!showNote}
                onClick={() => setShowNote(false)}
              >
                Invitation
              </Button>
              <Button
                secondary
                aria-pressed={showNote}
                onClick={() => setShowNote(true)}
              >
                Personal note
              </Button>
            </div>
          )}
          <div
            className="guest-keepsake"
            onTouchStart={(e) => {
              const finger = e.touches[0];
              touch.current = { x: finger.clientX, y: finger.clientY };
            }}
            onTouchEnd={(e) => {
              const start = touch.current;
              touch.current = null;
              if (!note || !start) return;
              const end = e.changedTouches[0];
              const dx = end.clientX - start.x;
              if (
                Math.abs(dx) > 45 &&
                Math.abs(dx) > Math.abs(end.clientY - start.y)
              )
                setShowNote(dx < 0);
            }}
            onTouchCancel={() => {
              touch.current = null;
            }}
          >
            {showNote && note ? (
              <article className="invitation-card">
                <h1>A note for {invitation.guestName}</h1>
                <blockquote>{note}</blockquote>
                <p>From {event.hostName}</p>
              </article>
            ) : (
              <InvitationCard event={event} invitation={plainInvitation} />
            )}
          </div>
          <div className="guest-envelope-actions">
            <Button onClick={() => setStep("reply")}>
              {hasReply ? "Change reply" : "RSVP"}
            </Button>
          </div>
        </>
      )}
      {step === "reply" && (
        <>
          <Button secondary onClick={() => setStep("contents")}>
            Back to invitation
          </Button>
          <div className="env-return guest-return">
            <span>To {event.hostName}</span>
            <p>Your RSVP</p>
            <small>From {invitation.guestName}</small>
          </div>
          <ResponseForm
            detail={detail}
            token={token}
            onSaved={(updated) => {
              setDetail(updated);
              scrollToAppTop();
              animate("mailing");
            }}
          />
        </>
      )}
      {step === "mailing" && (
        <div className="guest-mailing">
          <div
            className="env-return guest-return"
            data-mailing="true"
            aria-hidden="true"
          >
            <span>To {event.hostName}</span>
            <p>Your RSVP</p>
            <small>From {invitation.guestName}</small>
          </div>
          <p role="status">Reply saved.</p>
        </div>
      )}
      {step === "end" && (
        <>
          <ResponseCompletion detail={detail} onEdit={() => setStep("reply")} />
          <div className="guest-envelope-actions">
            <CalendarDownload event={event} />
            <Button
              secondary
              onClick={() => {
                setShowNote(false);
                setStep("contents");
              }}
            >
              View invitation details
            </Button>
            <Button
              secondary
              onClick={() => {
                setShowNote(false);
                setStep("sealed");
              }}
            >
              Open envelope again
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
