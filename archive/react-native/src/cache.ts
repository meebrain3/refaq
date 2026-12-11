import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = 'refaq.cache.v1.';

export async function readCache<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function writeCache(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // التخزين ممكن يكون ممتلئ — التطبيق بيكمل
  }
}

/**
 * بيجرب المصادر بالترتيب (API ثم ملف ثابت مثلًا)، وأول ما ينجح بيحفظ النسخة.
 * لو كلها فشلت (نت مقطوع) بيرجع آخر نسخة محفوظة على التليفون.
 */
export async function cachedFetch<T>(
  key: string,
  loaders: Array<() => Promise<T>>,
): Promise<{ data: T; offline: boolean }> {
  for (const load of loaders) {
    try {
      const data = await load();
      if (data) {
        await writeCache(key, data);
        return { data, offline: false };
      }
    } catch {
      // نجرب اللي بعده
    }
  }
  const cached = await readCache<T>(key);
  if (cached) return { data: cached, offline: true };
  throw new Error('مش قادر أحمّل المحتوى، جرب تاني لما يكون فيه نت');
}
