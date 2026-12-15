"use client";

import { PSLogo } from "./ps-logo";

import Link from "next/link";
import { LogoutButton } from "@/components/host-controls";

export function HostHeader({ local }: { local: boolean }) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link
          href="/host"
          aria-label="Invitations home"
          className="host-home-link"
        >
          <PSLogo width={64} />
        </Link>
        {!local && <LogoutButton />}
      </div>
    </header>
  );
}
