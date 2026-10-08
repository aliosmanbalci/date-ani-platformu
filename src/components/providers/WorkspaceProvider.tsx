"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import type { Member, Workspace } from "@/lib/types";

/**
 * loading      → oturum kontrol ediliyor
 * unconfigured → .env doldurulmamış
 * signedOut    → giriş yapılmamış (giriş / kayıt ekranı)
 * noWorkspace  → giriş yapılmış ama henüz bir alana katılmamış
 * recovery     → şifre sıfırlama bağlantısından gelindi, yeni şifre bekleniyor
 * ready        → her şey hazır
 */
export type Status = "loading" | "unconfigured" | "signedOut" | "noWorkspace" | "recovery" | "ready";

interface WorkspaceApi {
  status: Status;
  userId: string | null;
  email: string | null;
  /** Kayıt sırasında girilen isim (alan oluştururken/katılırken ön doldurma için) */
  suggestedName: string;
  workspace: Workspace | null;
  members: Member[];
  me: Member | null;
  partner: Member | null;
  signIn: (email: string, password: string) => Promise<void>;
  /** needsConfirmation=true ise kullanıcının e-postasındaki bağlantıya tıklaması gerekir */
  signUp: (name: string, email: string, password: string) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  createWorkspace: (displayName: string, spaceName?: string) => Promise<void>;
  joinWorkspace: (code: string, displayName: string) => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
  leaveWorkspace: () => Promise<void>;
  reload: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceApi | null>(null);

const siteUrl = () => (typeof window !== "undefined" ? window.location.origin : "");

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>(isSupabaseConfigured ? "loading" : "unconfigured");
  const [user, setUser] = useState<User | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const recoveringRef = useRef(false);

  const resetState = useCallback((next: Status) => {
    setWorkspace(null);
    setMembers([]);
    setStatus(next);
  }, []);

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const sb = getSupabase();
    const { data } = await sb.auth.getSession();
    let current = data.session?.user ?? null;

    // Eski sürümden kalan anonim oturumları kapat: artık e-posta + şifre ile giriş var.
    if (current?.is_anonymous) {
      await sb.auth.signOut();
      current = null;
    }

    setUser(current);
    if (!current) return resetState("signedOut");
    if (recoveringRef.current) return resetState("recovery");

    const { data: mine } = await sb
      .from("workspace_members")
      .select("workspace_id")
      .eq("user_id", current.id)
      .maybeSingle();

    if (!mine) return resetState("noWorkspace");

