import React from 'react';
import { View } from 'react-native';

// أيقونات بالشكل (Views) — من غير مكتبة SVG عشان تفضل JS بس وتنزل OTA
export function HomeIcon({ color }: { color: string }) {
  return (
    <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View
        style={{
          width: 0,
          height: 0,
          borderLeftWidth: 11,
          borderRightWidth: 11,
          borderBottomWidth: 10,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderBottomColor: color,
          marginBottom: 1,
        }}
      />
      <View style={{ width: 16, height: 11, backgroundColor: color, borderTopLeftRadius: 2, borderTopRightRadius: 2 }} />
    </View>
  );
}

export function ListIcon({ color }: { color: string }) {
  return (
    <View style={{ width: 24, height: 24, justifyContent: 'center', gap: 4 }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: color }} />
          <View style={{ height: 3, flex: 1, borderRadius: 2, backgroundColor: color, opacity: i === 0 ? 1 : 0.7 }} />
        </View>
      ))}
    </View>
  );
}

export function ChatIcon({ color }: { color: string }) {
  return (
    <View style={{ width: 24, height: 24, justifyContent: 'center', alignItems: 'center' }}>
      <View style={{ width: 21, height: 15, borderRadius: 6, borderWidth: 2, borderColor: color }} />
      <View
        style={{
          width: 6,
          height: 6,
          borderLeftWidth: 2,
          borderBottomWidth: 2,
          borderColor: color,
          transform: [{ rotate: '-45deg' }],
          marginTop: -3,
          marginRight: 8,
        }}
      />
    </View>
  );
}

export function HeartIcon({ color }: { color: string }) {
  return (
    <View style={{ width: 24, height: 24, justifyContent: 'center', alignItems: 'center' }}>
      <View style={{ flexDirection: 'row' }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color, marginLeft: -3 }} />
      </View>
      <View style={{ width: 8, height: 8, backgroundColor: color, transform: [{ rotate: '45deg' }], marginTop: -2 }} />
    </View>
  );
}

export function VideoIcon({ color, size = 24 }: { color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size * 0.92, height: size * 0.64, borderRadius: 4, borderWidth: 2, borderColor: color }} />
      <View
        style={{
          width: 0,
          height: 0,
          borderTopWidth: 4,
          borderBottomWidth: 4,
          borderLeftWidth: 6,
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
          borderLeftColor: color,
          marginTop: -size * 0.34,
          marginLeft: 1,
        }}
      />
    </View>
  );
}

export function DoctorIcon({ color }: { color: string }) {
  return (
    <View style={{ width: 24, height: 24, alignItems: 'center' }}>
      <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color }} />
      <View
        style={{
          width: 17,
          height: 9,
          borderTopLeftRadius: 9,
          borderTopRightRadius: 9,
          backgroundColor: color,
          marginTop: 2,
        }}
      />
    </View>
  );
}
