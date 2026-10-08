"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, Home, LayoutGrid, BookHeart, Plus } from "lucide-react";
import { useWorkspace } from "@/components/providers/WorkspaceProvider";
import { AppDataProvider, useAppData } from "@/components/providers/AppDataProvider";
import SetupScreen from "@/components/onboarding/SetupScreen";
import IdeaFormModal from "@/components/ideas/IdeaFormModal";
import MemorySheet from "@/components/memories/MemorySheet";
import SettingsModal from "./SettingsModal";
import Avatar from "@/components/ui/Avatar";
import styles from "./AppShell.module.css";

const NAV = [
  { href: "/dashboard", label: "Ana Pano", icon: Home },
  { href: "/plans", label: "Keşfet & Planla", short: "Planla", icon: LayoutGrid },
  { href: "/memories", label: "Anı Defteri", short: "Anılar", icon: BookHeart },
];

export default function AppGate({ children }: { children: ReactNode }) {
  const { status } = useWorkspace();
  const router = useRouter();

  useEffect(() => {
    if (status === "signedOut" || status === "noWorkspace" || status === "recovery") router.replace("/");
  }, [status, router]);

  if (status === "unconfigured") return <SetupScreen />;
  if (status !== "ready") {
    return (
      <div className={styles.loader}>
        <Heart size={36} fill="currentColor" />
      </div>
    );
  }

  return (
    <AppDataProvider>
      <Shell>{children}</Shell>
    </AppDataProvider>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { workspace, me, partner } = useWorkspace();
  const { openIdeaForm } = useAppData();
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/dashboard" className={styles.brand} id="brand-link">
            <span className={styles.logo}>
              <Heart size={15} fill="currentColor" />
            </span>
            <span className={styles.brandText}>{workspace?.name ?? "Date & Anı"}</span>
          </Link>

          <nav className={styles.desktopNav} aria-label="Ana menü">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={styles.navLink}
                  aria-current={active ? "page" : undefined}
                  id={`nav-${href.slice(1)}`}
                >
                  <Icon size={16} /> {label}
                </Link>
              );
            })}
          </nav>

          <div className={styles.headerActions}>
            <button className={`btn btn-primary btn-sm ${styles.desktopAdd}`} onClick={() => openIdeaForm()} id="header-add-idea">
              <Plus size={16} /> Yeni Fikir
            </button>
            <button className={styles.couple} onClick={() => setSettingsOpen(true)} aria-label="Alan ayarları" id="open-settings">
              <Avatar name={me?.display_name ?? "?"} size={34} />
              <Avatar name={partner?.display_name ?? "+"} size={34} ghost={!partner} />
            </button>
          </div>
        </div>
      </header>

      <main className={styles.main}>{children}</main>

      <nav className={styles.bottomNav} aria-label="Alt menü">
        {NAV.slice(0, 2).map(({ href, label, short, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={styles.tabLink}
            aria-current={pathname.startsWith(href) ? "page" : undefined}
            id={`tab-${href.slice(1)}`}
          >
            <Icon size={21} />
            <span>{short ?? label}</span>
          </Link>
        ))}
        <button className={styles.fab} onClick={() => openIdeaForm()} aria-label="Yeni fikir ekle" id="fab-add-idea">
          <Plus size={26} />
        </button>
        {NAV.slice(2).map(({ href, label, short, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={styles.tabLink}
            aria-current={pathname.startsWith(href) ? "page" : undefined}
            id={`tab-${href.slice(1)}`}
          >
            <Icon size={21} />
            <span>{short ?? label}</span>
          </Link>
        ))}
        <button className={styles.tabLink} onClick={() => setSettingsOpen(true)} id="tab-settings">
          <Avatar name={me?.display_name ?? "?"} size={22} />
          <span>Biz</span>
        </button>
      </nav>

      <IdeaFormModal />
      <MemorySheet />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
