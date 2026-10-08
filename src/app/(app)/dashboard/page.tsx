"use client";

import Link from "next/link";
import Image from "next/image";
import { useAppData } from "@/components/providers/AppDataProvider";
import { useWorkspace } from "@/components/providers/WorkspaceProvider";
import { formatShort } from "@/lib/format";
import { Plus, ListTodo, Sparkles } from "lucide-react";
import styles from "./Dashboard.module.css";

export default function DashboardPage() {
  const { ideas, memories, openIdeaForm, mediaUrl } = useAppData();
  const { partner } = useWorkspace();
  const activeIdeas = ideas.filter(i => i.status !== "gerceklesti");
  const recentMemories = memories.slice(0, 3); // top 3 most recent

  return (
    <div className={styles.page}>
      
      <header className={styles.header}>
        <div className={styles.welcome}>
          <h1 className="serif">Merhaba{partner ? `, siz ikiniz` : ''}! 👋</h1>
          <p className="muted">Birlikte ne yapmak istersiniz?</p>
        </div>
        <button className="btn btn-primary" onClick={() => openIdeaForm(null, "fikir")}>
          <Plus size={18} /> Yeni Fikir
        </button>
      </header>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon} style={{background: 'var(--rose-soft)', color: 'var(--rose)'}}>
            <Sparkles size={24} />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statValue}>{memories.length}</span>
            <span className={styles.statLabel}>Anı Biriktirildi</span>
          </div>
        </div>
        
        <div className={styles.statCard}>
          <div className={styles.statIcon} style={{background: 'hsla(172, 60%, 45%, 0.12)', color: 'hsl(172, 60%, 36%)'}}>
            <ListTodo size={24} />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statValue}>{activeIdeas.length}</span>
            <span className={styles.statLabel}>Planlanan Fikir</span>
          </div>
        </div>
      </div>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className="serif">Yaklaşan & Güncel Planlar</h2>
          <Link href="/plans" className="btn btn-ghost btn-sm">Tümünü Gör</Link>
        </div>
        
        {activeIdeas.length > 0 ? (
          <div className={styles.ideasGrid}>
            {activeIdeas.slice(0, 4).map(idea => (
              <div key={idea.id} className={styles.ideaCard} onClick={() => openIdeaForm(idea)}>
                <div className={styles.ideaCat}>{idea.category}</div>
                <h4 className={styles.ideaTitle}>{idea.title}</h4>
                <div className={styles.ideaStatus}>{
                  idea.status === 'fikir' ? 'Fikir Aşamasında' : 
                  idea.status === 'planlandi' ? 'Planlandı' : 'Gerçekleşti'
                }</div>
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.emptyState}>
            <p className="muted">Henüz planlanmış bir fikriniz yok.</p>
            <button className="btn btn-outline" onClick={() => openIdeaForm(null, "fikir")}>Fikir Ekle</button>
          </div>
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className="serif">Son Anılar</h2>
          <Link href="/memories" className="btn btn-ghost btn-sm">Tümünü Gör</Link>
        </div>
        
        {recentMemories.length > 0 ? (
          <div className={styles.memoriesGrid}>
            {recentMemories.map(m => {
              const coverPath = m.media_urls[0];
              const coverUrl = coverPath ? mediaUrl(coverPath) : null;
              
              return (
                <Link href={`/memories`} key={m.id} className={styles.memoryCard}>
                  {coverUrl ? (
                    <Image src={coverUrl} alt="" fill className={styles.memoryImg} sizes="(max-width: 600px) 100vw, 33vw" />
                  ) : (
                    <div className={styles.memoryPlaceholder} />
                  )}
                  <div className={styles.memoryOverlay}>
                    <div className={styles.memoryDate}>{formatShort(m.date_completed)}</div>
                    <div className={styles.memoryTitle}>{m.idea.title}</div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className={styles.emptyState}>
            <p className="muted">Henüz tamamlanan bir anınız yok.</p>
          </div>
        )}
      </section>

    </div>
  );
}
