import type { IdeaStatus } from "./types";

export const CATEGORIES = [
  { id: "Yemek", emoji: "🍝", color: "hsl(22, 95%, 76%)" },
  { id: "Kahve & Tatlı", emoji: "🧁", color: "hsl(330, 85%, 78%)" },
  { id: "Etkinlik", emoji: "🎟️", color: "hsl(268, 75%, 80%)" },
  { id: "Sinema", emoji: "🎬", color: "hsl(210, 80%, 76%)" },
  { id: "Doğa", emoji: "🌿", color: "hsl(150, 50%, 68%)" },
  { id: "Seyahat", emoji: "✈️", color: "hsl(190, 70%, 70%)" },
  { id: "Evde", emoji: "🏠", color: "hsl(40, 82%, 72%)" },
  { id: "Diğer", emoji: "✨", color: "hsl(345, 92%, 74%)" },
] as const;

export function categoryMeta(id: string) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}

export const STATUSES: {
  id: IdeaStatus;
  label: string;
  short: string;
  emoji: string;
  color: string;
  soft: string;
}[] = [
  { id: "fikir", label: "Fikir Aşamasında", short: "Fikir", emoji: "💭", color: "var(--lavender)", soft: "var(--lavender-soft)" },
  { id: "planlandi", label: "Planlandı / Yakında", short: "Planlandı", emoji: "📅", color: "var(--peach)", soft: "var(--peach-soft)" },
  { id: "gerceklesti", label: "Gerçekleşti", short: "Gerçekleşti", emoji: "💞", color: "var(--rose)", soft: "var(--rose-soft)" },
];

export function statusMeta(id: IdeaStatus) {
  return STATUSES.find((s) => s.id === id)!;
}

export const BUDGETS = [
  { level: 0, label: "Ücretsiz" },
  { level: 1, label: "₺" },
  { level: 2, label: "₺₺" },
  { level: 3, label: "₺₺₺" },
];

export const DURATIONS = ["1-2 saat", "Yarım gün", "Tam gün", "Hafta sonu", "Birkaç gün"];

export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const MEDIA_BUCKET = "memories";
