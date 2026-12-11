import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, ViewStyle } from 'react-native';

// حركة «تنفّس» خفيفة على الأفاتار والأيقونات: رفعة 2.5px + تكبير 2% على ~3.4 ثانية،
// ذهاب وعودة بلا توقف، وكل عنصر متأخر عن اللي قبله 0.2s عشان ميتحركوش مع بعض زي الجيش.
// لو الجهاز طالب تقليل الحركة (prefers-reduced-motion) الحركة بتتقفل خالص.
export function Breathe({
  index = 0,
  children,
  style,
  amount = 2.5,
}: {
  index?: number;
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  amount?: number;
}) {
  const v = useRef(new Animated.Value(0)).current;
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((on) => alive && setReduced(on))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => setReduced(on));
    return () => {
      alive = false;
      sub?.remove?.();
    };
  }, []);

  useEffect(() => {
    if (reduced) {
      v.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(index * 200),
        Animated.timing(v, {
          toValue: 1,
          duration: 1700,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(v, {
          toValue: 0,
          duration: 1700,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.delay(1200),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [index, reduced, v]);

  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [0, -amount] });
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.02] });

  return (
    <Animated.View style={[style, { transform: [{ translateY }, { scale }] }]}>{children}</Animated.View>
  );
}
