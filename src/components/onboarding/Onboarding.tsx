"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Heart, Lightbulb, CalendarHeart, Images } from "lucide-react";
import { useWorkspace } from "@/components/providers/WorkspaceProvider";
import SetupScreen from "./SetupScreen";
import AuthCard from "./AuthCard";
import SpaceCard from "./SpaceCard";
import RecoveryCard from "./RecoveryCard";
import { rememberInviteFromUrl } from "./invite";
import styles from "./Onboarding.module.css";

const FEATURES = [
  { icon: Lightbulb, title: "Fikir Havuzu", text: "Aklınıza gelen her date fikrini saniyeler içinde kaydedin." },
  { icon: CalendarHeart, title: "Birlikte Planlayın", text: "Fikirden plana, plandan gerçeğe tek dokunuşla taşıyın." },
  { icon: Images, title: "Anı Kapsülü", text: "Fotoğraflar, videolar ve günün notu sonsuza dek sizin." },
];

export default function Onboarding() {
  const { status } = useWorkspace();
  const router = useRouter();

  // ?kod=ABC123 ile gelindiyse kodu sakla (kayıt / e-posta onayı sonrası da hatırlansın)
  useEffect(() => {
    rememberInviteFromUrl();
  }, []);

  useEffect(() => {
    if (status === "ready") router.replace("/dashboard");
  }, [status, router]);

  if (status === "unconfigured") return <SetupScreen />;

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroImage}>
          <Image
            src="/hero-light.jpg"
            alt="Çiçekli bir çayırda piknik yapan bir çift"
            fill
            priority
            sizes="(min-width: 960px) 55vw, 100vw"
          />
          <div className={styles.heroFade} />
        </div>

        <div className={`${styles.heroContent} stagger`}>
          <div className={styles.brand}>
            <span className={styles.logo}>
              <Heart size={18} fill="currentColor" />
            </span>
            Date &amp; Anı
          </div>
          <h1 className={styles.title}>
            Birlikte planlayın,
            <br />
            <em className="gradient-text">sonsuza dek</em> hatırlayın.
          </h1>
          <p className={styles.lead}>
            İkinize özel, kapalı devre bir alan. Date fikirlerinizi toplayın, planlayın ve gerçekleşen her anı
            fotoğraflar, videolar ve notlarla saklayın.
          </p>
          <ul className={styles.features}>
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className={styles.feature}>
                <span className={styles.featureIcon}>
                  <Icon size={18} />
                </span>
                <div>
                  <strong>{title}</strong>
                  <span>{text}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={styles.formWrap}>
        {status === "recovery" ? (
          <RecoveryCard />
        ) : status === "noWorkspace" || status === "ready" ? (
          <SpaceCard />
        ) : (
          <AuthCard />
        )}
      </section>

      {status === "loading" && (
        <div className={styles.loadingVeil}>
          <Heart className={styles.loadingHeart} size={36} fill="currentColor" />
        </div>
      )}
    </main>
  );
}
