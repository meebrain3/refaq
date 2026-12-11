import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { HeartIcon } from '../components/Icons';
import { colors, fonts, radius } from '../theme';

// المفضلة: المواقف اللي الأهل بيحفظوها — الحفظ نفسه لسه مش مبني، بس الشكل والحالة الفاضية جاهزين
export function FavoritesScreen() {
  return (
    <ScrollView contentContainerStyle={styles.content} style={styles.screen}>
      <Text style={styles.title}>المفضلة</Text>
      <Text style={styles.sub}>المواقف اللي حفظتها للرجوع السريع</Text>

      <View style={styles.empty}>
        <View style={styles.emptyIcon}>
          <HeartIcon color="#B4596B" />
        </View>
        <Text style={styles.emptyTitle}>مفيش مواقف محفوظة لسه</Text>
        <Text style={styles.emptySub}>لما تحفظ موقف من جوه أي فئة هتلاقيه هنا على طول.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 18, paddingBottom: 40 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink, textAlign: 'right', writingDirection: 'rtl' },
  sub: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.inkSoft,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 4,
    marginBottom: 18,
  },
  empty: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 24,
  },
  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: '#FBE7EA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: { fontFamily: fonts.semi, fontSize: 15, color: colors.ink, textAlign: 'center', writingDirection: 'rtl' },
  emptySub: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    color: colors.muted,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 6,
    lineHeight: 21,
  },
});
