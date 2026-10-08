"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import { formatLong, toISODate } from "@/lib/format";
import { useAppData } from "@/components/providers/AppDataProvider";
import { useToast } from "@/components/providers/ToastProvider";
import Modal from "@/components/ui/Modal";
import { isVideoPath, validateFile } from "@/lib/media";
import { Camera, Calendar, PlayCircle, Loader2, Trash2 } from "lucide-react";
import styles from "./MemorySheet.module.css";
import { errorMessage } from "@/lib/supabase/client";

export default function MemorySheet() {
  const {
    openMemoryId,
    openMemory,
    memories,
    mediaUrl,
    uploadMedia,
    removeMedia,
    updateMemory,
  } = useAppData();
  const { toast, error } = useToast();

  const m = memories.find((x) => x.id === openMemoryId);
  const open = Boolean(m);
  const close = useCallback(() => openMemory(null), [openMemory]);

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0); // 0..100
  const fileRef = useRef<HTMLInputElement>(null);
  
  const [journal, setJournal] = useState("");
  const [isEditingJournal, setIsEditingJournal] = useState(false);
  const journalRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (m) {
      setJournal(m.journal_text || "");
      setIsEditingJournal(false);
    }
  }, [m]);

  const onFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !m) return;
    
    const invalid = files.map(validateFile).find(x => x !== null);
    if (invalid) {
      error(invalid);
      return;
    }

    setBusy(true);
    try {
      await uploadMedia(m.id, files, (done, total) => setProgress((done / total) * 100));
      toast(`${files.length} medya eklendi`);
    } catch (e) {
      error(errorMessage(e));
    } finally {
      setBusy(false);
      setProgress(0);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const removeFile = async (path: string) => {
    if (!m || !confirm("Bu medyayı silmek istediğine emin misin?")) return;
    setBusy(true);
    try {
      await removeMedia(m.id, path);
    } catch (e) {
      error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const saveJournal = async () => {
    if (!m || journal === m.journal_text) {
      setIsEditingJournal(false);
      return;
    }
    setBusy(true);
    try {
      await updateMemory(m.id, { journal_text: journal });
      setIsEditingJournal(false);
    } catch(e) {
      error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (!m) return <Modal open={open} onClose={close}><div/></Modal>;

  return (
    <Modal open={open} onClose={close} size="lg" title={m.idea.title} labelledBy="memory-title">
      <div className={styles.container}>
        
        {/* Header Meta */}
        <div className={styles.meta}>
          <span className="chip">
            <Calendar size={14} /> {formatLong(m.date_completed)}
          </span>
          <span className="chip" style={{background: 'var(--glass)'}}>
            {m.idea.category}
          </span>
        </div>

        {/* Media Grid */}
        <section className={styles.mediaSection}>
          <div className={styles.mediaHeader}>
            <h3 className="serif">Anılar</h3>
            <button className="btn btn-primary btn-sm" onClick={() => fileRef.current?.click()} disabled={busy}>
              <Camera size={16} /> Foto / Video Ekle
            </button>
            <input type="file" multiple accept="image/*,video/*" className="sr-only" ref={fileRef} onChange={onFileSelect} />
          </div>
          
          {busy && progress > 0 && (
            <div className={styles.progressWrap}>
              <div className={styles.progressBar} style={{width: `${progress}%`}} />
            </div>
          )}

          <div className={styles.mediaGrid}>
            {m.media_urls.map(path => {
              const url = mediaUrl(path);
              const isVideo = isVideoPath(path);
              return (
                <div key={path} className={styles.mediaItem}>
                  {url ? (
                    isVideo ? (
                      <div className={styles.videoWrap}>
                        <video src={url} className={styles.media} controls playsInline preload="metadata" />
                        <PlayCircle className={styles.videoIcon} size={32} />
                      </div>
                    ) : (
                      <a href={url} target="_blank" rel="noreferrer">
                        <Image src={url} alt="Anı" fill className={styles.media} sizes="(max-width: 600px) 50vw, 33vw" />
                      </a>
                    )
                  ) : (
                    <div className={styles.mediaPlaceholder}><Loader2 className="spinner" /></div>
                  )}
                  <button className={styles.deleteMedia} onClick={() => removeFile(path)} aria-label="Sil">
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
            {m.media_urls.length === 0 && !busy && (
              <div className={styles.emptyMedia}>
                <Camera size={32} style={{opacity: 0.5, marginBottom: 8}} />
                <p className="muted">Henüz fotoğraf veya video eklenmedi.</p>
              </div>
            )}
          </div>
        </section>

        {/* Journal */}
        <section className={styles.journalSection}>
          <h3 className="serif">Günün Notu</h3>
          {isEditingJournal ? (
            <div className={styles.journalEdit}>
              <textarea 
                className="input" 
                value={journal} 
                onChange={e => setJournal(e.target.value)} 
                ref={journalRef}
                placeholder="Bu date nasıl geçti? Neler hissettiniz?"
                autoFocus
              />
              <div className={styles.journalActions}>
                <button className="btn btn-ghost btn-sm" onClick={() => { setJournal(m.journal_text); setIsEditingJournal(false); }}>Vazgeç</button>
                <button className="btn btn-primary btn-sm" onClick={saveJournal} disabled={busy}>Kaydet</button>
              </div>
            </div>
          ) : (
            <div className={styles.journalView} onClick={() => setIsEditingJournal(true)}>
              {m.journal_text ? (
                <p>{m.journal_text}</p>
              ) : (
                <p className="faint" style={{fontStyle: 'italic'}}>Bir şeyler yazmak için dokunun...</p>
              )}
            </div>
          )}
        </section>

      </div>
    </Modal>
  );
}
