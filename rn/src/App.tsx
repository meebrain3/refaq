import React, { useState } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CategoryScreen } from './screens/CategoryScreen';
import { HomeScreen } from './screens/HomeScreen';
import { StageScreen } from './screens/StageScreen';
import { colors } from './theme';
import type { Stage, StageRow } from './types';

type Route =
  | { name: 'home' }
  | { name: 'stage'; stage: Stage }
  | { name: 'category'; stage: Stage; row: StageRow };

export default function App() {
  const [route, setRoute] = useState<Route>({ name: 'home' });

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
        {route.name === 'home' ? (
          <HomeScreen onOpenStage={(stage) => setRoute({ name: 'stage', stage })} />
        ) : null}

        {route.name === 'stage' ? (
          <StageScreen
            stage={route.stage}
            onBack={() => setRoute({ name: 'home' })}
            onOpenCategory={(row) => setRoute({ name: 'category', stage: route.stage, row })}
          />
        ) : null}

        {route.name === 'category' ? (
          <CategoryScreen
            stageId={route.stage.id}
            row={route.row}
            onBack={() => setRoute({ name: 'stage', stage: route.stage })}
          />
        ) : null}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
