import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { loadVideos } from '../api';
import { BackBar } from '../components/BackBar';
import { VideoIcon } from '../components/Icons';
import { colors, fonts, radius } from '../theme';
import type { VideoItem } from '../types';

// الفيديوهات بتقرا من الـAPI (قراءة عامة) — والأدمن هو اللي بيضيفها
export function VideosScreen({ onBack }: { onBack: () => void }) {
  const [items, setItems] = useState<VideoItem[] | null>(null);

  useEffect(() => {
    let alive = true;
    loadVideos()
      .then((v) => alive && setItems(v))
      .catch(() => alive && setItems([]));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <View style={styles.screen}>
      <BackBar title="فيديوهات توعوية" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sub}>فيديوهات قصيرة من دكتور الأطفال — دقيقة أو دقيقتين للموضوع</Text>

        {items === null ? <ActivityIndicator color={colors.accent} style={styles.loader} /> : null}

        {items && items.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <VideoIcon color={colors.warm} size={26} />
            </View>
            <Text style={styles.emptyTitle}>الفيديوهات هتظهر هنا قريبًا</Text>
            <Text style={styles.emptySub}>
              بنرتّب المحتوى مع دكتور الأطفال، وأول ما ينزل هتلاقيه هنا على طول.
            </Text>
          </View>
        ) : null}

        {(items ?? []).map((v) => (
          <Pressable
            key={v.id}
            onPress={() => v.url && Linking.openURL(v.url)}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
          >
            <View style={styles.thumb}>
              <VideoIcon color={colors.warm} size={22} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{v.title}</Text>
              {v.duration ? <Text style={styles.meta}>{v.duration}</Text> : null}
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 18, paddingBottom: 40 },
  sub: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.inkSoft,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: 16,
    lineHeight: 22,
  },
  loader: { marginTop: 20 },
  empty: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 24,
  },
  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: colors.warmSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: { fontFamily: fonts.semi, fontSize: 15, color: colors.ink, textAlign: 'center', writingDirection: 'rtl' },
  emptySub: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    color: colors.muted,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 6,
    lineHeight: 21,
  },
  card: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
    marginBottom: 10,
  },
  thumb: {
    width: 56,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.warmSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: fonts.semi, fontSize: 14.5, color: colors.ink, textAlign: 'right', writingDirection: 'rtl' },
  meta: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 2,
  },
});
