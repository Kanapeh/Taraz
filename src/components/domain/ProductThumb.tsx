import { Cable, Lightbulb, Package, Plug, ToggleLeft, Wrench, Zap, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

const MAP: [string, LucideIcon, string][] = [
  ["لامپ", Lightbulb, "bg-amber-50 text-amber-600"],
  ["سیم", Cable, "bg-sky-50 text-sky-600"],
  ["کلید", ToggleLeft, "bg-violet-50 text-violet-600"],
  ["تابلو", Zap, "bg-rose-50 text-rose-600"],
  ["ابزار", Wrench, "bg-slate-100 text-slate-600"],
  ["جانبی", Plug, "bg-emerald-50 text-emerald-600"],
];
export function ProductThumb({ group, size = 40, className }: { group: string; size?: number; className?: string }) {
  const m = MAP.find(([k]) => group.includes(k));
  const Icon = m?.[1] ?? Package;
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-xl", m?.[2] ?? "bg-page text-ink-2", className)} style={{ width: size, height: size }}>
      <Icon style={{ width: size * 0.48, height: size * 0.48 }} />
    </span>
  );
}
