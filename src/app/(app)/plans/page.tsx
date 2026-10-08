"use client";

import { useMemo, useState } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import { useAppData } from "@/components/providers/AppDataProvider";
import { CATEGORIES, STATUSES, categoryMeta } from "@/lib/constants";
import type { IdeaStatus, DateIdea } from "@/lib/types";
import { Plus, GripVertical } from "lucide-react";
import styles from "./Plans.module.css";

export default function PlansPage() {
  const { ideas, moveIdea, openIdeaForm } = useAppData();
  const [filter, setFilter] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor)
  );

  const filteredIdeas = useMemo(() => {
    return filter ? ideas.filter((i) => i.category === filter) : ideas;
  }, [ideas, filter]);

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    
    const activeId = String(active.id);
    const overId = String(over.id);
    
    // Check if dropping on a column
    const overStatus = STATUSES.find(s => s.id === overId)?.id;
    if (overStatus) {
      moveIdea(activeId, overStatus);
      return;
    }

    // Check if dropping on another item
    const overIdea = ideas.find(i => i.id === overId);
    if (overIdea) {
      moveIdea(activeId, overIdea.status);
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className="serif">Keşfet & Planla</h1>
        <p className="muted">Birlikte yapmak istediğiniz her şeyi buraya ekleyin.</p>
        
        <div className={styles.filters}>
          <button
            className={`chip chip-toggle ${!filter ? 'active' : ''}`}
            aria-pressed={!filter}
            onClick={() => setFilter(null)}
          >
            Tümü
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              className={`chip chip-toggle ${filter === c.id ? 'active' : ''}`}
              aria-pressed={filter === c.id}
              onClick={() => setFilter(c.id)}
            >
              <span>{c.emoji}</span> {c.id}
            </button>
          ))}
        </div>
      </header>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <div className={styles.board}>
          {STATUSES.map((status) => {
            const colIdeas = filteredIdeas.filter((i) => i.status === status.id);
            return (
              <div key={status.id} className={styles.column} id={status.id}>
                <div className={styles.colHeader} style={{borderBottomColor: status.color}}>
                  <div className="row">
                    <span>{status.emoji}</span>
                    <h3 style={{fontSize: '1rem'}}>{status.short}</h3>
                  </div>
                  <span className={styles.count}>{colIdeas.length}</span>
                </div>
                
                <SortableContext items={colIdeas.map(i => i.id)} strategy={verticalListSortingStrategy}>
                  <div className={styles.colBody}>
                    {colIdeas.map((idea) => (
                      <IdeaCard key={idea.id} idea={idea} />
                    ))}
                    {colIdeas.length === 0 && (
                      <div className={styles.emptyCol}>
                        <p className="faint">Sürükle bırak...</p>
                      </div>
                    )}
                    <button 
                      className={styles.addBtn}
                      onClick={() => openIdeaForm(null, status.id)}
                    >
                      <Plus size={16} /> Ekle
                    </button>
                  </div>
                </SortableContext>
              </div>
            );
          })}
        </div>
      </DndContext>
    </div>
  );
}

function IdeaCard({ idea }: { idea: DateIdea }) {
  const { openIdeaForm } = useAppData();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: idea.id });
  const cat = categoryMeta(idea.category);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 10 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`${styles.card} ${isDragging ? styles.dragging : ''}`}
      onClick={(e) => {
        // Prevent opening if clicking on the drag handle
        if ((e.target as HTMLElement).closest('.dragHandle')) return;
        openIdeaForm(idea);
      }}
    >
      <div className={styles.cardHeader}>
        <span className={styles.catIndicator} style={{backgroundColor: cat.color}} />
        <span className={styles.catName}>{idea.category}</span>
        <div {...attributes} {...listeners} className={`dragHandle ${styles.dragHandle}`}>
          <GripVertical size={14} />
        </div>
      </div>
      <h4 className={styles.cardTitle}>{idea.title}</h4>
      {(idea.budget_level !== null || idea.duration) && (
        <div className={styles.cardMeta}>
          {idea.budget_level !== null && (
            <span>{idea.budget_level === 0 ? "Ücretsiz" : "₺".repeat(idea.budget_level)}</span>
          )}
          {idea.budget_level !== null && idea.duration && <span>•</span>}
          {idea.duration && <span>{idea.duration}</span>}
        </div>
      )}
    </div>
  );
}
