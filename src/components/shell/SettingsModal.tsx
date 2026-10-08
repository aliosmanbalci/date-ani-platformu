"use client";

import { useState } from "react";
import { LogOut, Pencil, Check, DoorOpen, Mail } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Avatar from "@/components/ui/Avatar";
import { useWorkspace } from "@/components/providers/WorkspaceProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { errorMessage } from "@/lib/supabase/client";
import InviteCode from "./InviteCode";
import styles from "./SettingsModal.module.css";

export default function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { workspace, members, userId, me, partner, email, updateDisplayName, leaveWorkspace, signOut } = useWorkspace();
  const { toast, error } = useToast();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(me?.display_name ?? "");
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [busy, setBusy] = useState(false);

  const saveName = async () => {
    if (!name.trim()) return;
    try {
      await updateDisplayName(name);
      setEditing(false);
      toast("İsmin güncellendi");
    } catch (e) {
      error(errorMessage(e));
    }
  };

  const leave = async () => {
    setBusy(true);
    try {
      await leaveWorkspace();
    } catch (e) {
      error(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={workspace?.name ?? "Alanımız"} labelledBy="settings-title">
      <div className="stack" style={{ gap: 22 }}>
        <section>
          <p className="eyebrow" style={{ marginBottom: 12 }}>
            Bu alandakiler
          </p>
          <ul className={styles.members}>
            {members.map((m) => (
              <li key={m.user_id} className={styles.member}>
                <Avatar name={m.display_name} size={40} />
                {m.user_id === userId && editing ? (
                  <div className={styles.editRow}>
                    <input
                      className="input"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={40}
                      autoFocus
                      onKeyDown={(e) => e.key === "Enter" && saveName()}
                      id="edit-name-input"
                    />
                    <button className="icon-btn" onClick={saveName} aria-label="Kaydet" id="save-name">
                      <Check size={18} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className={styles.memberText}>
                      <strong>{m.display_name}</strong>
                      <span className="faint">{m.user_id === userId ? "Sen" : "Partnerin"}</span>
                    </div>
                    {m.user_id === userId && (
                      <button
                        className="icon-btn"
                        onClick={() => {
                          setName(me?.display_name ?? "");
                          setEditing(true);
                        }}
                        aria-label="İsmini düzenle"
                        id="edit-name"
                      >
                        <Pencil size={16} />
                      </button>
                    )}
                  </>
                )}
              </li>
            ))}
            {!partner && (
              <li className={`${styles.member} ${styles.waiting}`}>
                <Avatar name="+" size={40} ghost />
                <div className={styles.memberText}>
                  <strong>Partnerin bekleniyor…</strong>
                  <span className="faint">Aşağıdaki kodu ona gönder</span>
                </div>
              </li>
            )}
          </ul>
        </section>

        {!partner && (
          <section className={styles.inviteBox}>
            <p className="eyebrow" style={{ marginBottom: 12 }}>
              Davet kodu
            </p>
            <InviteCode compact />
          </section>
        )}

        <section className={styles.account}>
          <p className="eyebrow" style={{ marginBottom: 10 }}>
            Hesabın
          </p>
          <div className={styles.accountRow}>
            <span className={styles.accountEmail}>
              <Mail size={15} /> {email}
            </span>
            <button className="btn btn-glass btn-sm" onClick={() => signOut()} id="sign-out">
              <LogOut size={15} /> Çıkış yap
            </button>
          </div>
        </section>

        <section className={styles.danger}>
          {!confirmLeave ? (
            <button className="btn btn-ghost btn-sm" onClick={() => setConfirmLeave(true)} id="leave-workspace">
              <DoorOpen size={15} /> Alandan ayrıl
            </button>
          ) : (
            <div className={styles.confirm}>
              <p>
                {partner
                  ? "Alandan ayrılırsan bu alanın anılarına erişemezsin. Anılar partnerinde kalmaya devam eder. Hesabın açık kalır."
                  : "Alanda tek kişisin. Ayrılırsan alan ve içindeki tüm veriler kalıcı olarak silinir."}
              </p>
              <div className="row">
                <button className="btn btn-glass btn-sm" onClick={() => setConfirmLeave(false)}>
                  Vazgeç
                </button>
                <button className="btn btn-danger btn-sm" onClick={leave} disabled={busy} id="confirm-leave">
                  {busy ? <span className="spinner" /> : "Evet, ayrıl"}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </Modal>
  );
}
