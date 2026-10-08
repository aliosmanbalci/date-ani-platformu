/** Tarih yardımcıları — "YYYY-MM-DD" biçimindeki tarihleri yerel saat diliminde işler. */

export function todayISO(): string {
  const d = new Date();
  return toISODate(d);
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Bugünden itibaren kaç gün var (geçmişse negatif). */
export function daysUntil(iso: string): number {
  const target = parseISODate(iso).getTime();
  const today = parseISODate(todayISO()).getTime();
  return Math.round((target - today) / 86_400_000);
}

export function countdownLabel(iso: string | null): string {
  if (!iso) return "Tarih belirlenmedi";
  const n = daysUntil(iso);
  if (n === 0) return "Bugün! 🎉";
  if (n === 1) return "Yarın";
  if (n > 1) return `${n} gün kaldı`;
  if (n === -1) return "Dün";
  return `${Math.abs(n)} gün önce`;
}

const fmtLong = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric" });
const fmtShort = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" });
const fmtWeekday = new Intl.DateTimeFormat("tr-TR", { weekday: "long" });
const fmtMonth = new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric" });

export const formatLong = (iso: string) => fmtLong.format(parseISODate(iso));
export const formatShort = (iso: string) => fmtShort.format(parseISODate(iso));
export const formatWeekday = (iso: string) => fmtWeekday.format(parseISODate(iso));
export const formatMonth = (iso: string) => fmtMonth.format(parseISODate(iso));

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return "İyi geceler";
  if (h < 12) return "Günaydın";
  if (h < 18) return "İyi günler";
  return "İyi akşamlar";
}

/** "ABC123" → "ABC-123" */
export function formatInviteCode(code: string): string {
  return code.length === 6 ? `${code.slice(0, 3)}-${code.slice(3)}` : code;
}

/** Güne göre sabit, gün değişince değişen bir sayı (Günün Sürprizi için). */
export function daySeed(): number {
  const iso = todayISO();
  let h = 0;
  for (let i = 0; i < iso.length; i++) h = (h * 31 + iso.charCodeAt(i)) >>> 0;
  return h;
}
