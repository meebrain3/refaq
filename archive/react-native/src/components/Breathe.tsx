import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, ViewStyle } from 'react-native';

// حركة «تنفّس» خفيفة على الأفاتار والأيقونات: رفعة 2.5px + تكبير 2% على ~3.4 ثانية،
// ذهاب وعودة بلا توقف، وكل عنصر متأخر عن اللي قبله 0.2s عشان ميتحركوش مع بعض زي الجيش.
// لو الجهاز طالب تقليل الحركة (prefers-reduced-motion) الحركة بتتقفل خالص.
export function Breathe({
  index = 0,
  children,
  style,
  amount = 4,
}: {
  index?: number;
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  amount?: number;
}) {
  const v = useRef(new Animated.Value(0)).current;
  const tilt = useRef(new Animated.Value(0)).current;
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
    // تنفّس: 2.6 ثانية ذهاب وعودة
    const breathe = Animated.loop(
      Animated.sequence([
        Animated.delay(index * 350),
        Animated.timing(v, {
          toValue: 1,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(v, {
          toValue: 0,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    // ميل: 4 ثواني من -2° لـ +2°، معاكس للتنفّس عشان يبان فيه حياة
    const tiltLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(index * 350),
        Animated.timing(tilt, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(tilt, {
          toValue: -1,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    breathe.start();
    tiltLoop.start();
    return () => {
      breathe.stop();
      tiltLoop.stop();
    };
  }, [index, reduced, v, tilt]);

  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [0, -amount] });
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.045] });
  const rotate = tilt.interpolate({ inputRange: [-1, 1], outputRange: ['-2deg', '2deg'] });

  return (
    <Animated.View style={[style, { transform: [{ translateY }, { scale }, { rotate }] }]}>
      {children}
    </Animated.View>
  );
}
