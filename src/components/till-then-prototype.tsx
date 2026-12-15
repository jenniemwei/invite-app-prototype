"use client";

import { PSLogo } from "./ps-logo";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  PhotoAttachment,
  AttachmentPreview,
  emptyAttachments,
  type GuestAttachments,
} from "./guest-attachments";
import { Button } from "./ui";
import {
  DrawingEditor,
  StationeryChoices,
  StationeryPreview,
} from "./stationery-editor";
import { initialStationery, type Stationery } from "@/lib/stationery";
import "./till-then-prototype.css";

export type PrototypeRole = "host" | "guest";
type HostScreen =
  | "updates"
  | "event"
  | "create"
  | "customize"
  | "choose-envelope"
  | "draw"
  | "select-guest"
  | "attach-photo"
  | "personalize"
  | "guest-preview"
  | "preview"
  | "sent"
  | "envelope"
  | "reply"
  | "conflict";
type GuestScreen =
  | "entry"
  | "invite"
  | "respond"
  | "voice"
  | "confirmed"
  | "bringing"
  | "change";
export type PrototypeScreen = HostScreen | GuestScreen;

type Reply = "yes" | "maybe" | "no";
const labels: Record<Reply, string> = {
  yes: "I’m coming",
  maybe: "I’m not sure yet",
  no: "I can’t make it",
};
const sample = {
  title: "Maya’s housewarming",
  date: "Saturday, 6–9 pm",
  place: "Maya’s place · Brooklyn",
  guest: "Jo",
  note: "Come a little early and help me pick the first record? I’ll meet you downstairs.",
};
const transcript =
  "I’m so excited! Will your dog be there? I’d love to bring a toy.";

const artSize = {
  back: [11.775, 11.775],
  bookmark: [11.4167, 13.9167],
  calendar: [16.4167, 16.4167],
  check: [17.0083, 12.675],
  heart: [16.0833, 12.8989],
  pin: [14.75, 16.4167],
  play: [8.25, 10.5],
  "status-dark": [70, 16],
  "status-light": [70, 16],
} as const;

export function PrototypeArt({ name }: { name: keyof typeof artSize }) {
  const [width, height] = artSize[name];
  return (
    <Image
      src={`/till-then/${name}.svg`}
      width={width}
      height={height}
      alt=""
      unoptimized
    />
  );
}

function Action({
  children,
  onClick,
  secondary,
  quiet,
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  secondary?: boolean;
  quiet?: boolean;
  disabled?: boolean;
}) {
  return (
    <Button
      type="button"
      onClick={onClick}
      secondary={secondary || quiet}
      disabled={disabled}
      data-till-quiet={quiet || undefined}
    >
      {children}
    </Button>
  );
}

function Back({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="till-back" onClick={onClick}>
      <PrototypeArt name="back" />
      {label}
    </button>
  );
}

function EnvelopeOpening({
  to,
  from,
  title,
  reply = false,
  opened,
  onOpen,
  children,
  extraAction,
}: {
  to: string;
  from: string;
  title: string;
  reply?: boolean;
  opened: boolean;
  onOpen: () => void;
  children: ReactNode;
  extraAction?: ReactNode;
}) {
  const [opening, setOpening] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const duration = opened ? 360 : 620;
  const label = reply ? `Open ${from}’s reply` : "Open invite";

  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );

  function finish() {
    if (timer.current === null) return;
    clearTimeout(timer.current);
    timer.current = null;
    onOpen();
  }

  function open() {
    if (timer.current !== null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onOpen();
      return;
    }
    timer.current = setTimeout(finish, duration + 80);
    setOpening(true);
  }

  return (
    <>
      <button
        className={`till-envelope ${reply ? "till-reply-envelope" : ""}`}
        type="button"
        aria-label={
          reply ? `Open reply envelope from ${from}` : `Open envelope for ${to}`
        }
        aria-disabled={opening}
        data-opening={opening || undefined}
        style={{ animationDuration: `${duration}ms` }}
        onClick={open}
      >
        <span
          className="till-envelope-card"
          aria-hidden="true"
          onAnimationEnd={finish}
        >
          {!reply && (
            <Image
              src="/till-then/housewarming.png"
              width={264}
              height={70}
              alt=""
              unoptimized
            />
          )}
          <span>{title}</span>
        </span>
        <span className="till-envelope-pocket" aria-hidden="true" />
        <span className="till-envelope-flap" aria-hidden="true">
          <span className="till-stamp">
            <i>{reply ? from.charAt(0) : "T,"}</i>
            <small>{reply ? "REPLY" : "INVITE"}</small>
          </span>
        </span>
        <span className="till-address" aria-hidden="true">
          <i>For {to}</i>
          <small>From {from}</small>
        </span>
      </button>
      {children}
      <div className="till-bottom">
        <Action onClick={open} disabled={opening}>
          {label}
        </Action>
        {extraAction}
      </div>
    </>
  );
}

