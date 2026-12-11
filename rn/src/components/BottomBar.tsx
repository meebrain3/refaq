import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { assetUrl, loadRows } from '../api';
import { colors, fonts } from '../theme';
import { ListIcon } from './Icons';
import type { StageRow } from '../types';

export type Tab = 'stages' | 'category' | 'all';

// شريط تحت: أيقونات أهم الفئات، وأيقونة «المراحل» في النص بالظبط ومرتفعة شوية.
// الـ17 فئة كتير على شريط واحد، فبنعرض 3 من كل ناحية + «الكل» في الطرف.
export function BottomBar({
  stageId,
  activeTab,
  activeFile,
  onOpenStages,
  onOpenCategory,
  onOpenAll,
}: {
  stageId: string;
  activeTab: Tab;
  activeFile?: string;
  onOpenStages: () => void;
  onOpenCategory: (row: StageRow) => void;
  onOpenAll: () => void;
}) {
  const [rows, setRows] = useState<StageRow[]>([]);

  useEffect(() => {
    let alive = true;
    loadRows(stageId)
      .then(({ data }) => alive && setRows((data[stageId] ?? []).slice(0, 6)))
      .catch(() => alive && setRows([]));
    return () => {
      alive = false;
    };
  }, [stageId]);

  const right = rows.slice(0, 3);
  const left = rows.slice(3, 6);

  const item = (row: StageRow) => {
    const on = activeTab === 'category' && activeFile === row.file;
    return (
      <Pressable key={row.file} onPress={() => onOpenCategory(row)} style={styles.slot} accessibilityLabel={row.name}>
        <View style={[styles.iconWrap, { backgroundColor: row.bg?.[0] ?? colors.surface }, on && styles.iconWrapOn]}>
          <Image
            source={{ uri: assetUrl(row.avatar ?? row.photo) }}
            style={styles.icon}
            resizeMode="contain"
          />
        </View>
        <Text style={[styles.label, on && styles.labelOn]} numberOfLines={1} ellipsizeMode="tail">
          {row.name}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.bar}>
      {/* مسافة مساوية لـ«الكل» على الطرف التاني عشان «المراحل» تفضل في النص بالظبط */}
      <View style={styles.sideSpacer} />

      <View style={styles.group}>{right.map(item)}</View>

      <Pressable onPress={onOpenStages} style={styles.center} accessibilityLabel="المراحل">
        <View style={[styles.centerBtn, activeTab === 'stages' && styles.centerBtnOn]}>
          <ListIcon color="#fff" />
        </View>
        <Text style={[styles.centerLabel, activeTab === 'stages' && { color: colors.accent }]}>المراحل</Text>
      </Pressable>

      <View style={styles.group}>{left.map(item)}</View>

      <Pressable onPress={onOpenAll} style={styles.allSlot} accessibilityLabel="كل الفئات">
        <View style={styles.allIcon}>
          <Text style={styles.allPlus}>+</Text>
        </View>
        <Text style={styles.allLabel}>الكل</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-end',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 6,
    paddingBottom: 8,
    paddingHorizontal: 2,
    width: '100%',
    overflow: 'hidden',
  },
  // الأيقونات بتتقسم على المساحة الحقيقية — مفيش عرض ثابت يخرج بره الشاشة
  group: { flex: 1, minWidth: 0, flexDirection: 'row-reverse', alignItems: 'flex-end' },
  slot: { flex: 1, minWidth: 0, alignItems: 'center', gap: 2 },
  iconWrap: {
    width: 36,
    height: 30,
    borderRadius: 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  iconWrapOn: { borderColor: colors.accent },
  icon: { width: '100%', height: '100%' },
  label: { fontFamily: fonts.regular, fontSize: 8, color: colors.muted, writingDirection: 'rtl', maxWidth: '100%' },
  labelOn: { color: colors.accent, fontFamily: fonts.semi },
  center: { width: 56, alignItems: 'center', gap: 2 },
  centerBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -18,
    borderWidth: 3,
    borderColor: colors.surface,
  },
  centerBtnOn: { backgroundColor: colors.accent },
  centerLabel: { fontFamily: fonts.semi, fontSize: 9.5, color: colors.muted, writingDirection: 'rtl' },
  sideSpacer: { width: 30 },
  allSlot: { width: 30, alignItems: 'center', gap: 2 },
  allIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  allPlus: { fontFamily: fonts.bold, fontSize: 14, color: colors.inkSoft, marginTop: -2 },
  allLabel: { fontFamily: fonts.regular, fontSize: 8, color: colors.muted, writingDirection: 'rtl' },
});
