// نفس هوية الويب: نفس الألوان والخط والزوايا
export const colors = {
  bg: '#FAF6EF',
  surface: '#FFFFFF',
  ink: '#23262B',
  inkSoft: '#565A61',
  muted: '#8D8577',
  line: '#ECE3D3',
  lineSoft: '#F3ECDF',
  accent: '#1F6F5C',
  accentSoft: '#E6F0EC',
  warm: '#B9773A',
  warmSoft: '#F8ECDA',
  danger: '#A8443A',
  dangerSoft: '#FBEAE7',
};

// الخطوط متحطوطة في android/app/src/main/assets/fonts — الاسم هو اسم الملف
export const fonts = {
  regular: 'IBMPlexSansArabic-Regular',
  medium: 'IBMPlexSansArabic-Medium',
  semi: 'IBMPlexSansArabic-SemiBold',
  bold: 'IBMPlexSansArabic-Bold',
};

export const radius = { card: 20, pill: 999 };

export const shadow = {
  shadowColor: '#23262B',
  shadowOpacity: 0.06,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};