function EventCard({ event }: { event: typeof sample }) {
  return (
    <article className="till-event-card">
      <Image
        className="till-photo"
        src="/till-then/housewarming.png"
        width={346}
        height={110}
        alt="Pizza and flowers on a table by the window"
        unoptimized
        priority
      />
      <div>
        <h2>{event.title}</h2>
        <p>
          <PrototypeArt name="calendar" />
          {event.date}
        </p>
        <p>
          <PrototypeArt name="pin" />
          {event.place}
        </p>
      </div>
    </article>
  );
}

function Note({ label, children }: { label: string; children: ReactNode }) {
  return (
    <aside className="till-note">
      <small>{label}</small>
      <p>{children}</p>
    </aside>
  );
}

function sampleCalendar() {
  const start = new Date();
  start.setDate(start.getDate() + ((6 - start.getDay() + 7) % 7 || 7));
  start.setHours(18, 0, 0, 0);
  const end = new Date(+start + 3 * 60 * 60 * 1000);
  const stamp = (date: Date) =>
    date
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const escape = (value: string) =>
    value.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
  return {
    google(event: typeof sample) {
      return (
        "https://calendar.google.com/calendar/render?" +
        new URLSearchParams({
          action: "TEMPLATE",
          text: event.title,
          dates: `${stamp(start)}/${stamp(end)}`,
          location: event.place,
        })
      );
    },
    apple(event: typeof sample) {
      return (
        "data:text/calendar;charset=utf-8," +
        encodeURIComponent(
          [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//Till then//Phone prototype//EN",
            "BEGIN:VEVENT",
            `UID:${stamp(start)}-housewarming@till-then.local`,
            `DTSTAMP:${stamp(new Date())}`,
            `DTSTART:${stamp(start)}`,
            `DTEND:${stamp(end)}`,
            `SUMMARY:${escape(event.title)}`,
            `LOCATION:${escape(event.place)}`,
            "END:VEVENT",
            "END:VCALENDAR",
            "",
          ].join("\r\n"),
        )
      );
    },
  };
}

export type PrototypeStart =
  | { role: "host"; screen: HostScreen }
  | { role: "guest"; screen: GuestScreen; accepted?: boolean };

