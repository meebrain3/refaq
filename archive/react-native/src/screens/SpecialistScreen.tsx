import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { loadSpecialist } from '../api';
import { BackBar } from '../components/BackBar';
import { DoctorIcon } from '../components/Icons';
import { num } from '../format';
import { colors, fonts, radius } from '../theme';
import type { Specialist } from '../types';

// بيانات المتخصص بتقرا من الـAPI — لو مفيش بيانات بنعرض حالة واضحة مش شاشة فاضية
export function SpecialistScreen({ onBack }: { onBack: () => void }) {
  const [data, setData] = useState<Specialist | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    loadSpecialist()
      .then((d) => alive && setData(d))
      .catch(() => alive && setData(null))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <View style={styles.screen}>
      <BackBar title="التواصل مع متخصص" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sub}>دكتور أطفال متابع لمحتوى براعم</Text>

        {loading ? <ActivityIndicator color={colors.accent} style={styles.loader} /> : null}

        {!loading && data ? (
          <View style={styles.card}>
            <View style={styles.avatar}>
              <DoctorIcon color={colors.accent} />
            </View>
            <Text style={styles.name}>{data.name}</Text>
            {data.specialty ? <Text style={styles.spec}>{data.specialty}</Text> : null}

            {data.hours?.length ? (
              <View style={styles.hoursBox}>
                <Text style={styles.hoursTitle}>مواعيد العمل</Text>
                {data.hours.map((h) => (
                  <Text key={h} style={styles.hoursLine}>
                    {h}
                  </Text>
                ))}
              </View>
            ) : null}

            <View style={styles.buttons}>
              {data.phone ? (
                <Pressable
                  onPress={() => Linking.openURL(`tel:${data.phone}`)}
                  style={({ pressed }) => [styles.btn, { backgroundColor: colors.accent }, pressed && { opacity: 0.9 }]}
                >
                  <Text style={styles.btnText}>اتصل</Text>
                </Pressable>
              ) : null}
              {data.whatsapp ? (
                <Pressable
                  onPress={() => Linking.openURL(`https://wa.me/${data.whatsapp}`)}
                  style={({ pressed }) => [styles.btn, { backgroundColor: '#25D366' }, pressed && { opacity: 0.9 }]}
                >
                  <Text style={styles.btnText}>واتساب</Text>
                </Pressable>
              ) : null}
            </View>
            {data.phone ? <Text style={styles.note}>{`الأرقام: ${num(Number(data.phone))}`}</Text> : null}
          </View>
        ) : null}

        {!loading && !data ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>بيانات المتخصص لسه مش متاحة</Text>
            <Text style={styles.emptySub}>هيتضاف قريبًا — أول ما البيانات توصل هتظهر هنا على طول.</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 18, paddingBottom: 40 },
  sub: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.inkSoft,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: 16,
  },
  loader: { marginTop: 20 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    alignItems: 'center',
  },
  avatar: {
    width: 66,
    height: 66,
    borderRadius: 24,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  name: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink, textAlign: 'center', writingDirection: 'rtl' },
  spec: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    color: colors.muted,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 4,
  },
  hoursBox: { alignSelf: 'stretch', backgroundColor: colors.bg, borderRadius: 14, padding: 12, marginTop: 14 },
  hoursTitle: {
    fontFamily: fonts.semi,
    fontSize: 12.5,
    color: colors.accent,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: 6,
  },
  hoursLine: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    color: colors.inkSoft,
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 21,
  },
  buttons: { flexDirection: 'row-reverse', gap: 10, marginTop: 16, alignSelf: 'stretch' },
  btn: { flex: 1, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: fonts.semi, fontSize: 14.5, color: '#fff' },
  note: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted, marginTop: 10, writingDirection: 'rtl' },
  empty: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 24,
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
