import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { assetUrl } from '../api';
import { num } from '../format';
import { colors, fonts, radius, shadow } from '../theme';
import type { Stage } from '../types';

// مقاسات بانرات المراحل في public/stages (العرض 800 في كل الصور) — نفس أرقام الويب
const BANNER: Record<string, [number, number]> = {
  '0-2': [800, 228],
  '3-5': [800, 214],
  '6-8': [800, 198],
  '9-11': [800, 195],
  '12-14': [800, 189],
  '15-18': [800, 180],
};

export function StageCard({ stage, onPress }: { stage: Stage; onPress: () => void }) {
  const [w, h] = BANNER[stage.id] ?? [800, 200];
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <Image
        source={{ uri: assetUrl(`stages/${stage.id}.webp`) }}
        style={[styles.banner, { aspectRatio: w / h }]}
        resizeMode="contain"
      />
      <View style={styles.body}>
        <Text style={styles.title}>{stage.title}</Text>
        <Text style={styles.meta}>
          {num(stage.cases)} موقف · {num(stage.categoryCount)} فئة
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    marginBottom: 14,
    ...shadow,
  },
  pressed: { opacity: 0.9 },
  banner: { width: '100%', backgroundColor: colors.surface },
  body: { paddingHorizontal: 14, paddingVertical: 10 },
  title: { fontFamily: fonts.semi, fontSize: 15.5, color: colors.ink, textAlign: 'right', writingDirection: 'rtl' },
  meta: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    marginTop: 3,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});
