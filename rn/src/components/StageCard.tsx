import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { assetUrl } from '../api';
import { num } from '../format';
import { colors, fonts, radius, shadow } from '../theme';
import { Breathe } from './Breathe';
import { KenBurns } from './KenBurns';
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

export function StageCard({
  stage,
  index = 0,
  onPress,
}: {
  stage: Stage;
  index?: number;
  onPress: () => void;
}) {
  const [w, h] = BANNER[stage.id] ?? [800, 200];
  const banner = assetUrl(`stages/${stage.id}.webp`);
  const avatar = stage.avatar ? assetUrl(stage.avatar) : null;
  const avatarAspect = stage.avatarAspect || 1;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={stage.title}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {avatar ? (
        // الأفاتار بدل البانر: الصورة الشفافة + عنوان المرحلة كنص (البانر كان حاطط النص جواه)
        <View style={styles.avatarCard}>
          <Breathe index={index} amount={2.5} style={[styles.avatarBox, { width: 120 * avatarAspect }]}>
            <KenBurns uri={avatar} fallbackUri={banner} index={index} style={styles.avatarImg} />
          </Breathe>
          <View style={styles.avatarBody}>
            <Text style={styles.avatarTitle}>{stage.title}</Text>
            <Text style={styles.avatarMeta}>
              {num(stage.cases)} موقف · {num(stage.categoryCount)} فئة
            </Text>
          </View>
        </View>
      ) : (
        // البانر نفسه فيه عنوان المرحلة والصورة، فبنعرضه كامل زي الويب من غير نص مكرر
        <KenBurns uri={banner} index={index} style={[styles.banner, { aspectRatio: w / h }]} />
      )}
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
  avatarCard: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, padding: 12, minHeight: 144 },
  avatarBox: { height: 120, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarImg: { width: '100%', height: '100%' },
  avatarBody: { flex: 1 },
  avatarTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink, textAlign: 'right', writingDirection: 'rtl' },
  avatarMeta: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 4,
  },
});
