import HostHome from "@/app/host/page";
import { RouteModal } from "@/components/route-modal";
import Link from "next/link";
import { Plus } from "lucide-react";
import { requireHost } from "@/lib/server/auth";
import { ownedEvent, hostGuests } from "@/lib/server/service";
import { formatDate, type RSVP } from "@/lib/domain";
import { Status } from "@/components/ui";
import { GuestForm } from "@/components/guest-form";
import { RefreshButton } from "@/components/host-controls";
export default async function EventPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const owner = await requireHost(true);
  const event = await ownedEvent(owner, eventId);
  const guests = await hostGuests(owner, eventId);
  const groups: [RSVP, string][] = [
    ["yes", "Confirmed"],
    ["maybe", "Need time"],
    ["no", "Declined"],
    ["unanswered", "No response"],
  ];
  return (
    <>
      <HostHome />
      <RouteModal
        title={event.title}
        closeHref="/host"
        closeLabel="Close invitation"
        returnFocusHref={`/host/events/${eventId}`}
        wide
      >
        <div className="event-modal-details">
          <p className="inline-details">
            {formatDate(event.startsAt, event.timeZone)} · {event.location}
          </p>
          <RefreshButton />
        </div>
        <div className="stats-grid">
          {groups.map(([s, label]) => (
            <div className={`stat stat-${s}`} key={s}>
              <span>{label}</span>
              <strong>
                {guests.filter((g) => g.response.status === s).length}
              </strong>
            </div>
          ))}
        </div>
        <div className="workspace-grid">
          <section>
            <div className="section-heading">
              <h2>Your guests</h2>
              <a className="text-button" href="#add-guest">
                <Plus size={16} aria-hidden="true" />
                Add guest
              </a>
            </div>
            {guests.length ? (
              <div className="guest-list">
                {groups.flatMap(([status]) =>
                  guests
                    .filter((g) => g.response.status === status)
                    .map((g) => (
                      <Link
                        key={g.invitation.id}
                        className="guest-row"
                        scroll={false}
                        href={`/host/events/${eventId}/invitations/${g.invitation.id}`}
                      >
                        <div className="guest-info">
                          <strong>{g.invitation.guestName}</strong>
                          <small>
                            {g.delivery.status === "link_copied"
                              ? "Link copied"
                              : "Link not shared"}
                            {g.response.followUpAt
                              ? ` · Follow up ${formatDate(g.response.followUpAt)}`
                              : ""}
                          </small>
                          {g.response.note && <p>“{g.response.note}”</p>}
                        </div>
                        <Status status={g.response.status} />
                      </Link>
                    )),
                )}
              </div>
            ) : (
              <p className="empty-panel">No guests yet.</p>
            )}
          </section>
          <aside>
            <section id="add-guest" className="panel">
              <h2>Add a guest</h2>
              <GuestForm eventId={eventId} />
            </section>
            <div className="deadline-note">
              <strong>
                Replies by {formatDate(event.deadline, event.timeZone)}
              </strong>
              {event.deadlineReason && <p>{event.deadlineReason}</p>}
            </div>
          </aside>
        </div>
      </RouteModal>
    </>
  );
}
