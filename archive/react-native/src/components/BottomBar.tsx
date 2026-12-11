import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { Breathe } from './Breathe';
import { ChatIcon, DoctorIcon, HeartIcon, ListIcon, VideoIcon } from './Icons';

export type Tab = 'stages' | 'specialist' | 'videos' | 'saved' | 'assistant';

const RIGHT: { key: Tab; label: string; Icon: (p: { color: string }) => React.JSX.Element }[] = [
  { key: 'specialist', label: 'متخصص', Icon: DoctorIcon },
  { key: 'videos', label: 'فيديوهات', Icon: VideoIcon },
];

const LEFT: { key: Tab; label: string; Icon: (p: { color: string }) => React.JSX.Element }[] = [
  { key: 'saved', label: 'المفضلة', Icon: HeartIcon },
  { key: 'assistant', label: 'المساعد', Icon: ChatIcon },
];

// شريط التنقل: المراحل في النص بالظبط، وعلى يمينها المتخصص والفيديوهات، وعلى شمالها المفضلة والمساعد.
// كل الأيقونات بتتقسم بالـflex على المساحة الحقيقية (minWidth: 0) فمفيش حاجة تخرج بره الشاشة على أي مقاس.
export function BottomBar({
  activeTab,
  onSelect,
}: {
  activeTab: Tab;
  onSelect: (tab: Tab) => void;
}) {
  const item = ({ key, label, Icon }: { key: Tab; label: string; Icon: (p: { color: string }) => React.JSX.Element }) => {
    const on = activeTab === key;
    const color = on ? colors.accent : '#A99F90';
    return (
      <Pressable
        key={key}
        onPress={() => onSelect(key)}
        style={styles.slot}
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        accessibilityLabel={label}
      >
        <Breathe index={RIGHT.findIndex((r) => r.key === key) >= 0 ? RIGHT.findIndex((r) => r.key === key) : 2 + LEFT.findIndex((r) => r.key === key)} amount={1.5}>
          <Icon color={color} />
        </Breathe>
        <Text style={[styles.label, { color }, on && styles.labelOn]} numberOfLines={1} ellipsizeMode="tail">
          {label}
        </Text>
        <View style={[styles.dot, on && { backgroundColor: colors.accent }]} />
      </Pressable>
    );
  };

  return (
    <View style={styles.bar}>
      {RIGHT.map(item)}

      <Pressable
        onPress={() => onSelect('stages')}
        style={styles.center}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === 'stages' }}
        accessibilityLabel="المراحل"
      >
        <Breathe index={2} amount={1.5}>
          <View style={styles.centerBtn}>
            <ListIcon color="#fff" />
          </View>
        </Breathe>
        <Text style={[styles.centerLabel, activeTab === 'stages' && { color: colors.accent }]}>المراحل</Text>
      </Pressable>

      {LEFT.map(item)}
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
    paddingTop: 8,
    paddingBottom: 10,
    paddingHorizontal: 4,
    width: '100%',
    overflow: 'hidden',
  },
  slot: { flex: 1, minWidth: 0, alignItems: 'center', gap: 3 },
  label: { fontFamily: fonts.medium, fontSize: 10, maxWidth: '100%', writingDirection: 'rtl' },
  labelOn: { fontFamily: fonts.semi },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'transparent', marginTop: 1 },
  center: { width: 64, alignItems: 'center', gap: 2 },
  centerBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -20,
    borderWidth: 3,
    borderColor: colors.surface,
  },
  centerLabel: { fontFamily: fonts.semi, fontSize: 10, color: colors.muted, writingDirection: 'rtl' },
});
