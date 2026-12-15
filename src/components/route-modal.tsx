"use client";

import {
  useEffect,
  useId,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { X } from "lucide-react";

const subscribe = () => () => {};
const getPortalRoot = () => document.getElementById("invitation-overlays");
const getServerRoot = () => null;

export function RouteModal({
  title,
  label,
  step,
  closeHref,
  closeLabel,
  returnFocusHref,
  wide = false,
  children,
}: {
  title: string;
  label?: string;
  step?: string;
  closeHref: string;
  closeLabel: string;
  returnFocusHref: string;
  wide?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const titleId = useId();
  const body = useRef<HTMLDivElement>(null);
  const root = useSyncExternalStore(subscribe, getPortalRoot, getServerRoot);
  const dialog = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);

  useEffect(() => {
    if (!root || !dialog.current) return;
    const viewport = document.getElementById("app-viewport");
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    const previousInert = viewport?.inert ?? false;
    document.body.style.overflow = "hidden";
    if (viewport) viewport.inert = true;
    dialog.current.focus({ preventScroll: true });
    body.current?.scrollTo({ top: 0, behavior: "instant" });
    return () => {
      document.body.style.overflow = previousOverflow;
      if (viewport) viewport.inert = previousInert;
      requestAnimationFrame(() => {
        // A route transition may have opened another modal; keep its focus.
        if (document.querySelector('[role="dialog"]')) return;
        if (previousFocus?.isConnected && previousFocus !== document.body) {
          previousFocus.focus({ preventScroll: true });
        } else {
          Array.from(document.querySelectorAll<HTMLAnchorElement>("a[href]"))
            .find((link) => link.getAttribute("href") === returnFocusHref)
            ?.focus({ preventScroll: true });
        }
      });
    };
  }, [root, pathname, returnFocusHref]);

  useEffect(() => {
    if (step === previousStep.current) return;
    previousStep.current = step;
    body.current?.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  if (!root) return null;
  const close = () => router.replace(closeHref, { scroll: false });

  return createPortal(
    <div
      className="route-modal-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        className={`route-modal ${wide ? "route-modal-wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        aria-labelledby={label ? undefined : titleId}
        tabIndex={-1}
        ref={dialog}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            close();
          }
          if (event.key !== "Tab") return;
          const controls = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>(
              'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]',
            ),
          ).filter((el) => el.getClientRects().length > 0);
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (
            event.shiftKey &&
            (document.activeElement === first ||
              document.activeElement === event.currentTarget ||
              document.activeElement === heading.current)
          ) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }}
      >
        <div className="route-modal-header">
          <h1 id={titleId} ref={heading} tabIndex={step ? -1 : undefined}>
            {title}
          </h1>
          {step && <span className="route-modal-step">{step}</span>}
          <button
            type="button"
            className="route-modal-close"
            aria-label={closeLabel}
            onClick={close}
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>
        <div className="route-modal-body" ref={body}>
          {children}
        </div>
      </div>
    </div>,
    root,
  );
}
