import type { LucideIcon } from "lucide-react";

export function Icon({
  icon: IconComponent,
  className = "h-4 w-4",
}: {
  icon: LucideIcon;
  className?: string;
}) {
  return <IconComponent className={className} strokeWidth={1.75} aria-hidden />;
}
