import React from 'react';
import { Image, Pressable, StyleSheet } from 'react-native';
import { assetUrl } from '../api';
import { colors, radius, shadow } from '../theme';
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
  // البانر نفسه فيه عنوان المرحلة والصورة، فبنعرضه كامل زي الويب من غير نص مكرر
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={stage.title}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <Image
        source={{ uri: assetUrl(`stages/${stage.id}.webp`) }}
        style={[styles.banner, { aspectRatio: w / h }]}
        resizeMode="contain"
      />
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
});
