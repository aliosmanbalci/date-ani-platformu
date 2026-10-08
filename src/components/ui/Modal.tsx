"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import styles from "./Modal.module.css";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "md" | "lg" | "full";
  /** Başlık yerine özel üst alan (ör. kapak fotoğrafı) */
  hero?: ReactNode;
  labelledBy?: string;
}

export default function Modal({ open, onClose, title, children, footer, size = "md", hero, labelledBy }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => panelRef.current?.focus(), 30);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      clearTimeout(t);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className={styles.overlay} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={panelRef}
        className={`${styles.panel} ${styles[size]}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
      >
        <div className={styles.grabber} aria-hidden />
        {hero}
        {(title || !hero) && (
          <header className={styles.header}>
            {title && (
              <h2 className={styles.title} id={labelledBy}>
                {title}
              </h2>
            )}
            <button className="icon-btn" onClick={onClose} aria-label="Kapat" id="modal-close">
              <X size={20} />
            </button>
          </header>
        )}
        {hero && !title && (
          <button className={`icon-btn ${styles.floatingClose}`} onClick={onClose} aria-label="Kapat" id="modal-close">
            <X size={20} />
          </button>
        )}
        <div className={styles.body}>{children}</div>
        {footer && <footer className={styles.footer}>{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}
