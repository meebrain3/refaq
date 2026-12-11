import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { assetUrl } from '../api';
import { colors, fonts, radius, shadow } from '../theme';
import { KenBurns } from './KenBurns';
import type { StageRow } from '../types';

// صف الفئة: الصورة فوق بعرض الكارت، والاسم والأيقونة تحتها
export function CategoryRow({
  row,
  index = 0,
  onPress,
}: {
  row: StageRow;
  index?: number;
  onPress: () => void;
}) {
  const bg = row.bg?.[0] || colors.surface;
  // الأفاتار (PNG شفاف) لو موجود في البيانات، وإلا صورة الأطفال الأصلية
  const avatar = row.avatar ? assetUrl(row.avatar) : null;
  const avatarAspect = row.avatarAspect || 1;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: bg }, pressed && styles.pressed]}
    >
      <View style={[styles.imageWrap, avatar && styles.imageWrapAvatar]}>
        {avatar ? (
          <View style={[styles.avatarBox, { width: 112 * avatarAspect }]}>
            <KenBurns uri={avatar} fallbackUri={assetUrl(row.photo)} index={index} style={styles.fill} />
          </View>
        ) : (
          <KenBurns uri={assetUrl(row.photo)} index={index} style={styles.photo} />
        )}
      </View>

      <View style={styles.footer}>
        <View style={styles.iconBox}>
          <KenBurns uri={assetUrl(row.icon)} index={index + 1} style={styles.icon} />
        </View>
        <Text style={styles.title}>{row.name}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    overflow: 'hidden',
    marginBottom: 14,
    padding: 8,
    ...shadow,
  },
  pressed: { opacity: 0.9 },
  imageWrap: { borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  imageWrapAvatar: { paddingVertical: 10 },
  // صورة الأطفال: 168×77 في الملف الأصلي — بعرض الكارت كامل وبنفس النسبة (contain) عشان تبان كاملة من غير قص
  photo: { width: '100%', aspectRatio: 168 / 77 },
  avatarBox: { height: 112, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
  footer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
    paddingTop: 10,
    paddingBottom: 4,
  },
  iconBox: { width: 34, height: 24, overflow: 'hidden' },
  icon: { width: '100%', height: '100%' },
  title: {
    flex: 1,
    fontFamily: fonts.semi,
    fontSize: 15.5,
    color: colors.ink,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});
