import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { assetUrl } from '../api';
import { colors, fonts, radius, shadow } from '../theme';
import type { StageRow } from '../types';

export function CategoryRow({ row, onPress }: { row: StageRow; onPress: () => void }) {
  const bg = row.bg?.[0] || colors.surface;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, { backgroundColor: bg }, pressed && styles.pressed]}>
      <Image source={{ uri: assetUrl(row.icon) }} style={styles.icon} resizeMode="contain" />
      <View style={styles.body}>
        <Text style={styles.title}>{row.name}</Text>
      </View>
      <Image source={{ uri: assetUrl(row.photo) }} style={styles.photo} resizeMode="cover" />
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
  icon: { width: 46, height: 46, marginHorizontal: 12 },
  body: { flex: 1, paddingVertical: 10 },
  title: { fontFamily: fonts.semi, fontSize: 15.5, color: colors.ink, textAlign: 'right', writingDirection: 'rtl' },
  photo: { width: 92, height: 84 },
});
