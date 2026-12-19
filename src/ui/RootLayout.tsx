import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { getAppServices } from '../core/services/appServices';
import { stackScreenOptions } from '../styles/RootLayout.styles';
import { ServicesProvider } from './ServicesProvider';

export default function RootLayout() {
  return (
    <ServicesProvider services={getAppServices()}>
      <StatusBar style="dark" />
      <Stack screenOptions={stackScreenOptions}>
        <Stack.Screen name="index" options={{ title: "Today's visits" }} />
        <Stack.Screen name="log" options={{ title: 'Log a visit', presentation: 'modal' }} />
      </Stack>
    </ServicesProvider>
  );
}
