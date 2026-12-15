import Link from "next/link";
import { Plus, ArrowUpRight } from "lucide-react";
import { requireHost } from "@/lib/server/auth";
import { repository } from "@/lib/server/repository";
import { hostGuests } from "@/lib/server/service";
import { formatDate } from "@/lib/domain";
export default async function HostHome() {
  const owner = await requireHost(true);
  const events = (await repository().events(owner)).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const cards = await Promise.all(
    events.map(async (e) => ({
      event: e,
      guests: await hostGuests(owner, e.id),
    })),
  );
  return (
    <>
      <div className="page-heading">
        <h1>Your events</h1>
        <Link className="button" href="/host/events/new" scroll={false}>
          <Plus size={18} aria-hidden="true" />
          Create invitation
        </Link>
      </div>
      {cards.length ? (
        <div className="event-grid">
          {cards.map(({ event: e, guests }) => (
            <Link
              className="event-tile"
              key={e.id}
              href={`/host/events/${e.id}`}
              scroll={false}
            >
              <div className="tile-body">
                <div className="tile-title">
                  <h2>{e.title}</h2>
                  <ArrowUpRight size={20} aria-hidden="true" />
                </div>
                <p>
                  {formatDate(e.startsAt, e.timeZone)} · {e.location}
                </p>
                {guests.length > 0 && (
                  <p>
                    {guests.filter((g) => g.response.status === "yes").length}{" "}
                    of {guests.length} confirmed
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="empty-panel">No events yet.</p>
      )}
    </>
  );
}
