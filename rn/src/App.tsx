import React, { useEffect, useState } from 'react';
import { BackHandler, StatusBar, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { BottomBar } from './components/BottomBar';
import type { Tab } from './components/BottomBar';
import { AboutScreen } from './screens/AboutScreen';
import { CategoryScreen } from './screens/CategoryScreen';
import { SpecialistScreen } from './screens/SpecialistScreen';
import { StageScreen } from './screens/StageScreen';
import { StagesListScreen } from './screens/StagesListScreen';
import { VideosScreen } from './screens/VideosScreen';
import { colors } from './theme';
import type { Stage, StageRow } from './types';

type Extra = { name: 'videos' } | { name: 'specialist' } | { name: 'about' };

export default function App() {
  // التطبيق بيفتح على المراحل
  const [tab, setTab] = useState<Tab>('stages');
  const [stage, setStage] = useState<Stage | null>(null);
  const [row, setRow] = useState<StageRow | null>(null);
  const [extra, setExtra] = useState<Extra | null>(null);

  // زرار الرجوع: يرجع للفئات، وبعدين للمراحل، وبعد كده يخرج من التطبيق
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (extra) {
        setExtra(null);
        return true;
      }
      if (tab === 'category') {
        setTab('all');
        setRow(null);
        return true;
      }
      if (tab === 'all' && stage) {
        setTab('stages');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [extra, stage, tab]);

  let content: React.ReactNode;
  if (extra?.name === 'videos') {
    content = <VideosScreen onBack={() => setExtra(null)} />;
  } else if (extra?.name === 'specialist') {
    content = <SpecialistScreen onBack={() => setExtra(null)} />;
  } else if (extra?.name === 'about') {
    content = <AboutScreen onBack={() => setExtra(null)} />;
  } else if (tab === 'category' && row) {
    content = (
      <CategoryScreen
        stageId={stage?.id ?? '0-2'}
        row={row}
        onBack={() => {
          setTab('all');
          setRow(null);
        }}
      />
    );
  } else if (tab === 'all' && stage) {
    content = (
      <StageScreen
        stage={stage}
        onBack={() => setTab('stages')}
        onOpenCategory={(r) => {
          setRow(r);
          setTab('category');
        }}
      />
    );
  } else {
    content = (
      <StagesListScreen
        onOpenStage={(s) => {
          setStage(s);
          setTab('all');
        }}
        onOpenVideos={() => setExtra({ name: 'videos' })}
        onOpenSpecialist={() => setExtra({ name: 'specialist' })}
        onOpenAbout={() => setExtra({ name: 'about' })}
      />
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
        <View style={{ flex: 1 }}>{content}</View>
        <BottomBar
          stageId={stage?.id ?? '0-2'}
          activeTab={tab}
          activeFile={row?.file}
          onOpenStages={() => {
            setTab('stages');
            setRow(null);
          }}
          onOpenCategory={(r) => {
            setRow(r);
            setTab('category');
          }}
          onOpenAll={() => {
            if (stage) setTab('all');
            else setTab('stages');
          }}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
