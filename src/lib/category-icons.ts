import {
  Bitcoin,
  Briefcase,
  Cpu,
  Film,
  Flame,
  Gamepad2,
  GraduationCap,
  Hash,
  HeartPulse,
  Laugh,
  Music,
  Newspaper,
  Sparkles,
  Tag,
  Trophy,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

// Explicit imports let the bundler eliminate unused icons. These are the icons
// rendered by the 20 existing categories, plus the existing Hash fallback.
const CATEGORY_ICONS: Readonly<Record<string, LucideIcon>> = Object.freeze({
  Bitcoin,
  Briefcase,
  Cpu,
  Film,
  Flame,
  Gamepad2,
  GraduationCap,
  Hash,
  HeartPulse,
  Laugh,
  Music,
  Newspaper,
  Sparkles,
  Tag,
  Trophy,
  UtensilsCrossed,
});

export function getCategoryIcon(name: string | null | undefined): LucideIcon {
  if (!name) return Hash;
  // Lucide exposes the same components under canonical and alias export names.
  const canonical = name.replace(/^Lucide/, "").replace(/Icon$/, "");
  return Object.hasOwn(CATEGORY_ICONS, canonical) ? CATEGORY_ICONS[canonical] : Hash;
}
