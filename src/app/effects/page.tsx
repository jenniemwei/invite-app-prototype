import type { Metadata } from "next";
import { EffectsLab } from "@/components/effects-lab";

export const metadata: Metadata = {
  title: { absolute: "Effects playground · Prototype" },
};

export default function EffectsPage() {
  return <EffectsLab />;
}
