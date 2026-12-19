import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { getAppServices } from '../appServices';
import { ServicesProvider } from '../state/ServicesContext';
import { colors } from '../ui/theme';

export default function RootLayout() {
  return (
    <ServicesProvider services={getAppServices()}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.card },
          headerTitleStyle: { fontWeight: '700', color: colors.text },
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: "Today's visits" }} />
        <Stack.Screen name="log" options={{ title: 'Log a visit', presentation: 'modal' }} />
      </Stack>
    </ServicesProvider>
  );
}
