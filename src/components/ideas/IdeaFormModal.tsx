"use client";

import { useEffect, useState } from "react";
import { Check, CalendarDays, Coins, Clock } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { useAppData } from "@/components/providers/AppDataProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { CATEGORIES, STATUSES, BUDGETS, DURATIONS } from "@/lib/constants";
import type { IdeaStatus, IdeaInput } from "@/lib/types";
import { errorMessage } from "@/lib/supabase/client";
import styles from "./IdeaFormModal.module.css";

const INIT: IdeaInput = {
  title: "",
  description: "",
  category: "Etkinlik",
  status: "fikir",
  budget_level: null,
  duration: null,
  planned_date: null,
};

export default function IdeaFormModal() {
  const { ideaForm: { open, idea, defaultStatus }, closeIdeaForm, addIdea, updateIdea } = useAppData();
  const { toast, error } = useToast();
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState<IdeaInput>(INIT);

  useEffect(() => {
    if (open) {
      if (idea) {
        setForm({
          title: idea.title,
          description: idea.description || "",
          category: idea.category,
          status: idea.status,
          budget_level: idea.budget_level,
          duration: idea.duration,
          planned_date: idea.planned_date,
        });
      } else {
        setForm({ ...INIT, status: defaultStatus ?? "fikir" });
      }
    }
  }, [open, idea, defaultStatus]);

  const submit = async () => {
    if (!form.title.trim()) return;
    setBusy(true);
    try {
      const isCreate = !idea;
      const cleanForm = { ...form, title: form.title.trim(), description: form.description?.trim() || null };
      if (isCreate) {
        await addIdea(cleanForm);
        toast("Yeni fikir eklendi! 🌟");
      } else {
        await updateIdea(idea.id, cleanForm);
      }
      closeIdeaForm();
    } catch (e) {
      error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={closeIdeaForm} title={idea ? "Fikri Düzenle" : "Yeni Fikir"} labelledBy="idea-form-title">
      <div className="stack">
        <label className="field">
          <span className="field-label sr-only">Başlık</span>
          <input
            className={`input ${styles.titleInput}`}
            placeholder="Ne yapmak istersin?"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            maxLength={120}
            autoFocus
            id="idea-title"
          />
        </label>

        <label className="field">
          <span className="field-label sr-only">Açıklama veya link (isteğe bağlı)</span>
          <textarea
            className="input"
            placeholder="Detaylar, mekan linki, vs. (isteğe bağlı)"
            value={form.description ?? ""}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            id="idea-description"
          />
        </label>

        <section>
          <span className="field-label" style={{ marginBottom: 8, display: "block" }}>
            Kategori
          </span>
          <div className={styles.chipsWrap}>
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`chip chip-toggle`}
                aria-pressed={form.category === c.id}
                onClick={() => setForm({ ...form, category: c.id })}
              >
                <span>{c.emoji}</span> {c.id}
              </button>
            ))}
          </div>
        </section>

        <div className={styles.grid}>
          <label className="field">
            <span className="field-label">Durum</span>
            <div className={styles.selectWrap}>
              <select
                className={`input ${styles.select}`}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as IdeaStatus })}
                id="idea-status"
              >
                {STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </label>

          {form.status !== "fikir" && (
            <label className="field">
              <span className="field-label">Tarih</span>
              <div className={styles.selectWrap}>
                <CalendarDays size={16} className={styles.selectIcon} />
                <input
                  type="date"
                  className={`input ${styles.select}`}
                  style={{ paddingLeft: 38 }}
                  value={form.planned_date ?? ""}
                  onChange={(e) => setForm({ ...form, planned_date: e.target.value || null })}
                  id="idea-date"
                />
              </div>
            </label>
          )}

          <label className="field">
            <span className="field-label">Bütçe</span>
            <div className={styles.selectWrap}>
              <Coins size={16} className={styles.selectIcon} />
              <select
                className={`input ${styles.select}`}
                style={{ paddingLeft: 38 }}
                value={form.budget_level ?? ""}
                onChange={(e) => setForm({ ...form, budget_level: e.target.value ? Number(e.target.value) : null })}
                id="idea-budget"
              >
                <option value="">Belirtilmedi</option>
                {BUDGETS.map((b) => (
                  <option key={b.level} value={b.level}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>
          </label>

          <label className="field">
            <span className="field-label">Süre</span>
            <div className={styles.selectWrap}>
              <Clock size={16} className={styles.selectIcon} />
              <select
                className={`input ${styles.select}`}
                style={{ paddingLeft: 38 }}
                value={form.duration ?? ""}
                onChange={(e) => setForm({ ...form, duration: e.target.value || null })}
                id="idea-duration"
              >
                <option value="">Belirtilmedi</option>
                {DURATIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </label>
        </div>

        <button
          className="btn btn-primary btn-lg btn-block"
          onClick={submit}
          disabled={!form.title.trim() || busy}
          style={{ marginTop: 10 }}
          id="idea-save"
        >
          {busy ? <span className="spinner" /> : <><Check size={18} /> {idea ? "Kaydet" : "Ekle"}</>}
        </button>
      </div>
    </Modal>
  );
}
