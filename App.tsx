import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import HomeScreen from './screens/HomeScreen';
import UploadScreen from './screens/UploadScreen';
import PreviewScreen from './screens/PreviewScreen';
import GeneratingScreen from './screens/GeneratingScreen';
import ResultsScreen from './screens/ResultsScreen';

import { colors } from './constants/theme';

export type RootStackParamList = {
  Home: undefined;
  Upload: undefined;
  Preview: { imageUri: string };
  Generating: {
    imageUri: string;
    styleId: string;
    styleLabel: string;
    styleEmoji: string;
    colorLabel: string;
  };
  Results: {
    imageUri: string;
    styleLabel: string;
    styleEmoji: string;
    output: string;
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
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
        <Stack.Screen name="Preview" component={PreviewScreen} options={{ title: 'Choose Style' }} />
        <Stack.Screen name="Generating" component={GeneratingScreen} options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="Results" component={ResultsScreen} options={{ title: 'Your New Look' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
