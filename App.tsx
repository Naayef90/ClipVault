import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import mobileAds from 'react-native-google-mobile-ads';
import * as Network from 'expo-network';

import { initializeMMKV } from './src/storage/mmkvInstance';
import { BillingStorage } from './src/storage/BillingStorage';
import { ThemeProvider } from './src/context/ThemeContext';
import { SnippetProvider } from './src/context/SnippetContext';
import { BillingProvider } from './src/context/BillingContext';
import { HomeScreen } from './src/screens/HomeScreen';
import { NoInternetScreen } from './src/screens/NoInternetScreen';

SplashScreen.preventAutoHideAsync();

type AppBootState = 'loading' | 'ready' | 'error' | 'no-internet';

export default function App() {
  const [bootState, setBootState] = useState<AppBootState>('loading');
  const [bootError, setBootError] = useState<string | null>(null);

  const checkAndBoot = useCallback(async (hideSplash: boolean) => {
    try {
      await mobileAds().setRequestConfiguration({
        testDeviceIdentifiers: ['5ba37d84a53441d75062e74d6f692218'],
      });
      await initializeMMKV();

      const adsRemoved = BillingStorage.getIsAdsRemoved();
      if (!adsRemoved) {
        const state = await Network.getNetworkStateAsync();
        if (!state.isInternetReachable) {
          setBootState('no-internet');
          return;
        }
      }

      setBootState('ready');
    } catch (err) {
      setBootError(
        err instanceof Error ? err.message : 'Failed to initialize storage.',
      );
      setBootState('error');
    } finally {
      if (hideSplash) await SplashScreen.hideAsync();
    }
  }, []);

  useEffect(() => {
    void checkAndBoot(true);
  }, [checkAndBoot]);

  const handleRetry = useCallback(() => {
    setBootState('loading');
    void checkAndBoot(false);
  }, [checkAndBoot]);

  if (bootState === 'loading') {
    return null;
  }

  if (bootState === 'no-internet') {
    return <NoInternetScreen onRetry={handleRetry} />;
  }

  if (bootState === 'error') {
    return (
      <View style={styles.errorRoot}>
        <Text style={styles.errorTitle}>Initialization Failed</Text>
        <Text style={styles.errorBody}>{bootError}</Text>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <ThemeProvider>
          <BillingProvider>
            <SnippetProvider>
              <StatusBar style="light" />
              <HomeScreen />
            </SnippetProvider>
          </BillingProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  errorRoot: {
    flex: 1,
    backgroundColor: '#1C1B1F',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 12,
  },
  errorTitle: {
    color: '#F2B8B5',
    fontSize: 20,
    fontWeight: '700',
  },
  errorBody: {
    color: '#CAC4D0',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },
});
