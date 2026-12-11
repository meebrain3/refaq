import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { assetUrl, loadCategoryContent } from '../api';
import { BackBar } from '../components/BackBar';
import { KenBurns } from '../components/KenBurns';
import { colors, fonts, radius } from '../theme';
import type { CategoryContent, StageRow } from '../types';
import { AssistantTab } from './AssistantTab';

const TABS = ['الرئيسية', 'الدروس', 'المحاكاة', 'النمو', 'المساعد'] as const;
type TabName = (typeof TABS)[number];

export function CategoryScreen({
  stageId,
  row,
  onBack,
  initialTab,
}: {
  stageId: string;
  row: StageRow;
  onBack: () => void;
  initialTab?: TabName;
}) {
  const [content, setContent] = useState<CategoryContent | null>(null);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabName>(initialTab ?? 'الرئيسية');
  const [age, setAge] = useState<string>('');

  useEffect(() => {
    let alive = true;
    loadCategoryContent(stageId, row.name, row.file)
      .then(({ data, offline: cached }) => {
        if (!alive) return;
        setContent(data);
        setOffline(cached);
        setAge(data.ages?.[0]?.id ?? '');
      })
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [stageId, row.name, row.file]);

  const ages = content?.ages ?? [];

  return (
    <View style={styles.screen}>
      <BackBar title={row.name} onBack={onBack} />

      {/* صورة الفئة كبيرة وكاملة بنسبتها (168×77) — نفس صورة الأطفال اللي في صف الفئة */}
      <View style={[styles.hero, { backgroundColor: row.bg?.[0] ?? colors.surface }]}>
        <KenBurns uri={assetUrl(row.photo)} index={0} style={styles.heroImg} />
      </View>

      <View style={styles.head}>
        <Text style={styles.title}>{row.name}</Text>
        {offline ? <Text style={styles.offline}>نسخة محفوظة</Text> : null}
      </View>

      {ages.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.ages}>
          {ages.map((a) => (
            <Pressable
              key={a.id}
              onPress={() => setAge(a.id)}
              style={[styles.ageChip, age === a.id && styles.ageChipActive]}
            >
              <Text style={[styles.ageText, age === a.id && styles.ageTextActive]}>{a.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <View style={styles.tabs}>
        {TABS.map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabActive]}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t}</Text>
          </Pressable>
        ))}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!content && !error ? <ActivityIndicator color={colors.accent} style={styles.loader} /> : null}

      {content && tab === 'الرئيسية' ? <Overview content={content} age={age} /> : null}
      {content && tab === 'الدروس' ? <Lessons content={content} age={age} /> : null}
      {content && tab === 'المحاكاة' ? <Scenarios content={content} /> : null}
      {content && tab === 'النمو' ? <Growth content={content} /> : null}
      {content && tab === 'المساعد' ? (
        <AssistantTab stage={stageId} category={row.name} age={age} content={content} />
      ) : null}
    </View>
  );
}

function Overview({ content, age }: { content: CategoryContent; age: string }) {
  const ageInfo = content.ages?.find((a) => a.id === age);
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      {ageInfo ? <Text style={styles.lead}>{ageInfo.title}</Text> : null}
      <Section title="نصايح سريعة" items={content.quickTips ?? []} />
      <Section title="امتى تروح لدكتور" items={content.doctorWhen ?? []} danger />
    </ScrollView>
  );
}

function Lessons({ content, age }: { content: CategoryContent; age: string }) {
  const lessons = content.lessons ?? [];
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      {lessons.map((lesson) => {
        const body = lesson.content?.[age];
        return (
          <View key={lesson.id} style={styles.card}>
            <Text style={styles.cardTitle}>
              {lesson.icon ? `${lesson.icon} ` : ''}
              {lesson.title}
            </Text>
            {lesson.intro ? <Text style={styles.cardText}>{lesson.intro}</Text> : null}
            {body?.science ? <Text style={styles.cardText}>{body.science}</Text> : null}
            {body?.idea ? <Text style={styles.cardText}>{body.idea}</Text> : null}
            {(body?.steps ?? []).map((s, i) => (
              <Text key={`${lesson.id}-${i}`} style={styles.step}>
                • {s}
              </Text>
            ))}
          </View>
        );
      })}
      {!lessons.length ? <Text style={styles.muted}>مفيش دروس للفئة دي لسه.</Text> : null}
    </ScrollView>
  );
}

