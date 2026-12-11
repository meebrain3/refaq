export type Stage = {
  id: string;
  title: string;
  cases: number;
  categoryCount: number;
  readyCount: number;
  // أفاتار المرحلة (PNG بخلفية شفافة) — اختياري، ولو مش موجود بنرجع للبانر
  avatar?: string;
  avatarAspect?: number;
};

export type IndexData = { source?: string; stages: Stage[] };

export type StageRow = {
  file: string;
  name: string;
  link: string;
  w: number;
  h: number;
  icon: string;
  photo: string;
  bg: [string, string];
  // أفاتار الفئة (PNG بخلفية شفافة) — اختياري، ولو مش موجود بنرجع لصورة الأطفال
  avatar?: string;
  avatarAspect?: number;
  // أفاتار متحرك (WebP متحرك بشفافية) — اختياري، ولو مش موجود أو فشل تحميله بنرجع للـ PNG
  motion?: string;
};

export type RowsData = Record<string, StageRow[]>;

export type Age = { id: string; label: string; title: string };

export type LessonContent = Record<string, { science?: string; idea?: string; steps?: string[] }>;

export type Lesson = {
  id: string;
  category?: string;
  title: string;
  icon?: string;
  intro?: string;
  content?: LessonContent;
};

export type Scenario = { title: string; text?: string; options?: { label: string; good?: boolean; reply?: string }[] };

export type CategoryContent = {
  stage: string;
  category: string;
  stageTitle?: string;
  ages?: Age[];
  lessons?: Lesson[];
  scenarios?: Scenario[];
  quickTips?: string[];
  doctorWhen?: string[];
  suggestions?: string[];
  sources?: { label: string; url: string }[];
  mealIdeas?: unknown;
};

export type AssistantReply = {
  id?: string;
  kind?: string;
  answer?: string;
  source?: string;
  ms?: number;
};

export type VideoItem = {
  id: string;
  title: string;
  url?: string;
  thumb?: string;
  duration?: string;
  summary?: string;
};

export type Specialist = {
  name?: string;
  specialty?: string;
  phone?: string;
  whatsapp?: string;
  hours?: string[];
  note?: string;
};
