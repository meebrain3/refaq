import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { num } from '../format';
import { Brand } from '../components/Brand';
import { EntryCard } from '../components/EntryCard';
import { DoctorIcon, HeartIcon, ListIcon, ChatIcon, VideoIcon } from '../components/Icons';
import { LeadCard } from '../components/LeadCard';
import { colors, fonts } from '../theme';

// الرئيسية = مدخل التطبيق: كارت الترحيب فوق، وبعده مداخل كل الأقسام
export function HomeScreen({
  onOpenStages,
  onOpenAssistant,
  onOpenSaved,
  onOpenVideos,
  onOpenSpecialist,
  onOpenAbout,
}: {
  onOpenStages: () => void;
  onOpenAssistant: () => void;
  onOpenSaved: () => void;
  onOpenVideos: () => void;
  onOpenSpecialist: () => void;
  onOpenAbout: () => void;
}) {
  return (
    <ScrollView contentContainerStyle={styles.content} style={styles.screen}>
      <View style={styles.pad}>
        <Brand size={38} />
      </View>

      {/* كارت الترحيب: بعرض الشاشة كله زي الويب على الموبايل */}
      <LeadCard />

      <View style={styles.pad}>
        <Text style={styles.section}>ابدأ من هنا</Text>

      <EntryCard
        title="المراحل"
        sub={`من الولادة لـ ${num(18)} سنة — اختار عمر طفلك`}
        tone={colors.accentSoft}
        icon={<ListIcon color={colors.accent} />}
        onPress={onOpenStages}
      />
      <EntryCard
        title="المساعد"
        sub="اسأل عن أي موقف وخد خطة عملية"
        tone="#EFE7F4"
        icon={<ChatIcon color="#7A5C86" />}
        onPress={onOpenAssistant}
      />
      <EntryCard
        title="التواصل مع متخصص"
        sub="دكتور أطفال — اتصال أو واتساب"
        tone="#E7F1EC"
        icon={<DoctorIcon color={colors.accent} />}
        onPress={onOpenSpecialist}
      />
      <EntryCard
        title="فيديوهات توعوية"
        sub="فيديوهات قصيرة للأهل"
        tone={colors.warmSoft}
        icon={<VideoIcon color={colors.warm} />}
        onPress={onOpenVideos}
      />
      <EntryCard
        title="المفضلة"
        sub="المواقف اللي حفظتها للرجوع السريع"
        tone="#FBE7EA"
        icon={<HeartIcon color="#B4596B" />}
        onPress={onOpenSaved}
      />
      <EntryCard
        title="عن التطبيق"
        sub="براعم — دليل الأهل حسب عمر الطفل"
        tone="#EDEAE3"
        icon={<Text style={styles.info}>i</Text>}
        onPress={onOpenAbout}
      />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: 30 },
  pad: { paddingHorizontal: 18 },
  section: {
    fontFamily: fonts.semi,
    fontSize: 14,
    color: colors.muted,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 18,
    marginBottom: 10,
  },
  info: { fontFamily: fonts.bold, fontSize: 17, color: colors.inkSoft },
});
