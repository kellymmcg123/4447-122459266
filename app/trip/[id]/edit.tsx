import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { db } from '../../../db/client';
import { trips } from '../../../db/schema';
import { eq } from 'drizzle-orm';
import { useTripContext } from '../../../context/TripContext';
import { useTheme } from '../../../context/ThemeContext';
import FormField from '../../../components/FormField';

export default function EditTripScreen() {
  const { id }          = useLocalSearchParams<{ id: string }>();
  const { reloadTrips } = useTripContext();
  const { colors }      = useTheme();
  const router          = useRouter();

  const [name, setName]       = useState('');
  const [destination, setDest]= useState('');
  const [startDate, setStart] = useState('');
  const [endDate, setEnd]     = useState('');
  const [notes, setNotes]     = useState('');
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const rows = await db.select().from(trips).where(eq(trips.id, Number(id)));
      if (rows.length) {
        const t = rows[0];
        setName(t.name);
        setDest(t.destination);
        setStart(t.startDate);
        setEnd(t.endDate);
        setNotes(t.notes ?? '');
      }
      setLoading(false);
    })();
  }, [id]);

  // This shows an error if the user doesn't put in all three name, destination and dates
  const save = async () => {
    if (!name.trim() || !destination.trim() || !startDate || !endDate) {
      setError('Name, destination, and dates are required.');
      return;
    }
    await db.update(trips).set({
      name: name.trim(),
      destination: destination.trim(),
      startDate, endDate,
      notes: notes.trim() || null,
    }).where(eq(trips.id, Number(id)));
    await reloadTrips();
    router.back();
  };

  // This makes sure that the user definitely wants to delete the whole trip and all information associated with it
  const handleDelete = () => {
    Alert.alert('Delete Trip', 'This will delete the trip and all its activities. Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await db.delete(trips).where(eq(trips.id, Number(id)));
        await reloadTrips();
        router.replace('/(tabs)');
      }},
    ]);
  };

  if (loading) {
    return <ActivityIndicator style={{ flex: 1 }} size="large" color="#2E86C1" />;
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Edit Trip ✏️</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FormField label="Trip name" placeholder="e.g. Italian Adventure"
        value={name} onChangeText={setName} />
      <FormField label="Destination" placeholder="e.g. Rome, Italy"
        value={destination} onChangeText={setDest} />
      <FormField label="Start date (YYYY-MM-DD)" placeholder="2026-06-01"
        value={startDate} onChangeText={setStart} />
      <FormField label="End date (YYYY-MM-DD)" placeholder="2026-06-14"
        value={endDate} onChangeText={setEnd} />
      <FormField label="Notes (optional)" placeholder="Any notes"
        value={notes} onChangeText={setNotes} multiline />

      <TouchableOpacity
        style={[styles.btn, { backgroundColor: colors.primary }]}
        onPress={save} accessibilityLabel="Save changes"
      >
        <Text style={styles.btnText}>Save Changes</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.deleteBtn}
        onPress={handleDelete} accessibilityLabel="Delete trip"
      >
        <Text style={styles.btnText}>Delete Trip</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title:     { fontSize: 24, fontWeight: '700', marginBottom: 16 },
  error:     { color: 'red', marginBottom: 12 },
  btn:       { borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 24 },
  deleteBtn: { backgroundColor: '#C0392B', borderRadius: 10,
               padding: 14, alignItems: 'center', marginTop: 12 },
  btnText:   { color: '#fff', fontSize: 16, fontWeight: '600' },
});