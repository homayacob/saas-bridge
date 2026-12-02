// Pure helpers (usable on server and client).
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const tlFmt = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
export function formatTL(n: number | null | undefined) {
  if (n == null || !Number.isFinite(n)) return "—";
  return `${tlFmt.format(Math.round(n))} TL`;
}
export function formatPct(n: number | null | undefined, digits = 1) {
  if (n == null || !Number.isFinite(n)) return "—";
  return `%${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: digits }).format(Math.abs(n * 100))}`;
}

export function timeAgo(iso?: string) {
  if (!iso) return "";
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const m = Math.round(diff / 60000);
  if (m < 1) return "az önce";
  if (m < 60) return `${m} dk önce`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} sa önce`;
  return new Date(iso).toLocaleDateString("tr-TR");
}

export function clockTime(iso?: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
