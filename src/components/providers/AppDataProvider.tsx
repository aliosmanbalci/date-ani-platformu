"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { getSupabase } from "@/lib/supabase/client";
import { deleteMemoryFiles, signPaths, uploadMemoryFile } from "@/lib/media";
import type { DateIdea, IdeaInput, IdeaStatus, Memory } from "@/lib/types";
import { useWorkspace } from "./WorkspaceProvider";

export interface MemoryWithIdea extends Memory {
  idea: DateIdea;
}

interface IdeaFormState {
  open: boolean;
  idea: DateIdea | null; // null → yeni fikir
  defaultStatus?: IdeaStatus;
}

interface AppDataApi {
  loading: boolean;
  ideas: DateIdea[];
  memories: MemoryWithIdea[]; // yalnızca "gerceklesti" fikirlerin anıları, yeniden eskiye
  mediaUrl: (path: string) => string | undefined;

  addIdea: (input: IdeaInput) => Promise<DateIdea>;
  updateIdea: (id: string, patch: Partial<IdeaInput>) => Promise<void>;
  moveIdea: (id: string, status: IdeaStatus) => Promise<void>;
  deleteIdea: (id: string) => Promise<void>;

  updateMemory: (id: string, patch: Partial<Pick<Memory, "journal_text" | "date_completed">>) => Promise<void>;
  uploadMedia: (memoryId: string, files: File[], onProgress?: (done: number, total: number) => void) => Promise<string[]>;
  removeMedia: (memoryId: string, path: string) => Promise<void>;
  memoryForIdea: (ideaId: string) => MemoryWithIdea | undefined;

  // Global arayüz durumları (her sayfadan açılabilir)
  ideaForm: IdeaFormState;
  openIdeaForm: (idea?: DateIdea | null, defaultStatus?: IdeaStatus) => void;
  closeIdeaForm: () => void;
  openMemoryId: string | null;
  openMemory: (memoryId: string | null) => void;
}

const AppDataContext = createContext<AppDataApi | null>(null);

