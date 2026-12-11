import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { assetUrl } from '../api';
import { fonts } from '../theme';

// كارت الترحيب: صورة التصميم (1460×950) والنص بيتكتب فوقها حرف حرف — زي الويب بالظبط.
const IMG_W = 1460;
const IMG_H = 950;

const LEAD_TITLE = 'دليل بسيط للأهل:';

type Tone = 'ink' | 'rose' | 'violet' | 'gold';
type Part = { text: string; tone: Tone; line: number; start: number };

const LEAD_LINES: [string, Tone][][] = [
  [
    ['اختار ', 'ink'],
    ['عمر طفلك،', 'rose'],
  ],
  [
    ['والموقف ', 'violet'],
    ['اللي بتمر بيه،', 'ink'],
  ],
  [
    ['وخد ', 'ink'],
    ['خطة عملية ', 'gold'],
    ['بهدوء.', 'ink'],
  ],
];

const { parts, total } = (() => {
  const out: Part[] = [];
  let at = 0;
  const push = (text: string, tone: Tone, line: number) => {
    out.push({ text, tone, line, start: at });
    at += text.length;
  };
  push(LEAD_TITLE, 'ink', 0);
  LEAD_LINES.forEach((line, i) => line.forEach(([text, tone]) => push(text, tone, i + 1)));
  return { parts: out, total: at };
})();

const TONES: Record<Tone, string> = {
  ink: '#33272A',
  rose: '#BD6F7C',
  violet: '#96709B',
  gold: '#B48A6E',
};

// مواضع السطور ومقاسات الخط — نفس أرقام الـ CSS في الويب (نسبة من عرض الكارت)
const LINE_STYLE = [
  { right: 9.25, top: 30.3, size: 6.2 },
  { right: 20.62, top: 51.89, size: 3.49 },
  { right: 19.66, top: 64.95, size: 3.49 },
  { right: 19.66, top: 78.63, size: 3.49 },
];

// الكتابة بتحصل مرة واحدة في الجلسة
let typedOnce = false;

function charDelay(text: string, i: number): number {
  const ch = text[i];
  const base = 34 + Math.random() * 16;
  if (i === text.length - 1) return base + 300;
  if (ch === '،' || ch === '.' || ch === ':') return base + 150;
  return base;
}

function useTyping(count: number) {
  const [typed, setTyped] = useState(() => (typedOnce ? count : 0));

  useEffect(() => {
    if (typedOnce) {
      setTyped(count);
      return undefined;
    }
    typedOnce = true;
    let n = 0;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      const part = parts.find((p) => n < p.start + p.text.length) ?? null;
      n += 1;
      setTyped(n);
      if (part && n < count) timer = setTimeout(step, charDelay(part.text, n - 1 - part.start));
    };
    timer = setTimeout(step, 420);
    return () => clearTimeout(timer);
  }, [count]);

  return typed;
}

export function LeadCard() {
  const [width, setWidth] = useState(0);
  const typed = useTyping(total);
  const blink = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (typed >= total) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(blink, { toValue: 0, duration: 450, useNativeDriver: true }),
        Animated.timing(blink, { toValue: 1, duration: 450, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [typed, total, blink]);

  const typingLine = [0, 1, 2, 3].find((line) => {
    const lineParts = parts.filter((p) => p.line === line);
    const from = lineParts[0]?.start ?? 0;
    const to = from + lineParts.reduce((n, p) => n + p.text.length, 0);
    return typed >= from && typed < to;
  });

  return (
    <View style={styles.wrap} testID="lead-card" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <Image
        source={{ uri: assetUrl('hero/lead-card.webp') }}
        style={styles.img}
        resizeMode="contain"
        accessible={false}
      />

      {width > 0
        ? [0, 1, 2, 3].map((line) => {
            const lineParts = parts.filter((p) => p.line === line);
            const cfg = LINE_STYLE[line];
            const fontSize = (width * cfg.size) / 100;
            return (
              <Text
                key={line}
                testID={`lead-line-${line}`}
                numberOfLines={1}
                style={[
                  styles.line,
                  {
                    right: `${cfg.right}%`,
                    left: 0,
                    top: `${cfg.top}%`,
                    fontSize,
                    lineHeight: fontSize * 1.15,
                  },
                ]}
              >
                {lineParts.map((p) => {
                  const shown = Math.max(0, Math.min(p.text.length, typed - p.start));
                  const typingHere = typingLine === line && shown > 0 && shown < p.text.length;
                  return (
                    <Text key={p.start} style={{ color: TONES[p.tone] }}>
                      {p.text.slice(0, shown)}
                      {typingHere ? <Animated.Text style={{ opacity: blink, color: '#C98D8D' }}>|</Animated.Text> : null}
                      <Text style={styles.rest}>{p.text.slice(shown)}</Text>
                    </Text>
                  );
                })}
              </Text>
            );
          })
        : null}

      {typed > LEAD_TITLE.length ? (
        <Image source={{ uri: assetUrl('hero/lead-squiggle.png') }} style={styles.squiggle} resizeMode="contain" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', aspectRatio: IMG_W / IMG_H, marginTop: 14, overflow: 'hidden' },
  img: { width: '100%', height: '100%' },
  line: {
    position: 'absolute',
    fontFamily: fonts.bold,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  rest: { opacity: 0 },
  squiggle: { position: 'absolute', right: '9.93%', top: '43.8%', width: '14.18%', aspectRatio: 207 / 21 },
});
