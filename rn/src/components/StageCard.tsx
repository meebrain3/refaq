import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { assetUrl } from '../api';
import { colors, fonts, radius, shadow } from '../theme';
import type { Stage } from '../types';

export function StageCard({ stage, onPress }: { stage: Stage; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <Image source={{ uri: assetUrl(`stages/${stage.id}.webp`) }} style={styles.photo} resizeMode="cover" />
      <View style={styles.body}>
        <Text style={styles.title}>{stage.title}</Text>
        <Text style={styles.meta}>
          {stage.cases.toLocaleString('ar-EG')} موقف · {stage.categoryCount} فئة
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    marginBottom: 14,
    ...shadow,
  },
  pressed: { opacity: 0.85 },
  photo: { width: 104, height: 96 },
  body: { flex: 1, paddingHorizontal: 14, paddingVertical: 12 },
  title: { fontFamily: fonts.semi, fontSize: 16, color: colors.ink, textAlign: 'right', writingDirection: 'rtl' },
  meta: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.muted, marginTop: 4, textAlign: 'right', writingDirection: 'rtl' },
});
