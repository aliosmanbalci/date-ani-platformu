"use client";

import { useMemo } from "react";
import Image from "next/image";
import { useAppData } from "@/components/providers/AppDataProvider";
import { formatMonth, formatShort } from "@/lib/format";
import { isVideoPath } from "@/lib/media";
import { PlayCircle, Image as ImageIcon } from "lucide-react";
import styles from "./Memories.module.css";

export default function MemoriesPage() {
  const { memories, mediaUrl, openMemory } = useAppData();

  const grouped = useMemo(() => {
    const map = new Map<string, typeof memories>();
    memories.forEach(m => {
      const k = formatMonth(m.date_completed);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(m);
    });
    return Array.from(map.entries());
  }, [memories]);

  if (memories.length === 0) {
    return (
      <div className={styles.empty}>
        <div className={styles.emptyIcon}>✨</div>
        <h2 className="serif">Henüz Anı Yok</h2>
        <p className="muted">Keşfet & Planla bölümünden tamamlanan fikirleriniz burada birikecek.</p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className="serif">Anı Kapsülü</h1>
        <p className="muted">Birlikte biriktirdiğiniz tüm güzel anılar.</p>
      </header>

      <div className={styles.timeline}>
        {grouped.map(([monthYear, groupMemories]) => (
          <section key={monthYear} className={styles.group}>
            <h3 className={styles.groupTitle}>{monthYear}</h3>
            <div className={styles.grid}>
              {groupMemories.map(m => {
                const coverPath = m.media_urls[0];
                const coverUrl = coverPath ? mediaUrl(coverPath) : null;
                const isVideo = coverPath ? isVideoPath(coverPath) : false;

                return (
                  <div key={m.id} className={styles.card} onClick={() => openMemory(m.id)}>
                    <div className={styles.coverWrap}>
                      {coverUrl ? (
                        isVideo ? (
                          <>
                            <video src={`${coverUrl}#t=0.1`} className={styles.cover} preload="metadata" />
                            <PlayCircle className={styles.mediaIcon} size={24} />
                          </>
                        ) : (
                          <Image src={coverUrl} alt={m.idea.title} fill className={styles.cover} sizes="(max-width: 768px) 50vw, 33vw" />
                        )
                      ) : (
                        <div className={styles.noCover}>
                          <ImageIcon size={32} style={{opacity: 0.2}} />
                        </div>
                      )}
                      
                      <div className={styles.cardOverlay}>
                        <div className={styles.cardDate}>{formatShort(m.date_completed)}</div>
                        <h4 className={styles.cardTitle}>{m.idea.title}</h4>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
