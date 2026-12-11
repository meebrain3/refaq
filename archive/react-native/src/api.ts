import { cachedFetch } from './cache';
import type { AssistantReply, CategoryContent, IndexData, RowsData, Specialist, Stage, VideoItem } from './types';

export const SITE = 'https://refaq.pages.dev';
export const API = 'https://refaq-api.meebrain3.workers.dev';

export function assetUrl(path: string): string {
  if (!path) return '';
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE}/${path.replace(/^\/+/, '')}`;
}

/**
 * الأفاتار: PNG بخلفية شفافة بيجي من مصدر البيانات (حقل avatar).
 * لو الحقل مش موجود → بنستخدم الصورة الأصلية على طول (من غير طلب فاشل).
 * ولو الحقل موجود والملف نفسه مش موجود → KenBurns بيرجع للصورة الأصلية عند أول onError.
 */
export function avatarUri(avatar?: string): string | null {
  return avatar ? assetUrl(avatar) : null;
}

async function getJson<T>(url: string, timeoutMs = 15000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

const siteJson = <T,>(path: string) => () => getJson<T>(assetUrl(path));

export function loadIndex() {
  return cachedFetch<IndexData>('index', [siteJson<IndexData>('data/index.json')]);
}

export function loadStage(stageId: string) {
  return cachedFetch<Stage>('stage.' + stageId, [siteJson<Stage>(`data/stage-${stageId}.json`)]);
}

export function loadRows(stageId: string) {
  return cachedFetch<RowsData>('rows.' + stageId, [
    siteJson<RowsData>('data/stage-rows.json'),
    () => getJson<RowsData>(`${SITE}/data/stage-rows.json`),
  ]);
}

/**
 * محتوى الفئة: نفس اللي الويب بيقراه.
 * الأول API الـ worker، وبعدين ملف المحتوى الثابت في الموقع (شغال أوفلاين بعد أول مرة)،
 * وآخر حاجة النسخة المحفوظة على التليفون.
 */
export function loadCategoryContent(stage: string, category: string, file: string) {
  return cachedFetch<CategoryContent>(`content.${stage}.${file}`, [
    () => getJson<CategoryContent>(`${API}/api/assistant/content?stage=${encodeURIComponent(stage)}&category=${encodeURIComponent(category)}`),
    siteJson<CategoryContent>(`data/assistant/${stage}/${file}.json`),
  ]);
}

export async function askAssistant(params: {
  stage: string;
  category: string;
  age: string;
  question: string;
}): Promise<AssistantReply> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const res = await fetch(`${API}/api/assistant/ask`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(params),
    });
    const text = await res.text();
    const data = text ? (JSON.parse(text) as AssistantReply & { detail?: string; error?: string }) : null;
    if (!res.ok) throw new Error(data?.detail || data?.error || `HTTP ${res.status}`);
    return data ?? { answer: '' };
  } finally {
    clearTimeout(timer);
  }
}

// الفيديوهات وبيانات المتخصص: نفس worker الـ refaq-api (قراءة عامة)، والكتابة من لوحة الأدمن بس.
export async function loadVideos(): Promise<VideoItem[]> {
  const data = await getJson<{ items?: VideoItem[] } | VideoItem[]>(`${API}/api/videos`, 12000);
  return Array.isArray(data) ? data : data.items ?? [];
}

export async function loadSpecialist(): Promise<Specialist | null> {
  const data = await getJson<{ specialist?: Specialist } | Specialist>(`${API}/api/specialist`, 12000);
  const value = 'specialist' in data ? (data as { specialist?: Specialist }).specialist : (data as Specialist);
  if (!value || !value.name) return null;
  return value;
}
