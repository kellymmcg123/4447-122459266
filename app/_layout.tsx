import { Stack, useRouter, useSegments } from 'expo-router';
import { useState, useEffect } from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import { db } from '../db/client';
import { trips } from '../db/schema';
import { eq } from 'drizzle-orm';
import { seedIfEmpty } from '../db/seed';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { TripContext, Trip } from '../context/TripContext';

function AuthGate({ children }: { children: React.ReactNode }) {
  const { userId } = useAuth();
  const segments   = useSegments();
  const router     = useRouter();

  useEffect(() => {
    const inAuth = segments[0] === '(auth)';
    if (!userId && !inAuth) router.replace('/(auth)/login');
    if (userId && inAuth)   router.replace('/(tabs)');
  }, [userId, segments]);

  return <>{children}</>;
}

function ThemedStack() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle:         { backgroundColor: colors.card },
        headerTintColor:     colors.accent,
        headerTitleStyle:    { color: colors.text, fontWeight: '700' },
        headerShadowVisible: false,
        contentStyle:        { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)"      options={{ headerShown: false }} />
      <Stack.Screen name="(auth)/login"    options={{ headerShown: false }} />
      <Stack.Screen name="(auth)/register" options={{ headerShown: false }} />
      <Stack.Screen name="trip/add"    options={{ title: 'New Trip' }} />
      <Stack.Screen name="trip/[id]/index"        options={{ title: 'Activities' }} />
      <Stack.Screen name="trip/[id]/edit"         options={{ title: 'Edit Trip' }} />
      <Stack.Screen name="trip/[id]/activity/add" options={{ title: 'New Activity' }} />
      <Stack.Screen name="trip/[id]/activity/[actId]/edit" options={{ title: 'Edit Activity' }} />
      <Stack.Screen name="categories"  options={{ title: 'Categories' }} />
      <Stack.Screen name="targets"     options={{ title: 'Targets' }} />
    </Stack>
  );
}

function AppLayout() {
  const { userId }              = useAuth();
  const [tripList, setTripList] = useState<Trip[]>([]);
  const [ready, setReady]       = useState(false);

  const reloadTrips = async () => {
    if (!userId) { setTripList([]); return; }
    const rows = await db.select().from(trips).where(eq(trips.userId, userId));
    setTripList(rows);
  };

  useEffect(() => {
    (async () => {
      await seedIfEmpty();
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (ready) reloadTrips();
  }, [userId, ready]);

  if (!ready) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F0F4F8' }}>
        <ActivityIndicator size="large" color="#1E3A5F" />
        <Text style={{ marginTop: 12, color: '#666', fontSize: 15 }}>Loading Holiplan...</Text>
      </View>
    );
  }

  return (
    <TripContext.Provider
      value={{ trips: tripList, setTrips: setTripList, reloadTrips }}
    >
      <AuthGate>
        <ThemedStack />
      </AuthGate>
    </TripContext.Provider>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppLayout />
      </AuthProvider>
    </ThemeProvider>
  );
}