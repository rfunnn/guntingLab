import React, { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { loadSounds } from './lib/sounds';
import {
  LicenseProblem, ShopLicense, loadLicense, refreshLicense, setLicenseProblemHandler,
} from './lib/license';

import HomeScreen from './screens/HomeScreen';
import UploadScreen from './screens/UploadScreen';
import GalleryScreen from './screens/GalleryScreen';
import View360Screen from './screens/View360Screen';
import ActivationScreen from './screens/ActivationScreen';

import { colors } from './constants/theme';

export type RootStackParamList = {
  Activation: { reason?: LicenseProblem | 'first'; shop?: ShopLicense | null } | undefined;
  Home: undefined;
  Upload: undefined;
  Gallery: { imageUri: string };
  View360: {
    imageUri: string;       // original selfie — used to generate side/back angles
    styleId: string;
    styleLabel: string;
    styleEmoji: string;
    frontImageUri: string;  // already-generated front view from GalleryScreen
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const navigationRef = createNavigationContainerRef<RootStackParamList>();

/** Send the user to the activation screen once, however many requests fail. */
function goToActivation(reason: LicenseProblem, shop: ShopLicense | null) {
  if (!navigationRef.isReady()) return;
  if (navigationRef.getCurrentRoute()?.name === 'Activation') return;
  navigationRef.reset({ index: 0, routes: [{ name: 'Activation', params: { reason, shop } }] });
}

export default function App() {
  const [initialRoute, setInitialRoute] = useState<'Home' | 'Activation' | null>(null);
  const [activationParams, setActivationParams] = useState<RootStackParamList['Activation']>(undefined);

  useEffect(() => {
    loadSounds();
    setLicenseProblemHandler(goToActivation);

    loadLicense().then(({ token, shop }) => {
      // A device whose cached status already says "expired" opens on the renewal screen.
      if (!token) setInitialRoute('Activation');
      else if (shop && !shop.can_use) {
        setActivationParams({ reason: shop.status === 'suspended' ? 'suspended' : 'expired', shop });
        setInitialRoute('Activation');
      }
      else setInitialRoute('Home');
      // Check with the server in the background (works offline from the cache).
      refreshLicense();
    });

    // Re-check whenever the app comes back to the foreground, so a renewal
    // or suspension takes effect without restarting the app.
    const sub = AppState.addEventListener('change', s => { if (s === 'active') refreshLicense(); });
    return () => { sub.remove(); setLicenseProblemHandler(null); };
  }, []);

  if (!initialRoute) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.accentLight} />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <StatusBar style="light" />
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="Activation" component={ActivationScreen} initialParams={activationParams} options={{ headerShown: false }} />
        <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Upload" component={UploadScreen} options={{ title: 'Upload Photo' }} />
        <Stack.Screen name="Gallery" component={GalleryScreen} options={{ title: 'Your Hairstyles' }} />
        <Stack.Screen name="View360" component={View360Screen} options={{ headerShown: false }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
