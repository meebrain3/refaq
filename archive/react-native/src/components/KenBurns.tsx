import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, Easing } from 'react-native';
import type { ImageResizeMode, ImageStyle, StyleProp } from 'react-native';

// حركة خفيفة لكل صورة لوحدها: زوم بطيء جدًا (٣–٥٪) + بان بسيط.
// مدة ٧–١٠ ثواني، وكل صورة بسرعة/اتجاه مختلفين حسب ترتيبها في القايمة.
// useNativeDriver: true — الحركة على الـUI thread، مش على الـJS، فالبطارية مش متأثرة.
// الشاشة لما تقفل بيتعمل unmount للكومبوننت ف الحركة بتقف لوحدها،
// وكمان بنوقفها لما التطبيق يروح للخلفية.
const PRESETS = [
  { from: 1.0, to: 1.05, dx: 5, dy: -3, dur: 9000 },
  { from: 1.04, to: 1.0, dx: -6, dy: 4, dur: 8000 },
  { from: 1.0, to: 1.045, dx: -4, dy: -5, dur: 10000 },
  { from: 1.035, to: 1.0, dx: 6, dy: 3, dur: 7000 },
];

export function KenBurns({
  uri,
  fallbackUri,
  style,
  index = 0,
  resizeMode = 'contain',
}: {
  uri: string;
  // لو الأفاتار مش موجود على السيرفر بنرجع للصورة الأصلية بدل ما الكارت يفضل فاضي
  fallbackUri?: string;
  style?: StyleProp<ImageStyle>;
  index?: number;
  resizeMode?: ImageResizeMode;
}) {
  const [failed, setFailed] = useState(false);
  const preset = PRESETS[index % PRESETS.length];
  const t = useRef(new Animated.Value(0)).current;

  const anim = useMemo(
    () =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(t, {
            toValue: 1,
            duration: preset.dur,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
            isInteraction: false,
          }),
          Animated.timing(t, {
            toValue: 0,
            duration: preset.dur,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
            isInteraction: false,
          }),
        ]),
      ),
    [preset.dur, t],
  );

  useEffect(() => {
    anim.start();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') anim.start();
      else anim.stop();
    });
    return () => {
      sub.remove();
      anim.stop();
    };
  }, [anim]);

  const scale = t.interpolate({ inputRange: [0, 1], outputRange: [preset.from, preset.to] });
  const translateX = t.interpolate({ inputRange: [0, 1], outputRange: [0, preset.dx] });
  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [0, preset.dy] });

  return (
    <Animated.Image
      source={{ uri: failed && fallbackUri ? fallbackUri : uri }}
      resizeMode={resizeMode}
      onError={() => {
        if (!failed && fallbackUri) setFailed(true);
      }}
      style={[style, { transform: [{ scale }, { translateX }, { translateY }] }]}
    />
  );
}
