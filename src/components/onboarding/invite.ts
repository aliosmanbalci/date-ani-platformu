/** Davet bağlantısı (?kod=ABC123) yardımcıları. Kod, kayıt + e-posta onayı boyunca localStorage'da tutulur. */

const KEY = "date-ani-invite";

export function cleanCode(v: string): string {
  return v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
}

export function prettyCode(v: string): string {
  const c = cleanCode(v);
  return c.length > 3 ? `${c.slice(0, 3)}-${c.slice(3)}` : c;
}

export function rememberInviteFromUrl(): void {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  const code = url.searchParams.get("kod");
  if (!code) return;
  const clean = cleanCode(code);
  if (clean.length === 6) localStorage.setItem(KEY, clean);
  url.searchParams.delete("kod");
  window.history.replaceState(null, "", url.pathname + url.search + url.hash);
}

export function getPendingInvite(): string | null {
  if (typeof window === "undefined") return null;
  rememberInviteFromUrl();
  return localStorage.getItem(KEY);
}

export function clearPendingInvite(): void {
  if (typeof window !== "undefined") localStorage.removeItem(KEY);
}

export function inviteLink(code: string): string {
  if (typeof window === "undefined") return "";
  return `${window.location.origin}/?kod=${cleanCode(code)}`;
}
