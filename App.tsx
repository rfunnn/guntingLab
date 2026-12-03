import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { loadSounds } from './lib/sounds';

import HomeScreen from './screens/HomeScreen';
import UploadScreen from './screens/UploadScreen';
import GalleryScreen from './screens/GalleryScreen';
import View360Screen from './screens/View360Screen';

import { colors } from './constants/theme';

export type RootStackParamList = {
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

export default function App() {
  useEffect(() => { loadSounds(); }, []);

  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Stack.Navigator
        initialRouteName="Home"
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Upload" component={UploadScreen} options={{ title: 'Upload Photo' }} />
        <Stack.Screen name="Gallery" component={GalleryScreen} options={{ title: 'Your Hairstyles' }} />
        <Stack.Screen name="View360" component={View360Screen} options={{ headerShown: false }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
