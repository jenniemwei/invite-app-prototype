"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  PrototypeArt,
  TillThenPrototype,
  type PrototypeRole,
  type PrototypeScreen,
  type PrototypeStart,
} from "./till-then-prototype";
import { RotateCcw } from "lucide-react";

const deviceWidth = 422; // 402pt display plus the decorative bezel.
const deviceHeight = 894; // 874pt display plus the decorative bezel.

const firstScreen: PrototypeStart = { role: "host", screen: "updates" };
const flows = [
  {
    name: "Host updates",
    note: "Start from Maya’s home.",
    start: firstScreen,
    screens: ["updates", "event", "conflict"],
  },
  {
    name: "Create an invite",
    note: "Write a note and preview it.",
    start: { role: "host", screen: "create" },
    screens: ["create", "preview", "sent"],
  },
  {
    name: "Open the invite",
    note: "Lift the flap to reveal the card.",
    start: { role: "guest", screen: "entry" },
    screens: ["entry"],
  },
  {
    name: "Reply to the invite",
    note: "RSVP and add a voice note.",
    start: { role: "guest", screen: "invite" },
    screens: ["invite", "respond", "voice"],
  },
  {
    name: "After the RSVP",
    note: "Save the date or see what guests are bringing.",
    start: { role: "guest", screen: "confirmed", accepted: true },
    screens: ["confirmed", "bringing"],
  },
  {
    name: "Open a guest reply",
    note: "Open Jo’s envelope and hear their note.",
    start: { role: "host", screen: "envelope" },
    screens: ["envelope", "reply"],
  },
  {
    name: "Change a reply",
    note: "Return to an accepted invite and edit it.",
    start: { role: "guest", screen: "change", accepted: true },
    screens: ["change"],
  },
] satisfies {
  name: string;
  note: string;
  start: PrototypeStart;
  screens: PrototypeScreen[];
}[];

function InvitationApp({ children }: { children: ReactNode }) {
  return (
    <div data-invitation-app>
      <div id="app-viewport" className="app-viewport">
        {children}
      </div>
      <div id="invitation-overlays" />
    </div>
  );
}

export function PreviewShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/" || pathname.startsWith("/demo/")) return <>{children}</>;
  if (pathname.startsWith("/i/"))
    return <InvitationApp>{children}</InvitationApp>;
  return <PreviewChrome>{children}</PreviewChrome>;
}

function PreviewChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const envelope = pathname === "/envelope";
  const effects = pathname === "/effects" || envelope;
  const tillThen = pathname === "/prototype";
  const [role, setRole] = useState<PrototypeRole>("host");
  const [start, setStart] = useState(firstScreen);
  const [run, setRun] = useState(0);
  const [screen, setScreen] = useState<PrototypeScreen>(firstScreen.screen);
  function jumpTo(next: PrototypeStart) {
    setStart(next);
    setRole(next.role);
    setScreen(next.screen);
    setRun((value) => value + 1);
  }

  const stage = useRef<HTMLDivElement>(null);
  const fit = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (!tillThen || !stage.current || !fit.current) return;
    const measure = () => {
      if (!stage.current || !fit.current) return;
      const styles = getComputedStyle(stage.current);
      const railWidth =
        parseFloat(styles.getPropertyValue("--till-rail-space")) || 0;
      const width =
        stage.current.clientWidth -
        railWidth -
        parseFloat(styles.paddingLeft) -
        parseFloat(styles.paddingRight);
      const availableHeight =
        window.innerHeight -
        (fit.current.getBoundingClientRect().top + window.scrollY) -
        parseFloat(styles.paddingBottom);
      const height =
        railWidth === 0 ? Math.max(availableHeight, 490) : availableHeight;
      setScale(
        Math.max(0.1, Math.min(1, width / deviceWidth, height / deviceHeight)),
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(stage.current);
    const toolbar = stage.current.previousElementSibling;
    if (toolbar) observer.observe(toolbar);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [tillThen]);
  const context = role === "guest" ? "Guest invitation" : "Host app";

  return (
    <div
      className="preview-shell"
      data-preview={tillThen ? "phone" : "desktop"}
      data-till-preview={tillThen}
    >
      <div className="preview-toolbar" aria-label="Prototype controls">
        <div className="preview-title">
          <span className="preview-dot" aria-hidden="true" />
          <span>Prototype preview</span>
          <nav className="prototype-tabs" aria-label="Prototype pages">
            <Link href="/">All flows</Link>
            <Link
              href="/host"
              aria-current={!effects && !tillThen ? "page" : undefined}
            >
              Invitation app
            </Link>
            <Link
              href="/prototype"
              aria-current={tillThen ? "page" : undefined}
            >
              Till then phone demo
            </Link>
            <Link href="/envelope" aria-current={envelope ? "page" : undefined}>
              Envelope playground
            </Link>
          </nav>
        </div>
        {tillThen && (
          <div
            className="preview-switch"
            role="group"
            aria-label="Prototype role"
          >
            <button
              type="button"
              aria-pressed={role === "host"}
              onClick={() => setRole("host")}
            >
              Host
            </button>
            <button
              type="button"
              aria-pressed={role === "guest"}
              onClick={() => setRole("guest")}
            >
              Guest
            </button>
          </div>
        )}
      </div>
      {effects ? (
        <main id="main" className="app-viewport effects-viewport">
          {children}
        </main>
      ) : tillThen ? (
        <div className="preview-stage" ref={stage}>
          <div className="preview-caption" aria-live="polite">
            <strong>{context} preview</strong>
            <span>iPhone 17 · 402 × 874 pt</span>
          </div>
          <div className="preview-workbench">
            <nav className="till-flow-timeline" aria-label="Demo flows">
              <div className="till-flow-header">
                <h2>Flow timeline</h2>
                <button type="button" onClick={() => jumpTo(firstScreen)}>
                  <RotateCcw size={14} aria-hidden="true" />
                  Restart demo
                </button>
              </div>
              <ol>
                {flows.map((flow) => (
                  <li key={flow.name}>
                    <button
                      type="button"
                      aria-current={
                        flow.screens.some((step) => step === screen)
                          ? "step"
                          : undefined
                      }
                      onClick={() => jumpTo(flow.start)}
                    >
                      <strong>{flow.name}</strong>
                      <span>{flow.note}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
            <div
              className="device-fit"
              ref={fit}
              style={
                {
                  "--device-width": `${deviceWidth}px`,
                  "--device-height": `${deviceHeight}px`,
                  "--device-scale": scale,
                } as CSSProperties
              }
            >
              <div className="device-frame">
                <div className="device-status" aria-hidden="true">
                  <span>9:41</span>
                  <span className="device-signals">
                    <PrototypeArt name="status-light" />
                    <PrototypeArt name="status-dark" />
                  </span>
                </div>
                <div id="app-viewport" className="app-viewport">
                  <TillThenPrototype
                    key={run}
                    role={role}
                    start={start}
                    onScreenChange={setScreen}
                  />
                </div>
                <div className="device-home" aria-hidden="true">
                  <span />
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <InvitationApp>{children}</InvitationApp>
      )}
    </div>
  );
}
