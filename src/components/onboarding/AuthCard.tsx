"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LogIn, MailCheck, UserPlus } from "lucide-react";
import { useWorkspace } from "@/components/providers/WorkspaceProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { errorMessage } from "@/lib/supabase/client";
import { getPendingInvite } from "./invite";
import styles from "./Onboarding.module.css";

type Mode = "login" | "signup" | "forgot";
type Sent = { kind: "confirm" | "reset"; email: string } | null;

export default function AuthCard() {
  const { signIn, signUp, sendPasswordReset } = useWorkspace();
  const { error: toastError } = useToast();

  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<Sent>(null);
  const [hasInvite, setHasInvite] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHasInvite(Boolean(getPendingInvite()));
  }, []);

  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());
  const canSubmit =
    !busy &&
    emailOk &&
    (mode === "forgot" || password.length >= 6) &&
    (mode !== "signup" || name.trim().length > 0);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    try {
      if (mode === "login") {
        await signIn(email, password);
      } else if (mode === "signup") {
        const { needsConfirmation } = await signUp(name, email, password);
        if (needsConfirmation) setSent({ kind: "confirm", email: email.trim() });
      } else {
        await sendPasswordReset(email);
        setSent({ kind: "reset", email: email.trim() });
      }
    } catch (err) {
      toastError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className={`${styles.card} glass fade-up`} id="auth-sent">
        <div className={styles.sentIcon}>
          <MailCheck size={30} />
        </div>
        <div className={styles.formHead} style={{ textAlign: "center" }}>
          <h2>E-postanı kontrol et</h2>
          <p className="muted">
            <strong>{sent.email}</strong> adresine{" "}
            {sent.kind === "confirm" ? "bir onay bağlantısı" : "şifre sıfırlama bağlantısı"} gönderdik. Bağlantıya
            tıkladığında otomatik olarak giriş yapacaksın.
          </p>
        </div>
        <p className={styles.note}>Gelmediyse spam / gereksiz klasörüne de bak.</p>
        <button
          type="button"
          className="btn btn-glass btn-block"
          style={{ marginTop: 18 }}
          onClick={() => {
            setSent(null);
            setMode("login");
          }}
          id="auth-back-to-login"
        >
          <ArrowLeft size={16} /> Girişe dön
        </button>
      </div>
    );
  }

  return (
    <form className={`${styles.card} glass fade-up`} onSubmit={submit} id="auth-form" noValidate>
      {mode !== "forgot" ? (
        <div className={styles.tabs} role="tablist">
          <button
            type="button"
            role="tab"
            id="tab-login"
            aria-selected={mode === "login"}
            className={styles.tab}
            onClick={() => setMode("login")}
          >
            <LogIn size={16} /> Giriş Yap
          </button>
          <button
            type="button"
            role="tab"
            id="tab-signup"
            aria-selected={mode === "signup"}
            className={styles.tab}
            onClick={() => setMode("signup")}
          >
            <UserPlus size={16} /> Kayıt Ol
          </button>
          <span className={styles.tabIndicator} data-second={mode === "signup"} />
        </div>
      ) : (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMode("login")} style={{ marginBottom: 14 }}>
          <ArrowLeft size={15} /> Geri
        </button>
      )}

      <div className={styles.formHead}>
        <h2>
          {mode === "login" ? "Tekrar hoş geldin" : mode === "signup" ? "Hesabını oluştur" : "Şifreni mi unuttun?"}
        </h2>
        <p className="muted">
          {mode === "login"
            ? "Anı defterinize kaldığın yerden devam et."
            : mode === "signup"
              ? hasInvite
                ? "Partnerin seni davet etti 💌 Hesabını aç, ardından ortak alanınıza katıl."
                : "Önce hesabını aç, sonra ortak alanınızı kurup partnerini davet et."
              : "E-posta adresini yaz, sana yeni şifre belirleme bağlantısı gönderelim."}
        </p>
      </div>

      <div className="stack">
        {mode === "signup" && (
          <label className="field">
            <span className="field-label">Adın</span>
            <input
              id="signup-name-input"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Örn. Osman"
              maxLength={40}
              autoComplete="given-name"
            />
          </label>
        )}

        <label className="field">
          <span className="field-label">E-posta</span>
          <input
            id="email-input"
            className="input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ornek@mail.com"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="off"
          />
        </label>

        {mode !== "forgot" && (
          <label className="field">
            <span className={styles.labelRow}>
              <span className="field-label">Şifre</span>
              {mode === "login" && (
                <button type="button" className={styles.linkBtn} onClick={() => setMode("forgot")} id="forgot-password">
                  Şifremi unuttum
                </button>
              )}
            </span>
            <span className={styles.pwWrap}>
              <input
                id="password-input"
                className="input"
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "signup" ? "En az 6 karakter" : "••••••••"}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                minLength={6}
              />
              <button
                type="button"
                className={styles.pwToggle}
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? "Şifreyi gizle" : "Şifreyi göster"}
                id="toggle-password"
              >
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>
        )}

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={!canSubmit} id="auth-submit">
          {busy ? (
            <span className="spinner" />
          ) : (
            <>
              {mode === "login" ? "Giriş Yap" : mode === "signup" ? "Hesap Oluştur" : "Bağlantı Gönder"}{" "}
              <ArrowRight size={18} />
            </>
          )}
        </button>
      </div>

      {mode !== "forgot" && (
        <p className={styles.note}>
          {mode === "login" ? "Hesabın yok mu? " : "Zaten hesabın var mı? "}
          <button
            type="button"
            className={styles.linkBtn}
            onClick={() => setMode(mode === "login" ? "signup" : "login")}
            id="auth-switch-mode"
          >
            {mode === "login" ? "Kayıt ol" : "Giriş yap"}
          </button>
        </p>
      )}
    </form>
  );
}
