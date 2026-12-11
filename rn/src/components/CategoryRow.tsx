import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { assetUrl } from '../api';
import { colors, fonts, radius, shadow } from '../theme';
import type { StageRow } from '../types';

export function CategoryRow({ row, onPress }: { row: StageRow; onPress: () => void }) {
  const bg = row.bg?.[0] || colors.surface;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, { backgroundColor: bg }, pressed && styles.pressed]}>
      <View style={styles.iconBox}>
        <Image source={{ uri: assetUrl(row.icon) }} style={styles.icon} resizeMode="contain" />
      </View>
      <View style={styles.body}>
        <Text style={styles.title}>{row.name}</Text>
      </View>
      <Image source={{ uri: assetUrl(row.photo) }} style={styles.photo} resizeMode="contain" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    overflow: 'hidden',
    marginBottom: 12,
    minHeight: 84,
    ...shadow,
  },
  pressed: { opacity: 0.85 },
  iconBox: { width: 62, height: 52, marginHorizontal: 10, alignItems: 'center', justifyContent: 'center' },
  icon: { width: '100%', height: '100%' },
  body: { flex: 1, paddingVertical: 10 },
  title: { fontFamily: fonts.semi, fontSize: 15.5, color: colors.ink, textAlign: 'right', writingDirection: 'rtl' },
  // 168×77 في الملف الأصلي — بنسيب النسبة زي ما هي عشان الصورة تبان كاملة
  photo: { width: 96, height: 96 * (77 / 168) },
});
