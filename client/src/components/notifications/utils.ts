export function formatDateTimeBR(v?: string | Date | null) {
  if (!v) return "";
  const d = typeof v === "string" ? new Date(v) : v;
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function threadColor(type: "user" | "group" | "campaign") {
  if (type === "campaign") return "border-l-4 border-l-emerald-500";
  if (type === "group") return "border-l-4 border-l-sky-500";
  return "border-l-4 border-l-violet-500";
}

export function threadAvatarBg(type: "user" | "group" | "campaign") {
  if (type === "campaign") return "bg-emerald-500/15 text-emerald-300";
  if (type === "group") return "bg-sky-500/15 text-sky-300";
  return "bg-violet-500/15 text-violet-300";
}

export function initialsFromTitle(s: string) {
  const cleaned = String(s || "").trim();
  if (!cleaned) return "•";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  const a = (parts[0]?.[0] || "").toUpperCase();
  const b = (parts[1]?.[0] || "").toUpperCase();
  return (a + b) || a || "•";
}