    const [{ data: ws }, { data: mem }] = await Promise.all([
      sb.from("workspaces").select("*").eq("id", mine.workspace_id).single(),
      sb.from("workspace_members").select("*").eq("workspace_id", mine.workspace_id).order("joined_at"),
    ]);
    setWorkspace(ws as Workspace);
    setMembers((mem ?? []) as Member[]);
    setStatus("ready");
  }, [resetState]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    // İlk yükleme: Supabase oturumunu localStorage'dan okuyup alanı getirir.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load().catch(() => setStatus("signedOut"));

    // Giriş / çıkış / e-posta onayı / şifre sıfırlama olaylarını dinle
    const { data: sub } = getSupabase().auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") recoveringRef.current = true;
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "PASSWORD_RECOVERY" || event === "USER_UPDATED") {
        // Supabase, callback içinde başka auth çağrısı yapılmasını önermez → bir sonraki tick'e ertele
        setTimeout(() => {
          load().catch(() => setStatus("signedOut"));
        }, 0);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [load]);

  // Partner katıldığında / ismini değiştirdiğinde üyeleri canlı güncelle
  useEffect(() => {
    if (status !== "ready" || !workspace) return;
    const sb = getSupabase();
    const channel = sb
      .channel(`members-${workspace.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "workspace_members", filter: `workspace_id=eq.${workspace.id}` },
        async () => {
          const { data } = await sb
            .from("workspace_members")
            .select("*")
            .eq("workspace_id", workspace.id)
            .order("joined_at");
          setMembers((data ?? []) as Member[]);
        },
      )
      .subscribe();
    return () => {
      sb.removeChannel(channel);
    };
  }, [status, workspace]);

  // ---------------- Kimlik doğrulama ----------------
  const signIn = useCallback(
    async (email: string, password: string) => {
      const { error } = await getSupabase().auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      await load();
    },
    [load],
  );

  const signUp = useCallback(
    async (name: string, email: string, password: string) => {
      const { data, error } = await getSupabase().auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { display_name: name.trim() },
          emailRedirectTo: siteUrl(),
        },
      });
      if (error) throw error;
      // Supabase, kayıtlı bir e-posta için hata vermek yerine boş "identities" döndürür
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        throw new Error("User already registered");
      }
      if (!data.session) return { needsConfirmation: true };
      await load();
      return { needsConfirmation: false };
    },
    [load],
  );

  const signOut = useCallback(async () => {
    await getSupabase().auth.signOut();
    recoveringRef.current = false;
    setUser(null);
    resetState("signedOut");
  }, [resetState]);

  const sendPasswordReset = useCallback(async (email: string) => {
    const { error } = await getSupabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: siteUrl() });
    if (error) throw error;
  }, []);

  const updatePassword = useCallback(
    async (password: string) => {
      const { error } = await getSupabase().auth.updateUser({ password });
      if (error) throw error;
      recoveringRef.current = false;
      await load();
    },
    [load],
  );

  // ---------------- Alan işlemleri ----------------
  const createWorkspace = useCallback(
    async (displayName: string, spaceName?: string) => {
      const { error } = await getSupabase().rpc("create_workspace", {
        p_display_name: displayName,
        p_name: spaceName ?? null,
      });
      if (error) throw error;
      await load();
    },
    [load],
  );

  const joinWorkspace = useCallback(
    async (code: string, displayName: string) => {
      const { error } = await getSupabase().rpc("join_workspace", {
        p_code: code,
        p_display_name: displayName,
      });
      if (error) throw error;
      await load();
    },
    [load],
  );

  const updateDisplayName = useCallback(
    async (name: string) => {
      if (!user || !workspace) return;
      const { error } = await getSupabase()
        .from("workspace_members")
        .update({ display_name: name.trim() })
        .eq("user_id", user.id);
      if (error) throw error;
      setMembers((m) => m.map((x) => (x.user_id === user.id ? { ...x, display_name: name.trim() } : x)));
    },
    [user, workspace],
  );

  /** Alandan ayrılır ama hesap açık kalır (yeni alan kurabilir / başka koda katılabilir). */
  const leaveWorkspace = useCallback(async () => {
    const { error } = await getSupabase().rpc("leave_workspace");
    if (error) throw error;
    resetState("noWorkspace");
  }, [resetState]);

  const value = useMemo<WorkspaceApi>(() => {
    const userId = user?.id ?? null;
    const me = members.find((m) => m.user_id === userId) ?? null;
    const partner = members.find((m) => m.user_id !== userId) ?? null;
    const metaName = (user?.user_metadata?.display_name as string | undefined) ?? "";
    return {
      status,
      userId,
      email: user?.email ?? null,
      suggestedName: metaName,
      workspace,
      members,
      me,
      partner,
      signIn,
      signUp,
      signOut,
      sendPasswordReset,
      updatePassword,
      createWorkspace,
      joinWorkspace,
      updateDisplayName,
      leaveWorkspace,
      reload: load,
    };
  }, [
    status,
    user,
    workspace,
    members,
    signIn,
    signUp,
    signOut,
    sendPasswordReset,
    updatePassword,
    createWorkspace,
    joinWorkspace,
    updateDisplayName,
    leaveWorkspace,
    load,
  ]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceApi {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace, WorkspaceProvider içinde kullanılmalı");
  return ctx;
}