function Scenarios({ content }: { content: CategoryContent }) {
  const scenarios = content.scenarios ?? [];
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      {scenarios.map((s, i) => (
        <View key={`${s.title}-${i}`} style={styles.card}>
          <Text style={styles.cardTitle}>{s.title}</Text>
          {s.text ? <Text style={styles.cardText}>{s.text}</Text> : null}
          {(s.options ?? []).map((o, j) => (
            <Text key={`${i}-${j}`} style={[styles.step, o.good && styles.stepGood]}>
              • {o.label}
            </Text>
          ))}
        </View>
      ))}
      {!scenarios.length ? <Text style={styles.muted}>مفيش مواقف محفوظة للفئة دي لسه.</Text> : null}
    </ScrollView>
  );
}

function Growth({ content }: { content: CategoryContent }) {
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      {(content.ages ?? []).map((a) => (
        <View key={a.id} style={styles.card}>
          <Text style={styles.cardTitle}>{a.label}</Text>
          <Text style={styles.cardText}>{a.title}</Text>
        </View>
      ))}
      <Section title="المصادر" items={(content.sources ?? []).map((s) => s.label)} />
    </ScrollView>
  );
}

function Section({ title, items, danger }: { title: string; items: string[]; danger?: boolean }) {
  if (!items.length) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {items.map((item, i) => (
        <Text key={`${title}-${i}`} style={[styles.bullet, danger && styles.bulletDanger]}>
          • {item}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  hero: {
    marginHorizontal: 16,
    marginTop: 6,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.lineSoft,
  },
  heroImg: { width: '100%', aspectRatio: 168 / 77 },
  head: { paddingHorizontal: 16, paddingTop: 14, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: fonts.bold, fontSize: 21, color: colors.ink, textAlign: 'right', writingDirection: 'rtl' },
  offline: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.warm,
    backgroundColor: colors.warmSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  ages: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  ageChip: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginLeft: 8,
  },
  ageChipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  ageText: { fontFamily: fonts.medium, fontSize: 13, color: colors.ink },
  ageTextActive: { color: '#FFFFFF' },
  tabs: {
    flexDirection: 'row-reverse',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.lineSoft,
  },
  tab: { flex: 1, paddingVertical: 11, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: colors.accent },
  tabText: { fontFamily: fonts.medium, fontSize: 12.5, color: colors.muted },
  tabTextActive: { color: colors.accent, fontFamily: fonts.semi },
  pad: { padding: 16, paddingBottom: 40 },
  lead: { fontFamily: fonts.semi, fontSize: 15, color: colors.ink, textAlign: 'right', writingDirection: 'rtl', marginBottom: 12 },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.card,
    padding: 14,
    marginBottom: 12,
  },
  cardTitle: { fontFamily: fonts.semi, fontSize: 15, color: colors.ink, textAlign: 'right', writingDirection: 'rtl', marginBottom: 6 },
  cardText: { fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 23, color: colors.inkSoft, textAlign: 'right', writingDirection: 'rtl' },
  step: { fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 23, color: colors.inkSoft, textAlign: 'right', writingDirection: 'rtl' },
  stepGood: { color: colors.accent },
  section: { marginBottom: 18 },
  sectionTitle: { fontFamily: fonts.semi, fontSize: 14, color: colors.accent, textAlign: 'right', writingDirection: 'rtl', marginBottom: 8 },
  bullet: { fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 23, color: colors.inkSoft, textAlign: 'right', writingDirection: 'rtl' },
  bulletDanger: { color: colors.danger },
  muted: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, textAlign: 'right', writingDirection: 'rtl' },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger, textAlign: 'right', writingDirection: 'rtl', padding: 16 },
  loader: { marginTop: 24 },
});
