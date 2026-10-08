"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, LogOut, Sparkles } from "lucide-react";
import { useWorkspace } from "@/components/providers/WorkspaceProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { errorMessage } from "@/lib/supabase/client";
import { clearPendingInvite, getPendingInvite, prettyCode } from "./invite";
import styles from "./Onboarding.module.css";

type Mode = "create" | "join";

/** Giriş yapmış ama henüz bir alana katılmamış kullanıcı: alan oluştur ya da davet koduyla katıl. */
export default function SpaceCard() {
  const { email, suggestedName, createWorkspace, joinWorkspace, signOut } = useWorkspace();
  const { error: toastError, toast } = useToast();
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("create");
  const [name, setName] = useState(suggestedName);
  const [spaceName, setSpaceName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  // Davet bağlantısıyla geldiyse "Kodla Katıl" sekmesini kod dolu şekilde aç
  useEffect(() => {
    const pending = getPendingInvite();
    if (pending) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMode("join");
      setCode(prettyCode(pending));
    }
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      if (mode === "create") {
        await createWorkspace(name.trim(), spaceName.trim() || undefined);
      } else {
        await joinWorkspace(code, name.trim());
        clearPendingInvite();
        toast("Alanınıza hoş geldin 💞", { tone: "love" });
      }
      router.replace("/dashboard");
    } catch (err) {
      toastError(errorMessage(err));
      setBusy(false);
    }
  };

  const codeValid = code.replace("-", "").length === 6;
  const canSubmit = name.trim().length > 0 && (mode === "create" || codeValid) && !busy;
  const greetName = suggestedName || email?.split("@")[0] || "";

  return (
    <form className={`${styles.card} glass fade-up`} onSubmit={submit} id="space-form">
      <p className={styles.hello}>
        Merhaba{greetName ? `, ${greetName}` : ""} 👋
      </p>

      <div className={styles.tabs} role="tablist">
        <button
          type="button"
          role="tab"
          id="tab-create"
          aria-selected={mode === "create"}
          className={styles.tab}
          onClick={() => setMode("create")}
        >
          <Sparkles size={16} /> Yeni Alan Oluştur
        </button>
        <button
          type="button"
          role="tab"
          id="tab-join"
          aria-selected={mode === "join"}
          className={styles.tab}
          onClick={() => setMode("join")}
        >
          <KeyRound size={16} /> Kodla Katıl
        </button>
        <span className={styles.tabIndicator} data-second={mode === "join"} />
      </div>

      <div className={styles.formHead}>
        <h2>{mode === "create" ? "Ortak alanınızı açın" : "Partnerine katıl"}</h2>
        <p className="muted">
          {mode === "create"
            ? "Alanı oluşturduktan sonra partnerine 6 haneli bir davet kodu (veya bağlantı) göndereceksin."
            : "Partnerinin sana gönderdiği davet kodunu gir."}
        </p>
      </div>

      <div className="stack">
        {mode === "join" && (
          <label className="field">
            <span className="field-label">Davet kodu</span>
            <input
              id="invite-code-input"
              className={`input ${styles.codeInput}`}
              value={code}
              onChange={(e) => setCode(prettyCode(e.target.value))}
              placeholder="ABC-123"
              autoComplete="off"
              autoCapitalize="characters"
              inputMode="text"
            />
          </label>
        )}

        <label className="field">
          <span className="field-label">Alanda görünecek adın</span>
          <input
            id="display-name-input"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Örn. Osman"
            maxLength={40}
            autoComplete="given-name"
          />
        </label>

        {mode === "create" && (
          <label className="field">
            <span className="field-label">
              Alanınızın adı <span className="faint">(isteğe bağlı)</span>
            </span>
            <input
              id="space-name-input"
              className="input"
              value={spaceName}
              onChange={(e) => setSpaceName(e.target.value)}
              placeholder="Örn. Osman & Ayşe 💞"
              maxLength={60}
            />
          </label>
        )}

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={!canSubmit} id="space-submit">
          {busy ? (
            <span className="spinner" />
          ) : (
            <>
              {mode === "create" ? "Alanımızı Oluştur" : "Alana Katıl"} <ArrowRight size={18} />
            </>
          )}
        </button>
      </div>

      <p className={styles.note}>
        {email} olarak giriş yaptın ·{" "}
        <button type="button" className={styles.linkBtn} onClick={() => signOut()} id="space-signout">
          <LogOut size={12} /> Çıkış yap
        </button>
      </p>
    </form>
  );
}
