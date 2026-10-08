import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** .env.local doldurulmuş mu? Doldurulmamışsa kurulum ekranı gösterilir. */
export const isSupabaseConfigured =
  Boolean(url && key) && !url!.includes("xxxxxxxx") && !key!.startsWith("your-");

let client: SupabaseClient | null = null;

/** Tarayıcı tarafı tekil Supabase istemcisi (oturum localStorage'da saklanır). */
export function getSupabase(): SupabaseClient {
  if (!isSupabaseConfigured) {
    throw new Error("Supabase yapılandırılmamış: .env.local dosyasını doldurun.");
  }
  if (!client) {
    client = createClient(url!, key!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        storageKey: "date-ani-auth",
      },
    });
  }
  return client;
}

/** Supabase / Postgres hatalarını kullanıcı dostu Türkçe mesaja çevirir. */
export function errorMessage(err: unknown): string {
  if (!err) return "Bilinmeyen bir hata oluştu";
  if (typeof err === "string") return err;
  const e = err as { message?: string };
  const msg = e.message ?? "Bir şeyler ters gitti";
  const map: [string, string][] = [
    ["Invalid login credentials", "E-posta veya şifre hatalı."],
    ["Email not confirmed", "E-postanı henüz onaylamadın. Gelen kutundaki bağlantıya tıkla."],
    ["User already registered", "Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene."],
    ["Password should be at least", "Şifre en az 6 karakter olmalı."],
    ["New password should be different", "Yeni şifre eskisinden farklı olmalı."],
    ["invalid format", "Geçerli bir e-posta adresi gir."],
    ["rate limit", "Çok fazla deneme yapıldı. Birkaç dakika bekleyip tekrar dene."],
    ["For security purposes", "Güvenlik nedeniyle biraz beklemen gerekiyor, sonra tekrar dene."],
    ["Signups not allowed", "Şu an yeni kayıt alınmıyor."],
    ["Failed to fetch", "Bağlantı hatası, internetini kontrol et."],
  ];
  for (const [needle, tr] of map) if (msg.includes(needle)) return tr;
  if (msg.includes("exceeded the maximum allowed size") || msg.includes("Payload too large")) {
    return "Dosya çok büyük (en fazla 50 MB).";
  }
  return msg;
}
