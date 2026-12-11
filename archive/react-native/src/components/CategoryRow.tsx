import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { assetUrl } from '../api';
import { colors, fonts, radius, shadow } from '../theme';
import { Breathe } from './Breathe';
import { KenBurns } from './KenBurns';
import type { StageRow } from '../types';

// صف الفئة: الصورة فوق بعرض الكارت، والاسم والأيقونة تحتها
export function CategoryRow({
  row,
  index = 0,
  onPress,
}: {
  row: StageRow;
  index?: number;
  onPress: () => void;
}) {
  const bg = row.bg?.[0] || colors.surface;
  // الأفاتار (PNG شفاف) لو موجود في البيانات، وإلا صورة الأطفال الأصلية
  const avatar = row.avatar ? assetUrl(row.avatar) : null;
  const avatarAspect = row.avatarAspect || 1;
  // أفاتار متحرك (WebP) لو البيانات فيها ملف — ولو لسه ما نزّلش أو فشل، بنرجع للـ PNG الثابت
  const motion = row.motion ? assetUrl(row.motion) : null;
  const [motionFailed, setMotionFailed] = useState(false);
  // أول 6 صفوف بتشتغل على طول، والباقي بعد لحظة عشان الشاشة تفتح بسرعة على النت الضعيف
  const [motionReady, setMotionReady] = useState(index < 6);
  const showMotion = !!motion && !motionFailed && motionReady;

  useEffect(() => {
    if (!motion) return undefined;
    if (index < 6) {
      // تحميل مسبق في كاش الصور على القرص (Fresco) — مش جوّه الـ bundle
      Image.prefetch(motion).catch(() => {});
      return undefined;
    }
    const t = setTimeout(() => setMotionReady(true), 1200 + index * 120);
    return () => clearTimeout(t);
  }, [motion, index]);

  // لمعة بتمرّ على الأفاتار كل 6 ثواني
  const sheen = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(1800 + index * 600),
        Animated.timing(sheen, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(sheen, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [index, sheen]);
  const sheenX = sheen.interpolate({ inputRange: [0, 1], outputRange: [-140, 320] });

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: bg }, pressed && styles.pressed]}
    >
      <View style={styles.imageWrap}>
        <Breathe index={index} amount={4} style={{ width: '100%' }}>
          {showMotion ? (
            <Image
              source={{ uri: motion as string }}
              resizeMode="contain"
              onError={() => setMotionFailed(true)}
              style={{ width: '100%', aspectRatio: avatarAspect }}
            />
          ) : (
            <KenBurns
              uri={avatar ?? assetUrl(row.photo)}
              fallbackUri={assetUrl(row.photo)}
              index={index}
              style={{ width: '100%', aspectRatio: avatar ? avatarAspect : 168 / 77 }}
            />
          )}
        </Breathe>
        <Animated.View pointerEvents="none" style={[styles.sheen, { transform: [{ translateX: sheenX }, { rotate: '14deg' }] }]} />
      </View>

      <View style={styles.footer}>
        <View style={styles.iconBox}>
          <KenBurns uri={assetUrl(row.icon)} index={index + 1} style={styles.icon} />
        </View>
        <Text style={styles.title}>{row.name}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    overflow: 'hidden',
    marginBottom: 14,
    padding: 8,
    ...shadow,
  },
  pressed: { opacity: 0.9 },
  imageWrap: { borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  sheen: {
    position: 'absolute',
    top: -20,
    bottom: -20,
    width: 46,
    backgroundColor: 'rgba(255,255,255,0.35)',
    borderRadius: 24,
  },
  footer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
    paddingTop: 10,
    paddingBottom: 4,
  },
  iconBox: { width: 34, height: 24, overflow: 'hidden' },
  icon: { width: '100%', height: '100%' },
  title: {
    flex: 1,
    fontFamily: fonts.semi,
    fontSize: 15.5,
    color: colors.ink,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});
