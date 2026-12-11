import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { loadIndex } from '../api';
import { Brand } from '../components/Brand';
import { LeadCard } from '../components/LeadCard';
import { StageCard } from '../components/StageCard';
import { colors, fonts } from '../theme';
import type { Stage } from '../types';

export function HomeScreen({ onOpenStage }: { onOpenStage: (stage: Stage) => void }) {
  const [stages, setStages] = useState<Stage[]>([]);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    loadIndex()
      .then(({ data, offline: cached }) => {
        if (!alive) return;
        setStages(data.stages ?? []);
        setOffline(cached);
      })
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <ScrollView contentContainerStyle={styles.content} style={styles.screen}>
      <Brand size={38} />

      {/* كارت الترحيب: بياخد عرض الشاشة كله زي الويب على الموبايل */}
      <View style={styles.heroWrap}>
        <LeadCard />
      </View>

      {offline ? <Text style={styles.offline}>بتشوف نسخة محفوظة على التليفون</Text> : null}

      <Text style={styles.section}>المراحل</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!stages.length && !error ? <ActivityIndicator color={colors.accent} style={styles.loader} /> : null}

      {stages.map((stage, i) => (
        <StageCard key={stage.id} stage={stage} index={i} onPress={() => onOpenStage(stage)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  heroWrap: { marginHorizontal: -18 },
  content: { padding: 18, paddingBottom: 40 },
  section: {
    fontFamily: fonts.semi,
    fontSize: 14,
    color: colors.muted,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 26,
    marginBottom: 12,
  },
  offline: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.warm,
    backgroundColor: colors.warmSoft,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 16,
    alignSelf: 'flex-end',
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger, textAlign: 'right', writingDirection: 'rtl' },
  loader: { marginTop: 24 },
});
