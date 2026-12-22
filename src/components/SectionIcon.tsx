import { IconBolt, IconDumbbell, IconFlame, IconHeart, IconWalk } from "./icons";
import type { SectionKey } from "@/lib/training/plan";

const ICONS = { warmup: IconFlame, main: IconDumbbell, hiit: IconBolt, cardio: IconHeart, cooldown: IconWalk } as const;

export function SectionIcon({ section, size = 20, className = "text-brand-ink" }: { section: SectionKey; size?: number; className?: string }) {
  const Icon = ICONS[section] ?? IconDumbbell;
  return <Icon size={size} className={className} />;
}
