import { demoEvent } from "@/lib/demo-invitation";
import type { Stationery } from "@/lib/stationery";
import { StationeryMarks } from "./stationery-art";

export function DemoInvitePaper({ design }: { design?: Stationery }) {
  return (
    <div className="ps-simple-invitation">
      <h2>{demoEvent.title}</h2>
      <p>{demoEvent.date}</p>
      <p>{demoEvent.location}</p>
      {design && <StationeryMarks marks={design.card} />}
    </div>
  );
}
