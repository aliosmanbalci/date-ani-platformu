"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useWorkspace } from "@/components/providers/WorkspaceProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { errorMessage } from "@/lib/supabase/client";
import styles from "./Onboarding.module.css";

/** Şifre sıfırlama e-postasındaki bağlantıdan gelen kullanıcı yeni şifresini belirler. */
export default function RecoveryCard() {
  const { updatePassword, signOut } = useWorkspace();
  const { toast, error: toastError } = useToast();
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return;
    setBusy(true);
    try {
      await updatePassword(password);
      toast("Şifren güncellendi");
    } catch (err) {
      toastError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form className={`${styles.card} glass fade-up`} onSubmit={submit} id="recovery-form">
      <div className={styles.sentIcon}>
        <ShieldCheck size={30} />
      </div>
      <div className={styles.formHead} style={{ textAlign: "center" }}>
        <h2>Yeni şifreni belirle</h2>
        <p className="muted">Bundan sonra bu şifreyle giriş yapacaksın.</p>
      </div>
      <div className="stack">
        <label className="field">
          <span className="field-label">Yeni şifre</span>
          <span className={styles.pwWrap}>
            <input
              id="new-password-input"
              className="input"
              type={showPw ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="En az 6 karakter"
              autoComplete="new-password"
              autoFocus
            />
            <button
              type="button"
              className={styles.pwToggle}
              onClick={() => setShowPw((s) => !s)}
              aria-label={showPw ? "Şifreyi gizle" : "Şifreyi göster"}
            >
              {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </span>
        </label>
        <button
          type="submit"
          className="btn btn-primary btn-lg btn-block"
          disabled={busy || password.length < 6}
          id="recovery-submit"
        >
          {busy ? <span className="spinner" /> : <>Şifreyi Kaydet <ArrowRight size={18} /></>}
        </button>
      </div>
      <p className={styles.note}>
        <button type="button" className={styles.linkBtn} onClick={() => signOut()}>
          Vazgeç ve çıkış yap
        </button>
      </p>
    </form>
  );
}
