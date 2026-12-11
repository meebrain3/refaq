import React, { useEffect, useState } from 'react';
import { BackHandler, StatusBar, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { TabBar } from './components/TabBar';
import type { Tab } from './components/TabBar';
import { AboutScreen } from './screens/AboutScreen';
import { AssistantHomeScreen } from './screens/AssistantHomeScreen';
import { CategoryScreen } from './screens/CategoryScreen';
import { FavoritesScreen } from './screens/FavoritesScreen';
import { HomeScreen } from './screens/HomeScreen';
import { SpecialistScreen } from './screens/SpecialistScreen';
import { StageScreen } from './screens/StageScreen';
import { StagesListScreen } from './screens/StagesListScreen';
import { VideosScreen } from './screens/VideosScreen';
import { colors } from './theme';
import type { Stage, StageRow } from './types';

type Route =
  | { name: 'stage'; stage: Stage }
  | { name: 'category'; stage: Stage; row: StageRow; back: Route | null; initialTab?: 'الرئيسية' | 'الدروس' | 'المحاكاة' | 'النمو' | 'المساعد' }
  | { name: 'videos' }
  | { name: 'specialist' }
  | { name: 'about' };

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [route, setRoute] = useState<Route | null>(null);

  // زرار الرجوع: يقفل الشاشة اللي جواها، وبعدين يرجع للرئيسية، وبعد كده يخرج من التطبيق
  const goTab = (next: Tab) => {
    setTab(next);
    setRoute(null);
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (route) {
        setRoute(null);
        return true;
      }
      if (tab !== 'home') {
        setTab('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [route, tab]);

  let content: React.ReactNode;
  if (route?.name === 'category') {
    content = (
      <CategoryScreen
        stageId={route.stage.id}
        row={route.row}
        initialTab={route.initialTab}
        onBack={() => setRoute(route.back)}
      />
    );
  } else if (route?.name === 'stage') {
    content = (
      <StageScreen
        stage={route.stage}
        onBack={() => setRoute(null)}
        onOpenCategory={(row) => setRoute({ name: 'category', stage: route.stage, row, back: route })}
      />
    );
  } else if (route?.name === 'videos') {
    content = <VideosScreen onBack={() => setRoute(null)} />;
  } else if (route?.name === 'specialist') {
    content = <SpecialistScreen onBack={() => setRoute(null)} />;
  } else if (route?.name === 'about') {
    content = <AboutScreen onBack={() => setRoute(null)} />;
  } else if (tab === 'home') {
    content = (
      <HomeScreen
        onOpenStages={() => goTab('stages')}
        onOpenAssistant={() => goTab('assistant')}
        onOpenSaved={() => goTab('saved')}
        onOpenVideos={() => setRoute({ name: 'videos' })}
        onOpenSpecialist={() => setRoute({ name: 'specialist' })}
        onOpenAbout={() => setRoute({ name: 'about' })}
      />
    );
  } else if (tab === 'stages') {
    content = <StagesListScreen onOpenStage={(stage) => setRoute({ name: 'stage', stage })} />;
  } else if (tab === 'assistant') {
    content = (
      <AssistantHomeScreen
        onOpenCategory={(stage, row) =>
          setRoute({ name: 'category', stage, row, back: null, initialTab: 'المساعد' })
        }
      />
    );
  } else {
    content = <FavoritesScreen />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
        <View style={{ flex: 1 }}>{content}</View>
        <TabBar active={tab} onChange={goTab} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
