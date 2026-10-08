import { Database, Heart, KeyRound, Terminal } from "lucide-react";
import styles from "./SetupScreen.module.css";

const STEPS = [
  {
    icon: Database,
    title: "Supabase projesi oluştur",
    body: (
      <>
        <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">
          supabase.com
        </a>{" "}
        → New project. Ardından <b>SQL Editor</b>&apos;e <code>supabase/schema.sql</code> dosyasının tamamını
        yapıştırıp <b>Run</b>&apos;a bas.
      </>
    ),
  },
  {
    icon: KeyRound,
    title: "Anonim girişi aç",
    body: (
      <>
        <b>Authentication → Sign In / Providers</b> → <b>Allow anonymous sign-ins</b> seçeneğini aç.
      </>
    ),
  },
  {
    icon: Terminal,
    title: ".env.local dosyasını doldur",
    body: (
      <>
        <code>.env.local.example</code> dosyasını <code>.env.local</code> olarak kopyala. <b>Project Settings → API</b>{" "}
        sayfasındaki URL ve anon anahtarını yapıştır, sonra <code>npm run dev</code>&apos;i yeniden başlat.
      </>
    ),
  },
];

export default function SetupScreen() {
  return (
    <main className={styles.page}>
      <div className={`${styles.card} glass fade-up`}>
        <span className={styles.logo}>
          <Heart size={22} fill="currentColor" />
        </span>
        <p className="eyebrow">Kurulum</p>
        <h1 className={styles.title}>Neredeyse hazırız 💞</h1>
        <p className="muted">Uygulamanın verileri saklayabilmesi için Supabase bağlantısını kurmamız gerekiyor.</p>
        <ol className={`${styles.steps} stagger`}>
          {STEPS.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className={styles.step}>
              <span className={styles.num}>{i + 1}</span>
              <div>
                <h3 className={styles.stepTitle}>
                  <Icon size={16} /> {title}
                </h3>
                <p className="muted">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
