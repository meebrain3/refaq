import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { ChatIcon, HeartIcon, HomeIcon, ListIcon } from './Icons';

export type Tab = 'home' | 'stages' | 'assistant' | 'saved';

const ITEMS: { key: Tab; label: string; Icon: (p: { color: string }) => React.JSX.Element }[] = [
  { key: 'home', label: 'الرئيسية', Icon: HomeIcon },
  { key: 'stages', label: 'المراحل', Icon: ListIcon },
  { key: 'assistant', label: 'المساعد', Icon: ChatIcon },
  { key: 'saved', label: 'المفضلة', Icon: HeartIcon },
];

export function TabBar({ active, onChange }: { active: Tab; onChange: (tab: Tab) => void }) {
  return (
    <View style={styles.bar}>
      {ITEMS.map(({ key, label, Icon }) => {
        const on = active === key;
        const color = on ? colors.accent : '#A99F90';
        return (
          <Pressable
            key={key}
            onPress={() => onChange(key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={label}
            style={styles.item}
          >
            <Icon color={color} />
            <Text style={[styles.label, { color }, on && styles.labelOn]}>{label}</Text>
            <View style={[styles.dot, on && { backgroundColor: colors.accent }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row-reverse',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 8,
    paddingBottom: 6,
  },
  item: { flex: 1, alignItems: 'center', gap: 3 },
  label: { fontFamily: fonts.medium, fontSize: 11 },
  labelOn: { fontFamily: fonts.semi },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'transparent', marginTop: 1 },
});
