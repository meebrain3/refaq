import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius } from '../theme';
import type { Stage } from '../types';

// بانر المراحل في أول الشاشة الرئيسية: كل المراحل في صف واحد، كل واحدة قابلة للضغط
// وبتفتح صفحة المرحلة. العناصر بتتوزّع على العرض (flex:1 + minWidth:0) عشان
// يشتغل سواء المراحل 5 أو 6 من غير ما يطلع بره الشاشة.
const LRM = '\u200E';

function rangeOf(id: string) {
  const [a, b] = String(id).split('-');
  return b ? `${a}–${b}` : String(id);
}

export function StagesBanner({ stages, onOpen }: { stages: Stage[]; onOpen: (stage: Stage) => void }) {
  if (!stages.length) return null;

  return (
    <View style={styles.card}>
      <Text style={styles.overline}>دليل بسيط للأهل</Text>
      <Text style={styles.title}>اختار عمر الطفل</Text>

      <View style={styles.row}>
        {stages.map((stage) => (
          <Pressable
            key={stage.id}
            onPress={() => onOpen(stage)}
            accessibilityRole="button"
            accessibilityLabel={stage.title}
            style={({ pressed }) => [styles.cell, pressed && styles.cellPressed]}
          >
            <Text style={styles.range} numberOfLines={1}>
              {`${LRM}${rangeOf(stage.id)}${LRM}`}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {`${LRM}${stage.categoryCount ?? 0}${LRM} فئة`}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 10,
    paddingTop: 12,
    paddingBottom: 10,
    marginHorizontal: 18,
    marginTop: 14,
  },
  overline: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.muted,
    textAlign: 'right',
    writingDirection: 'rtl',
    paddingHorizontal: 4,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 19,
    color: colors.ink,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 2,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  row: { flexDirection: 'row-reverse', gap: 6 },
  cell: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 2,
    borderRadius: 15,
    backgroundColor: '#F7F2EA',
    borderWidth: 1,
    borderColor: '#EFE7DA',
  },
  cellPressed: { backgroundColor: '#F1E9DC', opacity: 0.95 },
  range: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.ink,
    writingDirection: 'ltr',
  },
  meta: {
    fontFamily: fonts.regular,
    fontSize: 9,
    color: colors.muted,
    marginTop: 2,
    writingDirection: 'rtl',
  },
});
