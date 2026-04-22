import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { db } from '../../db/client'
import { trips as tripsTable, activities, categories } from '../../db/schema';
import { useTripContext } from '../../context/TripContext';
import { useTheme } from '../../context/ThemeContext';
import { format } from 'date-fns';

export default function TripsScreen() {
  const tripContext = useTripContext();
  const { trips } = tripContext;
  const router = useRouter();
  const { colors } = useTheme();

  useEffect(() => {
    (async () => {
      try {
        const t = await db.select().from(tripsTable);
        const a = await db.select().from(activities);
        const c = await db.select().from(categories);
        console.log('TRIPS:', t.length);
        console.log('ACTIVITIES:', a.length);
        console.log('CATEGORIES:', c.length);
      } catch (err) {
        console.log('DB CHECK ERROR:', err);
      }
    })();
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {trips.length === 0 ? (
        <View style={styles.empty}>
          <Text style={[styles.emptyText, { color: colors.text }]}>
            No trips yet. Tap + to add one! ✈️
          </Text>
        </View>
      ) : (
        <FlatList
          data={trips}
          keyExtractor={t => String(t.id)}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: colors.card }]}
              onPress={() => router.push(`/trip/${item.id}`)}
              accessibilityLabel={`Open trip ${item.name}`}
            >
              <Text style={[styles.tripName, { color: colors.text }]}>
                ✈️  {item.name}
              </Text>
              <Text style={{ color: colors.subtext }}>
                📍 {item.destination}
              </Text>
              <Text style={{ color: colors.subtext }}>
                {format(new Date(item.startDate), 'dd MMM')} →
                {format(new Date(item.endDate), 'dd MMM yyyy')}
              </Text>
            </TouchableOpacity>
          )}
        />
      )}

      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.primary }]}
        onPress={() => router.push('/trip/add')}
        accessibilityLabel='Add new trip'
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  empty:     { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: 16 },
  card:      { borderRadius: 12, padding: 16, marginBottom: 12,
               shadowColor: '#000', shadowOpacity: .08,
               shadowRadius: 6, elevation: 2 },
  tripName:  { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  fab:       { position: 'absolute', right: 20, bottom: 24,
               width: 56, height: 56, borderRadius: 28,
               justifyContent: 'center', alignItems: 'center', elevation: 4 },
  fabText:   { color: '#fff', fontSize: 28, lineHeight: 30 },
});