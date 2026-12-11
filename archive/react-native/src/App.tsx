import React, { useEffect, useState } from 'react';
import { BackHandler, StatusBar, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { BottomBar } from './components/BottomBar';
import type { Tab } from './components/BottomBar';
import { AboutScreen } from './screens/AboutScreen';
import { AssistantHomeScreen } from './screens/AssistantHomeScreen';
import { CategoryScreen } from './screens/CategoryScreen';
import { FavoritesScreen } from './screens/FavoritesScreen';
import { SpecialistScreen } from './screens/SpecialistScreen';
import { StageScreen } from './screens/StageScreen';
import { StagesListScreen } from './screens/StagesListScreen';
import { VideosScreen } from './screens/VideosScreen';
import { colors } from './theme';
import type { Stage, StageRow } from './types';

export default function App() {
  // التطبيق بيفتح على المراحل
  const [tab, setTab] = useState<Tab>('stages');
  const [stage, setStage] = useState<Stage | null>(null);
  const [row, setRow] = useState<StageRow | null>(null);
  const [about, setAbout] = useState(false);

  // زرار الرجوع: يرجع للفئات، وبعدين للمراحل، وبعد كده يخرج من التطبيق
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (about) {
        setAbout(false);
        return true;
      }
      if (row) {
        setRow(null);
        return true;
      }
      if (stage) {
        setStage(null);
        return true;
      }
      if (tab !== 'stages') {
        setTab('stages');
        return true;
      }
      return false;
    });
  }, [about, stage, tab]);

  let content: React.ReactNode;
  if (about) {
    content = <AboutScreen onBack={() => setAbout(false)} />;
  } else if (row && tab === 'stages') {
    content = (
      <CategoryScreen
        stageId={stage?.id ?? '0-2'}
        row={row}
        onBack={() => setRow(null)}
      />
    );
  } else if (tab === 'stages' && stage) {
    content = (
      <StageScreen
        stage={stage}
        onBack={() => setStage(null)}
        onOpenCategory={(r) => setRow(r)}
      />
    );
  } else if (tab === 'stages') {
    content = (
      <StagesListScreen
        onOpenStage={(s) => setStage(s)}
        onOpenVideos={() => setTab('videos')}
        onOpenSpecialist={() => setTab('specialist')}
        onOpenAbout={() => setAbout(true)}
      />
    );
  } else if (tab === 'specialist') {
    content = <SpecialistScreen onBack={() => setTab('stages')} />;
  } else if (tab === 'videos') {
    content = <VideosScreen onBack={() => setTab('stages')} />;
  } else if (tab === 'saved') {
    content = <FavoritesScreen />;
  } else {
    content = (
      <AssistantHomeScreen
        onOpenCategory={(s, r) => {
          setStage(s);
          setRow(r);
          setTab('stages');
        }}
      />
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
        <View style={{ flex: 1 }}>{content}</View>
        <BottomBar
          activeTab={tab}
          onSelect={(next) => {
            setAbout(false);
            if (next === 'stages') {
              setRow(null);
              setStage(null);
            }
            setTab(next);
          }}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
