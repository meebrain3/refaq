import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { BackBar } from '../components/BackBar';
import { Brand } from '../components/Brand';
import { colors, fonts, radius } from '../theme';

export function AboutScreen({ onBack }: { onBack: () => void }) {
  return (
    <View style={styles.screen}>
      <BackBar title="عن التطبيق" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Brand size={34} />
          <Text style={styles.text}>
            براعم دليل بسيط للأهل: اختار عمر طفلك والموقف اللي بتمر بيه، وخد خطة عملية بهدوء.
          </Text>
          <Text style={styles.text}>
            المحتوى مبني على خريطة تصنيف كلام الأهل، وبيتحدّث من غير ما تحدّث التطبيق من المتجر.
          </Text>
          <Text style={styles.small}>الإصدار 1.0.0</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 18, paddingBottom: 40 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 20,
  },
  text: {
    fontFamily: fonts.regular,
    fontSize: 13.5,
    color: colors.inkSoft,
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 24,
    marginTop: 12,
  },
  small: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 16,
  },
});