export function TillThenPrototype({
  role,
  start,
  onScreenChange,
  customization = false,
  hideSetup = false,
}: {
  role: PrototypeRole;
  customization?: boolean;
  hideSetup?: boolean;
  start: PrototypeStart;
  onScreenChange: (screen: PrototypeScreen) => void;
}) {
  const [host, setHost] = useState<HostScreen>(
    start.role === "host" ? start.screen : "updates",
  );
  const [guest, setGuest] = useState<GuestScreen>(
    start.role === "guest" ? start.screen : "entry",
  );
  const [openedInvite, setOpenedInvite] = useState(false);
  const [openedReply, setOpenedReply] = useState(false);
  const [event, setEvent] = useState(sample);
  const [draft, setDraft] = useState(sample);
  const [guestNames, setGuestNames] = useState(["Jo", "Sam", "Alex"]);
  const [sentGuests, setSentGuests] = useState<string[]>([]);
  const [newGuest, setNewGuest] = useState("");
  const [guestError, setGuestError] = useState("");
  const [guestNotes, setGuestNotes] = useState<Record<string, string>>({
    [sample.guest]: sample.note,
  });
  const [guestAttachments, setGuestAttachments] = useState<
    Record<string, GuestAttachments>
  >({});
  const attachments = guestAttachments[draft.guest] || emptyAttachments;
  const attachmentProps = {
    value: attachments,
    guest: draft.guest || "your guest",
    onChange: (change: Partial<GuestAttachments>) =>
      setGuestAttachments((all) => ({
        ...all,
        [draft.guest]: { ...(all[draft.guest] || emptyAttachments), ...change },
      })),
  };
  const [design, setDesign] = useState<Stationery>(initialStationery);
  const stationery = {
    design,
    update: setDesign,
    title: draft.title,
    date: draft.date,
    location: draft.place,
  };
  const [reply, setReply] = useState<Reply | null>(
    start.role === "guest" && start.accepted ? "yes" : null,
  );
  const [choice, setChoice] = useState<Reply>("yes");
  const [voice, setVoice] = useState(true);
  const [note, setNote] = useState("");
  const [privateNote, setPrivateNote] = useState("");
  const [updated, setUpdated] = useState(false);
  const [seen, setSeen] = useState(false);
  const [hearted, setHearted] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirmation, setConfirmation] = useState<"text" | "email" | null>(
    null,
  );
  const [calendar, setCalendar] = useState(() => sampleCalendar());
  const [playing, setPlaying] = useState(false);
  const screenRef = useRef<HTMLElement>(null);
  const calendarRef = useRef<HTMLDialogElement>(null);
  const calendarTrigger = useRef<HTMLElement | null>(null);

  // The demo step rail can navigate without discarding the invitation draft.
  const [previousStart, setPreviousStart] = useState(start);
  if (start !== previousStart) {
    setPreviousStart(start);
    if (start.role === "host") setHost(start.screen);
    else setGuest(start.screen);
  }

  const screen = role === "host" ? host : guest;

  useEffect(() => {
    onScreenChange(screen);
    screenRef.current
      ?.closest(".ps-host-screen, #app-viewport")
      ?.scrollTo(0, 0);
    screenRef.current?.focus({ preventScroll: true });
    return () => window.speechSynthesis?.cancel();
  }, [role, screen, onScreenChange]);

  const name = event.guest;
  const hostStatus = reply ?? "yes";
  const hostLabel =
    hostStatus === "yes"
      ? "Coming"
      : hostStatus === "maybe"
        ? "Unsure"
        : "Can’t make it";
  const entry = role === "guest" && guest === "entry";
  const sheet = entry && !reply;
  const isHome = role === "host" && host === "updates";

  function playSample() {
    if (!window.speechSynthesis) return;
    if (playing) {
      window.speechSynthesis.cancel();
      setPlaying(false);
      return;
    }
    const message = new SpeechSynthesisUtterance(transcript);
    message.onend = message.onerror = () => setPlaying(false);
    setPlaying(true);
    window.speechSynthesis.speak(message);
  }

  function saveReply(withVoice: boolean, change = false) {
    setReply(choice);
    setVoice(withVoice);
    setPrivateNote(note.trim());
    setSeen(false);
    setUpdated(change);
    setGuest("confirmed");
  }

  function startChange() {
    setChoice(reply ?? "yes");
    setNote(privateNote);
    setGuest("change");
  }

  function selectGuest(guest: string) {
    setDraft((d) => ({ ...d, guest, note: guestNotes[guest] || "" }));
    setHost("personalize");
  }

  function sendInvite() {
    if (customization)
      setSentGuests((guests) =>
        guests.includes(draft.guest) ? guests : [...guests, draft.guest],
      );
    setOpenedInvite(false);
    setOpenedReply(false);
    setEvent(draft);
    setReply(null);
    setVoice(false);
    setPrivateNote("");
    setNote("");
    setSeen(false);
    setHearted(false);
    setSaved(false);
    setConfirmation(null);
    setGuest("entry");
    setHost("sent");
  }

  function showCalendar() {
    calendarTrigger.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setCalendar(sampleCalendar());
    calendarRef.current?.show();
  }

  function choices(entryChoices = false) {
    return (
      <div className={entryChoices ? "till-invite-choices" : "till-actions"}>
        {(Object.keys(labels) as Reply[]).map((value) => (
          <Action
            key={value}
            secondary={entryChoices ? value !== "yes" : choice !== value}
            onClick={() => {
              setChoice(value);
              if (entryChoices) {
                setNote("");
                setGuest("respond");
              }
            }}
          >
            {labels[value]}
          </Action>
        ))}
      </div>
    );
  }

  function hostScreen() {
    switch (host) {
      case "updates":
        return (
          <>
            <div className="till-wordmark"><PSLogo /></div>
            <h1>Updates</h1>
            <div className="till-rows">
              {!seen && (voice || reply) && (
                <button onClick={() => setHost("envelope")}>
                  {name} {voice ? "sent a voice note" : "replied"}
                </button>
              )}
              <button onClick={() => setHost("conflict")}>
                Alex may be running late
              </button>
            </div>
            <div className="till-event-shortcut">
              <Action quiet onClick={() => setHost("event")}>
                {event.title} →
              </Action>
            </div>
            <div className="till-new-event" data-till-new-event>
              <Action
                onClick={() => {
                  setDraft(event);
                  setHost("create");
                }}
              >
                + New event
              </Action>
            </div>
          </>
        );
      case "event":
        return (
          <>
            <Back label="Updates" onClick={() => setHost("updates")} />
            <h1>{event.title}</h1>
            <small className="till-kicker">{event.date}</small>
            <EventCard event={event} />
            <h2 className="till-replies">Replies</h2>
            <p className="till-counts">
              ● Coming{" "}
              {5 + Number(hostStatus === "yes" && Boolean(voice || reply))}　
              Unsure {1 + Number(hostStatus === "maybe")}　 Awaiting reply{" "}
              {voice || reply ? 1 : 2}
            </p>
            <div className="till-rows">
              <button
                onClick={() =>
                  voice || reply ? setHost("envelope") : setHost("preview")
                }
              >
                {name}
                <small>
                  {voice || reply
                    ? `${hostLabel}${voice ? " · Voice reply" : ""}`
                    : "Awaiting reply"}
                </small>
              </button>
              <button onClick={() => setHost("conflict")}>
                Alex<small>Unsure</small>
              </button>
            </div>
            <div className="till-bottom">
              <Action
                secondary
                onClick={() => {
                  setDraft(
                    customization ? { ...draft, guest: "", note: "" } : event,
                  );
                  setHost(customization ? "select-guest" : "create");
                }}
              >
                Invite a guest
              </Action>
            </div>
          </>
        );
      case "create":
        return (
          <>
            <Back
              label={customization ? "Template" : "Updates"}
              onClick={() => setHost(customization ? "customize" : "updates")}
            />
            <h1>{customization ? "Make the invitation" : "New invite"}</h1>
            {customization && (
              <p className="till-muted">
                Start with the invitation everyone will receive. You’ll add a
                personal P.S. for each guest next.
              </p>
            )}
            <form
              id="till-invite-form"
              className="till-fields"
              onSubmit={(e) => {
                e.preventDefault();
                setHost(customization ? "customize" : "preview");
              }}
            >
              {(
                [
                  ["title", "Event name"],
                  ["date", "Date and time"],
                  ["place", "Location"],
                  ["guest", "Invite to"],
                  ["note", "Personal note (optional)"],
                ] as const
              )
                .filter(
                  ([key]) =>
                    !customization || (key !== "guest" && key !== "note"),
                )
                .map(([key, label]) => (
                  <label className="till-field" key={key}>
                    <small>{label}</small>
                    {key === "note" ? (
                      <textarea
                        value={draft.note}
                        rows={2}
                        maxLength={500}
                        onChange={(e) =>
                          setDraft({ ...draft, note: e.target.value })
                        }
                      />
                    ) : (
                      <input
                        required
                        maxLength={key === "guest" ? 35 : 100}
                        value={draft[key]}
                        onChange={(e) =>
                          setDraft({ ...draft, [key]: e.target.value })
                        }
                      />
                    )}
                  </label>
                ))}
            </form>
            <div className="till-bottom">
              <Button form="till-invite-form">
                {customization
                  ? "Choose a template"
                  : `Preview ${draft.guest || "guest"}’s invite`}
              </Button>
            </div>
          </>
        );
      case "customize":
        return (
          <>
            <Back label="Event details" onClick={() => setHost("create")} />
            <h1>Choose a template</h1>
            <StationeryChoices {...stationery} step="Template" />
            <div className="till-bottom">
              <Action onClick={() => setHost("choose-envelope")}>
                Continue to envelope
              </Action>
            </div>
          </>
        );
      case "choose-envelope":
        return (
          <>
            <Back label="Template" onClick={() => setHost("customize")} />
            <h1>Choose an envelope</h1>
            <StationeryChoices {...stationery} step="Envelope" />
            <div className="till-bottom">
              <Action onClick={() => setHost("draw")}>
                Continue to drawing
              </Action>
            </div>
          </>
        );
      case "draw":
        return (
          <>
            {!hideSetup && <Back label="Envelope" onClick={() => setHost("choose-envelope")} />}
            <h1>Draw on anything</h1>
            <DrawingEditor {...stationery} illustrated />
            <div className="till-bottom">
              <Action onClick={() => setHost("preview")}>
                Continue to preview
              </Action>
            </div>
          </>
        );
      case "select-guest":
        return (
          <>
            <Back
              label="Shared invitation"
              onClick={() => setHost("preview")}
            />
            <h1>Who’s next?</h1>
            <p className="till-muted">
              Choose a guest, add their P.S., and send their invitation.
            </p>
            <div
              className="ps-guest-list"
              role="group"
              aria-label="Guests to invite"
            >
              {guestNames.map((guest) => (
                <button
                  type="button"
                  key={guest}
                  onClick={() => selectGuest(guest)}
                  aria-label={`Personalize for ${guest}`}
                >
                  <span>{guest}</span>
                  <small>
                    {sentGuests.includes(guest)
                      ? "Sent · view or edit"
                      : guestNotes[guest]
                        ? "P.S. drafted"
                        : "Not sent"}
                  </small>
                </button>
              ))}
            </div>
            <form
              className="till-fields"
              onSubmit={(e) => {
                e.preventDefault();
                const name = newGuest.trim();
                if (!name) {
                  setGuestError("Enter a guest’s name.");
                  return;
                }
                const existing = guestNames.find(
                  (g) => g.toLowerCase() === name.toLowerCase(),
                );
                if (!existing) setGuestNames((names) => [...names, name]);
                setNewGuest("");
                setGuestError("");
                selectGuest(existing || name);
              }}
            >
              <label className="till-field">
                <small>Add another guest</small>
                <input
                  value={newGuest}
                  maxLength={35}
                  required
                  onChange={(e) => {
                    setNewGuest(e.target.value);
                    setGuestError("");
                  }}
                  placeholder="Guest’s name"
                />
              </label>
              {guestError && <p role="alert">{guestError}</p>}
              <Button type="submit" secondary>
                Add guest
              </Button>
            </form>
          </>
        );
      case "personalize":
        return (
          <>
            <Back label="Guest list" onClick={() => setHost("select-guest")} />
            <h1>P.S. to {draft.guest.trim() || "your guest"}</h1>
            <p className="till-muted">
              The invitation stays the same. This little extra is just for{" "}
              {draft.guest.trim() || "this guest"}.
            </p>
            <form
              id="till-personal-form"
              className="till-fields"
              onSubmit={(e) => {
                e.preventDefault();
                if (draft.guest.trim()) setHost("attach-photo");
              }}
            >
              <label className="till-field">
                <small>
                  P.S. to {draft.guest.trim() || "your guest"} (optional)
                </small>
                <textarea
                  rows={5}
                  maxLength={500}
                  placeholder="A little something just for them…"
                  value={draft.note}
                  onChange={(e) => {
                    const note = e.target.value;
                    setDraft({ ...draft, note });
                    setGuestNotes((notes) => ({
                      ...notes,
                      [draft.guest]: note,
                    }));
                  }}
                />
              </label>
            </form>
            <div className="till-bottom">
              <Button form="till-personal-form">Continue to photo</Button>
            </div>
          </>
        );
      case "attach-photo":
        return (
          <>
            <Back
              label={`P.S. to ${draft.guest || "your guest"}`}
              onClick={() => setHost("personalize")}
            />
            <h1>A photo for {draft.guest || "your guest"}</h1>
            <PhotoAttachment key={draft.guest} {...attachmentProps} />
            <div className="till-bottom">
              <Action onClick={() => setHost(draft.guest.trim() ? "guest-preview" : "select-guest")}>
                {attachments.photo
                  ? "Preview invitation"
                  : "Skip photo"}
              </Action>
            </div>
          </>
        );
      case "guest-preview":
        return (
          <>
            <Back
              label="Photo"
              onClick={() => setHost("attach-photo")}
            />
            <h1>{draft.guest || "Your guest"}’s invitation</h1>
            <StationeryPreview {...stationery} />
            {draft.note ? (
              <Note label={`P.S. to ${draft.guest}`}>{draft.note}</Note>
            ) : (
              <p className="till-muted">No P.S. added for this guest.</p>
            )}
            <AttachmentPreview value={attachments} guest={draft.guest} />
            <p className="till-muted">
              Only {draft.guest || "this guest"} receives this version.
            </p>
            <div className="till-bottom">
              <Action
                onClick={() => {
                  if (draft.guest.trim()) sendInvite();
                  else setHost("personalize");
                }}
              >
                Send to {draft.guest || "guest"}
              </Action>
            </div>
          </>
        );
      case "preview":
        return (
          <>
            <Back
              label={customization ? "Drawing" : "Event"}
              onClick={() => setHost(customization ? "draw" : "create")}
            />
            {!customization && (
              <small className="till-kicker">Private preview</small>
            )}
            <h1>
              {customization
                ? "The shared invitation"
                : `${draft.guest}’s invite`}
            </h1>
            {customization && (
              <p className="till-muted">
                Your event details, design, and drawings go to everyone. Next,
                add a P.S. for each guest.
              </p>
            )}
            {customization ? (
              <StationeryPreview {...stationery} />
            ) : (
              <EventCard event={draft} />
            )}
            {!customization && draft.note && (
              <>
                <Note label={`Maya’s note to ${draft.guest}`}>
                  {draft.note}
                </Note>
                <p className="till-muted">
                  Only {draft.guest} will receive this personal note.
                </p>
              </>
            )}
            <div className="till-bottom">
              {customization ? (
                <Action onClick={() => setHost("select-guest")}>
                  Choose a guest
                </Action>
              ) : (
                <Action onClick={sendInvite}>Send to {draft.guest}</Action>
              )}
            </div>
          </>
        );
      case "sent":
        return (
          <>
            <div className="till-check">
              <PrototypeArt name="check" />
            </div>
            <h1>Invite sent to {name}</h1>
            <p>
              You’ll see {name}’s reply under {event.title}.
            </p>
            <div className="till-bottom">
              {customization && (
                <Action
                  onClick={() => {
                    setDraft((d) => ({ ...d, guest: "", note: "" }));
                    setHost("select-guest");
                  }}
                >
                  Choose the next guest
                </Action>
              )}
              <Action secondary onClick={() => setHost("event")}>
                Back to the event
              </Action>
            </div>
          </>
        );
      case "conflict":
        return (
          <>
            <small className="till-kicker">{event.title}</small>
            <h1>Alex may be late</h1>
            <p className="till-muted">Alex is unsure about arriving at 6 pm.</p>
            <Note label="Note from Alex">
              I might get there around 7 if my shift runs over.
            </Note>
            <div className="till-bottom">
              <Action secondary onClick={() => setHost("event")}>
                Back to event
              </Action>
            </div>
          </>
        );
      case "envelope":
        return (
          <>
            <Back label="Event" onClick={() => setHost("event")} />
            <div className="till-reply-intro">
              <small className="till-kicker">{event.title}</small>
              <h1>A reply from {name}</h1>
            </div>
            <EnvelopeOpening
              to="Maya"
              from={name}
              title={
                hostStatus === "yes"
                  ? "I’ll see you there!"
                  : labels[hostStatus]
              }
              reply
              opened={openedReply}
              onOpen={() => {
                setOpenedReply(true);
                setSeen(true);
                setHost("reply");
              }}
            >
              {voice && (
                <p className="till-center">
                  {name} sent a voice note with their reply.
                </p>
              )}
            </EnvelopeOpening>
          </>
        );
      case "reply":
        return (
          <>
            <Back
              label="Event"
              onClick={() => {
                setPlaying(false);
                setHost("event");
              }}
            />
            <article className="till-letter">
              <small className="till-kicker">{name} to Maya</small>
              <h1>
                {hostStatus === "yes"
                  ? "I’ll see you there!"
                  : labels[hostStatus]}
              </h1>
              {voice && (
                <>
                  <div className="till-audio">
                    <button
                      type="button"
                      aria-label={
                        playing
                          ? "Stop sample voice note"
                          : "Play sample voice note"
                      }
                      onClick={playSample}
                    >
                      {playing ? "■" : <PrototypeArt name="play" />}
                    </button>
                    <div className="till-wave" aria-hidden="true">
                      {[
                        8, 13, 19, 30, 22, 16, 22, 32, 23, 30, 19, 12, 19, 26,
                        12, 8, 12, 19, 12, 5, 7,
                      ].map((height, index) => (
                        <span key={index} style={{ height }} />
                      ))}
                    </div>
                    <small>0:12</small>
                  </div>
                  <small className="till-kicker">Transcript</small>
                  <p>{transcript}</p>
                </>
              )}
              {privateNote && <p>{privateNote}</p>}
            </article>
            <div className="till-reactions">
              <button
                aria-pressed={hearted}
                onClick={() => setHearted(!hearted)}
              >
                <PrototypeArt name="heart" />
                {hearted ? "Heart sent" : "Send a heart"}
              </button>
              <button aria-pressed={saved} onClick={() => setSaved(!saved)}>
                <PrototypeArt name="bookmark" />
                {saved ? "Note saved" : "Save note"}
              </button>
            </div>
          </>
        );
    }
  }

  function guestScreen() {
    switch (guest) {
      case "entry":
        return (
          <div className="till-entry-panel">
            {sheet && <span className="till-handle" aria-hidden="true" />}
            <PSLogo width={64} />
            <h1>{reply ? event.title : "An invite from Maya"}</h1>
            <EnvelopeOpening
              to={name}
              from="Maya"
              title={event.title}
              opened={openedInvite}
              onOpen={() => {
                setOpenedInvite(true);
                setGuest("invite");
              }}
              extraAction={
                reply && (
                  <Action quiet onClick={startChange}>
                    Change my reply
                  </Action>
                )
              }
            >
              <p className="till-center">
                {reply
                  ? `You replied: ${labels[reply]}.`
                  : event.note
                    ? "There’s a note for you inside."
                    : "Maya saved you a seat."}
              </p>
            </EnvelopeOpening>
          </div>
        );
      case "invite":
        return (
          <>
            <EventCard event={event} />
            {event.note && (
              <Note label={`A note for ${name}`}>{event.note}</Note>
            )}
            {reply ? (
              <>
                <p>You replied: {labels[reply]}.</p>
                <Action onClick={startChange}>Change my reply</Action>
                {reply === "yes" && (
                  <Action quiet onClick={() => setGuest("confirmed")}>
                    View confirmation
                  </Action>
                )}
              </>
            ) : (
              <>
                <h1>Can you make it?</h1>
                {choices(true)}
              </>
            )}
          </>
        );
      case "respond":
        return (
          <>
            <Back label="Invite" onClick={() => setGuest("invite")} />
            <small className="till-kicker">{event.title}</small>
            <h1>{labels[choice]}</h1>
            <p className="till-muted">
              Send your reply to Maya. You can include a voice note if you’d
              like.
            </p>
            <div className="till-actions">
              <Action secondary onClick={() => setGuest("voice")}>
                Add a voice note
              </Action>
              <Action onClick={() => saveReply(false)}>Send reply</Action>
            </div>
          </>
        );
      case "voice":
        return (
          <>
            <Back
              label="Reply"
              onClick={() => {
                setPlaying(false);
                setGuest("respond");
              }}
            />
            <small className="till-kicker">{event.title}</small>
            <h1>A note for Maya</h1>
            <article className="till-field">
              <small>Sample voice note · 0:12</small>
              <p>{transcript}</p>
              <Action secondary onClick={playSample}>
                {playing ? "Stop voice note" : "Play voice note"}
              </Action>
            </article>
            <p className="till-muted">Only Maya can hear your note.</p>
            <div className="till-bottom">
              <Action
                onClick={() => {
                  setPlaying(false);
                  saveReply(true);
                }}
              >
                Send reply and note
              </Action>
            </div>
          </>
        );
      case "change":
        return (
          <>
            <Back label="Invite" onClick={() => setGuest("invite")} />
            <small className="till-kicker">{event.title}</small>
            <h1>Change my reply</h1>
            <p className="till-muted">
              Your previous reply was “{labels[reply ?? "yes"]}.”
            </p>
            {choices()}
            <label className="till-field">
              <small>Add a note for Maya (optional)</small>
              <textarea
                rows={2}
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <p className="till-muted">Only Maya can see your note.</p>
            <div className="till-bottom">
              <Action onClick={() => saveReply(voice, true)}>Save reply</Action>
            </div>
          </>
        );
      case "confirmed":
        return (
          <>
            {(reply === "yes" || updated) && (
              <div className="till-check">
                <PrototypeArt name="check" />
              </div>
            )}
            <h1>
              {updated
                ? "Reply updated"
                : reply === "yes"
                  ? "You’re coming!"
                  : reply === "maybe"
                    ? "You’re not sure yet"
                    : "Reply sent to Maya"}
            </h1>
            <p>
              {updated
                ? "Maya can see your updated reply."
                : reply === "yes"
                  ? `Maya is counting you in for ${event.title}.`
                  : reply === "maybe"
                    ? "Maya can see that you’re unsure. You can change your reply from the invite."
                    : null}
            </p>
            <div className="till-field">
              <small>
                {updated || reply !== "yes" ? "Your reply" : event.title}
              </small>
              {updated || reply !== "yes"
                ? labels[reply ?? "yes"]
                : `${event.date} · ${event.place}`}
            </div>
            {privateNote && (
              <Note label="Your private note">{privateNote}</Note>
            )}
            {reply === "yes" && (
              <>
                {event.date === sample.date && (
                  <Action onClick={showCalendar}>Add to calendar</Action>
                )}
                <div className="till-field">
                  <small>Send me a confirmation</small>
                  <div className="till-confirmation">
                    <button
                      type="button"
                      onClick={() => setConfirmation("text")}
                    >
                      Text
                    </button>
                    <span>/</span>
                    <button
                      type="button"
                      onClick={() => setConfirmation("email")}
                    >
                      Email
                    </button>
                  </div>
                  {confirmation && (
                    <p role="status">
                      This demo previews {confirmation} confirmation.
                    </p>
                  )}
                </div>
                <p className="till-muted">
                  Keep this invite to see your reply or change it later.
                </p>
              </>
            )}
            <Action quiet onClick={() => setGuest("entry")}>
              Back to invite
            </Action>
            {reply === "yes" && (
              <Action secondary onClick={() => setGuest("bringing")}>
                See what guests are bringing
              </Action>
            )}
            <dialog
              ref={calendarRef}
              className="till-calendar-sheet"
              aria-labelledby="calendar-title"
              onClose={() => calendarTrigger.current?.focus()}
              onKeyDown={(e) => {
                if (e.key === "Escape") calendarRef.current?.close();
              }}
            >
              <span className="till-handle" aria-hidden="true" />
              <h2 id="calendar-title">Save to your calendar</h2>
              <p className="till-muted">
                {event.title} · {event.date}
              </p>
              <a
                className="button"
                href={calendar.google(event)}
                target="_blank"
                rel="noreferrer"
              >
                Add to Google Calendar
              </a>
              <a
                className="button secondary"
                download="housewarming.ics"
                href={calendar.apple(event)}
              >
                Add to Apple Calendar
              </a>
              <Action quiet onClick={() => calendarRef.current?.close()}>
                Done
              </Action>
            </dialog>
          </>
        );
      case "bringing":
        return (
          <>
            <small className="till-kicker">{event.title}</small>
            <h1>What I’m bringing</h1>
            <p className="till-muted">
              An optional note, photo, or drawing. Shared with the guests.
            </p>
            <div className="till-bringing">
              {[
                ["Alex", "Records"],
                ["Sam", "Brownies"],
                ["Tess", "Flowers"],
              ].map(([person, item]) => (
                <article key={person}>
                  <small>{person}</small>
                  <p>{item}</p>
                </article>
              ))}
            </div>
            <div className="till-bottom">
              <Action secondary onClick={() => setGuest("confirmed")}>
                Back to your reply
              </Action>
            </div>
          </>
        );
    }
  }

  return (
    <main
      key={`${role}:${screen}`}
      id="main"
      ref={screenRef}
      tabIndex={-1}
      className="till-screen"
      data-till-screen
      data-screen={screen}
      data-role={role}
      data-tone={sheet ? "dark" : isHome ? "home" : "paper"}
    >
      {role === "host" ? hostScreen() : guestScreen()}
    </main>
  );
}