function upsertById<T extends { id: string }>(list: T[], row: T): T[] {
  const i = list.findIndex((x) => x.id === row.id);
  if (i === -1) return [row, ...list];
  const next = list.slice();
  next[i] = row;
  return next;
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const { workspace } = useWorkspace();
  const wsId = workspace?.id ?? null;

  const [loading, setLoading] = useState(true);
  const [ideas, setIdeas] = useState<DateIdea[]>([]);
  const [rawMemories, setRawMemories] = useState<Memory[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const signedRef = useRef<Set<string>>(new Set());

  const [ideaForm, setIdeaForm] = useState<IdeaFormState>({ open: false, idea: null });
  const [openMemoryId, setOpenMemoryId] = useState<string | null>(null);

  // ---------- İlk yükleme ----------
  const fetchAll = useCallback(async () => {
    if (!wsId) return;
    const sb = getSupabase();
    const [ideasRes, memRes] = await Promise.all([
      sb.from("date_ideas").select("*").eq("workspace_id", wsId).order("created_at", { ascending: false }),
      sb.from("memories").select("*").eq("workspace_id", wsId),
    ]);
    if (ideasRes.data) setIdeas(ideasRes.data as DateIdea[]);
    if (memRes.data) setRawMemories(memRes.data as Memory[]);
    setLoading(false);
  }, [wsId]);

  useEffect(() => {
    // Veriyi Supabase'den çek (harici sistemle senkronizasyon)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchAll();
  }, [fetchAll]);

  // ---------- Realtime: partnerin değişiklikleri anında gelsin ----------
  useEffect(() => {
    if (!wsId) return;
    const sb = getSupabase();
    const channel = sb
      .channel(`data-${wsId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "date_ideas", filter: `workspace_id=eq.${wsId}` },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const id = (payload.old as { id: string }).id;
            setIdeas((l) => l.filter((x) => x.id !== id));
            setRawMemories((l) => l.filter((m) => m.idea_id !== id));
          } else {
            setIdeas((l) => upsertById(l, payload.new as DateIdea));
          }
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "memories", filter: `workspace_id=eq.${wsId}` },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const id = (payload.old as { id: string }).id;
            setRawMemories((l) => l.filter((x) => x.id !== id));
          } else {
            setRawMemories((l) => upsertById(l, payload.new as Memory));
          }
        },
      )
      .subscribe((state) => {
        // Bağlantı koparsa ve geri gelirse kaçırılan değişiklikleri al
        if (state === "SUBSCRIBED") fetchAll();
      });
    return () => {
      sb.removeChannel(channel);
    };
  }, [wsId, fetchAll]);

  // ---------- Medya için imzalı URL'ler ----------
  useEffect(() => {
    const missing = rawMemories.flatMap((m) => m.media_urls).filter((p) => !signedRef.current.has(p));
    if (!missing.length) return;
    missing.forEach((p) => signedRef.current.add(p));
    signPaths(missing)
      .then((map) => setUrls((u) => ({ ...u, ...map })))
      .catch(() => missing.forEach((p) => signedRef.current.delete(p)));
  }, [rawMemories]);

  const mediaUrl = useCallback((path: string) => urls[path], [urls]);

  // ---------- Türetilmiş: fikirle birleştirilmiş anılar ----------
  const memories = useMemo<MemoryWithIdea[]>(() => {
    const byId = new Map(ideas.map((i) => [i.id, i]));
    return rawMemories
      .map((m) => ({ ...m, idea: byId.get(m.idea_id)! }))
      .filter((m) => m.idea && m.idea.status === "gerceklesti")
      .sort((a, b) =>
        a.date_completed === b.date_completed
          ? b.created_at.localeCompare(a.created_at)
          : b.date_completed.localeCompare(a.date_completed),
      );
  }, [ideas, rawMemories]);

  const memoryForIdea = useCallback(
    (ideaId: string) => memories.find((m) => m.idea_id === ideaId),
    [memories],
  );

  // ---------- Fikir işlemleri ----------
  const refreshMemories = useCallback(async () => {
    if (!wsId) return;
    const { data } = await getSupabase().from("memories").select("*").eq("workspace_id", wsId);
    if (data) setRawMemories(data as Memory[]);
  }, [wsId]);

  const addIdea = useCallback(
    async (input: IdeaInput) => {
      if (!wsId) throw new Error("Alan bulunamadı");
      const { data, error } = await getSupabase()
        .from("date_ideas")
        .insert({ ...input, workspace_id: wsId })
        .select()
        .single();
      if (error) throw error;
      setIdeas((l) => upsertById(l, data as DateIdea));
      if (input.status === "gerceklesti") await refreshMemories();
      return data as DateIdea;
    },
    [wsId, refreshMemories],
  );

  const updateIdea = useCallback(
    async (id: string, patch: Partial<IdeaInput>) => {
      const prev = ideas.find((i) => i.id === id);
      if (prev) setIdeas((l) => upsertById(l, { ...prev, ...patch }));
      const { data, error } = await getSupabase().from("date_ideas").update(patch).eq("id", id).select().single();
      if (error) {
        if (prev) setIdeas((l) => upsertById(l, prev));
        throw error;
      }
      setIdeas((l) => upsertById(l, data as DateIdea));
      if (patch.status === "gerceklesti") await refreshMemories();
    },
    [ideas, refreshMemories],
  );

  const moveIdea = useCallback(
    async (id: string, status: IdeaStatus) => {
      const idea = ideas.find((i) => i.id === id);
      if (!idea || idea.status === status) return;
      await updateIdea(id, { status });
    },
    [ideas, updateIdea],
  );

  const deleteIdea = useCallback(
    async (id: string) => {
      const mem = rawMemories.find((m) => m.idea_id === id);
      const prevIdeas = ideas;
      setIdeas((l) => l.filter((x) => x.id !== id));
      const { error } = await getSupabase().from("date_ideas").delete().eq("id", id);
      if (error) {
        setIdeas(prevIdeas);
        throw error;
      }
      setRawMemories((l) => l.filter((m) => m.idea_id !== id));
      if (mem?.media_urls.length) await deleteMemoryFiles(mem.media_urls).catch(() => {});
    },
    [ideas, rawMemories],
  );

  // ---------- Anı işlemleri ----------
  const updateMemory = useCallback<AppDataApi["updateMemory"]>(async (id, patch) => {
    const { data, error } = await getSupabase().from("memories").update(patch).eq("id", id).select().single();
    if (error) throw error;
    setRawMemories((l) => upsertById(l, data as Memory));
  }, []);

  const uploadMedia = useCallback<AppDataApi["uploadMedia"]>(
    async (memoryId, files, onProgress) => {
      if (!wsId) throw new Error("Alan bulunamadı");
      const paths: string[] = [];
      let done = 0;
      onProgress?.(0, files.length);
      // Aynı anda en fazla 3 dosya yükle
      const queue = files.slice();
      const errors: unknown[] = [];
      const worker = async () => {
        while (queue.length) {
          const f = queue.shift()!;
          try {
            paths.push(await uploadMemoryFile(wsId, memoryId, f));
          } catch (e) {
            errors.push(e);
          }
          onProgress?.(++done, files.length);
        }
      };
      await Promise.all([worker(), worker(), worker()]);

      if (paths.length) {
        const { data, error } = await getSupabase().rpc("add_memory_media", {
          p_memory_id: memoryId,
          p_paths: paths,
        });
        if (error) throw error;
        if (data) setRawMemories((l) => upsertById(l, data as Memory));
      }
      if (errors.length && !paths.length) throw errors[0];
      return paths;
    },
    [wsId],
  );

  const removeMedia = useCallback<AppDataApi["removeMedia"]>(async (memoryId, path) => {
    const { data, error } = await getSupabase().rpc("remove_memory_media", {
      p_memory_id: memoryId,
      p_path: path,
    });
    if (error) throw error;
    if (data) setRawMemories((l) => upsertById(l, data as Memory));
    await deleteMemoryFiles([path]).catch(() => {});
  }, []);

  // ---------- Arayüz durumları ----------
  const openIdeaForm = useCallback((idea?: DateIdea | null, defaultStatus?: IdeaStatus) => {
    setIdeaForm({ open: true, idea: idea ?? null, defaultStatus });
  }, []);
  const closeIdeaForm = useCallback(() => setIdeaForm((s) => ({ ...s, open: false })), []);

  const value = useMemo<AppDataApi>(
    () => ({
      loading,
      ideas,
      memories,
      mediaUrl,
      addIdea,
      updateIdea,
      moveIdea,
      deleteIdea,
      updateMemory,
      uploadMedia,
      removeMedia,
      memoryForIdea,
      ideaForm,
      openIdeaForm,
      closeIdeaForm,
      openMemoryId,
      openMemory: setOpenMemoryId,
    }),
    [
      loading,
      ideas,
      memories,
      mediaUrl,
      addIdea,
      updateIdea,
      moveIdea,
      deleteIdea,
      updateMemory,
      uploadMedia,
      removeMedia,
      memoryForIdea,
      ideaForm,
      openIdeaForm,
      closeIdeaForm,
      openMemoryId,
    ],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataApi {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error("useAppData, AppDataProvider içinde kullanılmalı");
  return ctx;
}
