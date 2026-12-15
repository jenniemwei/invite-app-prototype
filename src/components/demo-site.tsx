"use client";

import { PSLogo } from "./ps-logo";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useSyncExternalStore } from "react";
import { demoInvitationFragment, readInvitation } from "@/lib/demo-invitation";
import { DemoHost } from "./demo-host";
import { InvitationExperience } from "./invitation-experience";
import "./demo-site.css";

import { DemoSketch } from "./demo-art";

function Brand({
  title,
  showBack = false,
}: {
  title: string;
  showBack?: boolean;
}) {
  return (
    <header className="ps-brand">
      <Link href="/" className="ps-wordmark" aria-label="P.S. demo home">
        <PSLogo />
      </Link>
      <h1>{title}</h1>
      {showBack && (
        <Link className="ps-back" href="/" aria-label="Back to all flows">
          <ChevronLeft size={24} strokeWidth={1.5} aria-hidden="true" />
        </Link>
      )}
    </header>
  );
}
export function DemoHome() {
  return (
    <main id="main" className="ps-site ps-home">
      <Brand title="intentionally inefficient invitations" />
      <nav className="ps-flows" aria-label="Core flows">
        <Link className="ps-flow-link" href="/demo/open">
          <DemoSketch kind="open" />
          <span>open an invitation</span>
        </Link>
        <Link className="ps-flow-link" href="/demo/send">
          <DemoSketch kind="send" />
          <span>send an invitation</span>
        </Link>
      </nav>
    </main>
  );
}
function subscribeToHash(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}

function OpenDemo() {
  const hash = useSyncExternalStore(
    subscribeToHash,
    () => window.location.hash,
    () => "",
  );
  const invitation = readInvitation(hash);
  if (hash.startsWith(demoInvitationFragment) && !invitation) {
    return (
      <main className="ps-invalid-invite">
        This invitation link is incomplete. Ask the host for a fresh copy.
      </main>
    );
  }
  return (
    <InvitationExperience key={hash} invitation={invitation ?? undefined} />
  );
}

export function DemoFlow({ side }: { side: "open" | "send" }) {
  return (
    <div className="ps-site ps-flow-page">
      <Brand
        showBack
        title={side === "open" ? "open an invitation" : "send an invitation"}
      />
      {side === "open" ? <OpenDemo /> : <DemoHost />}
    </div>
  );
}
