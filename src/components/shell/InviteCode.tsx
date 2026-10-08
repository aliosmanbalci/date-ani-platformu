"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { useWorkspace } from "@/components/providers/WorkspaceProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { formatInviteCode } from "@/lib/format";
import { inviteLink } from "@/components/onboarding/invite";
import styles from "./InviteCode.module.css";

export default function InviteCode({ compact = false }: { compact?: boolean }) {
  const { workspace, me } = useWorkspace();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  if (!workspace) return null;

  const code = formatInviteCode(workspace.invite_code);
  const link = inviteLink(workspace.invite_code);
  const shareText = `${me?.display_name ?? "Partnerin"} seni "Date & Anı" alanına davet ediyor 💞\nBu bağlantıdan kayıt ol, kod otomatik dolacak:\n${link}\n\nDavet kodu: ${code}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast("Davet kodu kopyalandı");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast(`Kod: ${code}`);
    }
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Date & Anı daveti", text: shareText });
      } catch {
        /* kullanıcı iptal etti */
      }
    } else {
      await navigator.clipboard.writeText(shareText);
      toast("Davet bağlantısı kopyalandı");
    }
  };

  return (
    <div className={`${styles.wrap} ${compact ? styles.compact : ""}`}>
      <div className={styles.code} id="invite-code-display" aria-label={`Davet kodu ${code}`}>
        {code.split("").map((ch, i) => (
          <span key={i} className={ch === "-" ? styles.dash : styles.char} style={{ animationDelay: `${i * 0.05}s` }}>
            {ch}
          </span>
        ))}
      </div>
      <div className={styles.actions}>
        <button className="btn btn-glass btn-sm" onClick={copy} id="copy-invite-code">
          {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? "Kopyalandı" : "Kopyala"}
        </button>
        <button className="btn btn-primary btn-sm" onClick={share} id="share-invite-code">
          <Share2 size={15} /> Paylaş
        </button>
      </div>
    </div>
  );
}
