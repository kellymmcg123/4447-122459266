import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useCallback, useState } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { db } from '../../db/client';
import { trips as tripsTable, activities, categories } from '../../db/schema';
import { eq } from 'drizzle-orm';
import { useTripContext } from '../../context/TripContext';
import { useTheme } from '../../context/ThemeContext';
import { format, differenceInDays, parseISO, isAfter, isBefore, startOfDay } from 'date-fns';


function getTripStatus(startDate: string, endDate: string): { label: string; color: string } {
  const today = startOfDay(new Date());
  const start = parseISO(startDate);
  const end   = parseISO(endDate);


  // This is to show that if the trip dates are before todays date then the trip is completed
  if (isAfter(today, end)) {
    return { label: '✅ Completed', color: '#1ed369' };
  }

  // This is to show that if the trip start date is today or in 1 day then it will come up that the trip is starting today or tomorrow
  if (isBefore(today, start)) {
    const days = differenceInDays(start, today);
    if (days === 0) return { label: 'Starts today!', color: '#E67E22' };
    if (days === 1) return { label: 'Starts tomorrow', color: '#E67E22' };
    return { label: `📅 Starts in ${days} days`, color: '#2E86C1' };
  }
  
  // This is to show that if the trip end date is today or in 1 day then it will come up that the trip is ending today or tomorrow
  const daysLeft = differenceInDays(end, today);
  if (daysLeft === 0) return { label: 'Ends today!', color: '#E74C3C' };
  if (daysLeft === 1) return { label: 'Ends tomorrow', color: '#E74C3C' };
  return { label: `🗓 ${daysLeft} days left`, color: '#8E44AD' };
}

// This shows a mini progress bar on the trip
function MiniProgress({ pct, color }: { pct: number; color: string }) {
  return (
    <View style={prog.track}>
      <View style={[prog.fill, { width: `${Math.min(pct * 100, 100)}%`, backgroundColor: color }]} />
    </View>
  );
}
const prog = StyleSheet.create({
  track: { height: 4, backgroundColor: '#E0E0E0', borderRadius: 2,
           overflow: 'hidden', marginTop: 6 },
  fill:  { height: 4, borderRadius: 2 },
});

export default function TripsScreen() {
  const { trips }  = useTripContext();
  const router     = useRouter();
  const { colors } = useTheme();

// This shows a progress bar of the activities completed on the trip 
  const [completionMap, setCompletionMap] = useState<Record<number, { done: number; total: number }>>({});

  useFocusEffect(useCallback(() => {
  (async () => {
    const acts = await db.select().from(activities);
    const map: Record<number, { done: number; total: number }> = {};
    for (const a of acts) {
      if (!map[a.tripId]) map[a.tripId] = { done: 0, total: 0 };
      map[a.tripId].total++;
      if (a.completed) map[a.tripId].done++;
    }
    setCompletionMap(map);
  })();
}, [trips]));
// This shows if the user has no trips added
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {trips.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>✈️</Text>
          <Text style={[styles.emptyText, { color: colors.text }]}>No trips yet.</Text>
          <Text style={[styles.emptySubtext, { color: colors.subtext }]}>
            Tap + to plan your first holiday!
          </Text>
        </View>
      ) : (
        <FlatList
          data={trips}
          keyExtractor={t => String(t.id)}
          contentContainerStyle={{ paddingBottom: 80 }}
          renderItem={({ item }) => {
            const status     = getTripStatus(item.startDate, item.endDate);
            const completion = completionMap[item.id] ?? { done: 0, total: 0 };
            const pct        = completion.total > 0 ? completion.done / completion.total : 0;

            // This is how the trips are displayed 
            return (
              <TouchableOpacity
                style={[styles.card, { backgroundColor: colors.card }]}
                onPress={() => router.push(`/trip/${item.id}`)}
                accessibilityLabel={`Open trip ${item.name}`}
              >
                <Text style={[styles.tripName, { color: colors.text }]}>
                  ✈️  {item.name}
                </Text>

                <Text style={{ color: colors.subtext, marginBottom: 2 }}>
                  📍 {item.destination}
                </Text>
                <Text style={{ color: colors.subtext, marginBottom: 8 }}>
                  {format(new Date(item.startDate), 'dd MMM')} - {' '}
                  {format(new Date(item.endDate), 'dd MMM yyyy')}
                </Text>

                <View style={[styles.statusBadge, { backgroundColor: status.color + '22' }]}>
                  <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
                </View>

                {completion.total > 0 && (
                  <View style={styles.completionRow}>
                    <MiniProgress pct={pct} color={pct === 1 ? '#1ed369' : colors.accent} />
                    <Text style={[styles.completionLabel, { color: colors.subtext }]}>
                      {completion.done}/{completion.total} activities done
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* This is the button that allows the user to add a trip */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.primary }]}
        onPress={() => router.push('/trip/add')}
        accessibilityLabel="Add new trip"
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container:       { flex: 1, padding: 16 },
  empty:           { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyIcon:       { fontSize: 48, marginBottom: 12 },
  emptyText:       { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  emptySubtext:    { fontSize: 14 },
  card:            { borderRadius: 14, padding: 16, marginTop: 25,
                     shadowColor: '#000', shadowOpacity: .08,
                     shadowRadius: 6, elevation: 2 },
  tripName:        { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  statusBadge:     { alignSelf: 'flex-start', borderRadius: 8,
                     paddingHorizontal: 10, paddingVertical: 4, marginBottom: 8 },
  statusText:      { fontSize: 12, fontWeight: '700' },
  completionRow:   { marginTop: 4 },
  completionLabel: { fontSize: 11, marginTop: 4 },
  fab:             { position: 'absolute', right: 20, bottom: 24,
                     width: 56, height: 56, borderRadius: 28,
                     justifyContent: 'center', alignItems: 'center', elevation: 4 },
  fabText:         { color: '#fff', fontSize: 28, lineHeight: 30 },
});