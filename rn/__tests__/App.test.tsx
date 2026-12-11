import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-safe-area-context', () => {
  const ReactLocal = require('react');
  const { View } = require('react-native');
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) => ReactLocal.createElement(View, null, children),
    SafeAreaView: ({ children, ...props }: { children: React.ReactNode }) => ReactLocal.createElement(View, props, children),
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});

const index = {
  stages: [
    { id: '0-2', title: 'من الولادة إلى سنتين', cases: 5787, categoryCount: 17, readyCount: 0 },
    { id: '3-5', title: 'من ثلاث إلى خمس سنوات', cases: 3327, categoryCount: 21, readyCount: 0 },
  ],
};

beforeEach(() => {
  // @ts-expect-error — بنحط fetch مزيّف للاختبار
  global.fetch = jest.fn(async () => ({ ok: true, json: async () => index }));
});

import App from '../src/App';

describe('App', () => {
  it('بيرسم الرئيسية الجديدة (المداخل + شريط الأيقونات) من غير كراش', async () => {
    let tree: ReactTestRenderer.ReactTestRenderer | null = null;
    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(<App />);
    });
    const json = JSON.stringify(tree!.toJSON());
    expect(json).toContain('براعم');
    expect(json).toContain('ابدأ من هنا');
    expect(json).toContain('المراحل');
    expect(json).toContain('فيديوهات توعوية');
    expect(json).toContain('المفضلة');

    await ReactTestRenderer.act(async () => {
      tree!.unmount();
    });
  });
});
