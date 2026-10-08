export type IdeaStatus = "fikir" | "planlandi" | "gerceklesti";

export interface Workspace {
  id: string;
  name: string;
  invite_code: string;
  created_by: string;
  created_at: string;
}

export interface Member {
  workspace_id: string;
  user_id: string;
  display_name: string;
  joined_at: string;
}

export interface DateIdea {
  id: string;
  workspace_id: string;
  title: string;
  description: string | null;
  category: string;
  status: IdeaStatus;
  budget_level: number | null;
  duration: string | null;
  planned_date: string | null; // YYYY-MM-DD
  created_by: string | null;
  created_at: string;
}

export interface Memory {
  id: string;
  idea_id: string;
  workspace_id: string;
  journal_text: string;
  media_urls: string[]; // Storage yolları
  date_completed: string; // YYYY-MM-DD
  created_at: string;
  updated_at: string;
}

export type IdeaInput = Pick<
  DateIdea,
  "title" | "description" | "category" | "status" | "budget_level" | "duration" | "planned_date"
>;
