import { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { db } from '../../db/client';
import { trips } from '../../db/schema';
import { useTripContext } from '../../context/TripContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import FormField from '../../components/FormField';

export default function AddTripScreen() {
  const [name, setName]        = useState('');
  const [destination, setDest] = useState('');
  const [startDate, setStart]  = useState('');
  const [endDate, setEnd]      = useState('');
  const [notes, setNotes]      = useState('');
  const [error, setError]      = useState('');
  const { reloadTrips }        = useTripContext();
  const { userId }             = useAuth();
  const { colors }             = useTheme();
  const router                 = useRouter();

  const save = async () => {
    // This shows an error if the user doesn't put in all three name, destination and dates
    if (!name.trim() || !destination.trim() || !startDate || !endDate) {
      setError('Name, destination, and dates are required.');
      return;
    }
    // This shows and error if the user is not logged in
    if (!userId) {
      setError('You must be logged in to create a trip.');
      return;
    }
    await db.insert(trips).values({
      userId,
      name: name.trim(),
      destination: destination.trim(),
      startDate, endDate,
      notes: notes.trim() || null,
      createdAt: new Date().toISOString(),
    });
    await reloadTrips();
    router.back();
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>New Trip ✈️</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FormField label='Trip name' placeholder='e.g. Italian Adventure'
        value={name} onChangeText={setName} />
      <FormField label='Destination' placeholder='e.g. Rome, Italy'
        value={destination} onChangeText={setDest} />
      <FormField label='Start date (YYYY-MM-DD)' placeholder='2026-06-01'
        value={startDate} onChangeText={setStart} />
      <FormField label='End date (YYYY-MM-DD)' placeholder='2026-06-14'
        value={endDate} onChangeText={setEnd} />
      <FormField label='Notes (optional)' placeholder='Any notes'
        value={notes} onChangeText={setNotes} multiline />
      <TouchableOpacity
        style={[styles.btn, { backgroundColor: colors.primary }]}
        onPress={save}
        accessibilityLabel='Save trip'
      >
        <Text style={styles.btnText}>Save Trip</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title:     { fontSize: 24, fontWeight: '700', marginBottom: 16 },
  error:     { color: 'red', marginBottom: 12 },
  btn:       { borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 24 },
  btnText:   { color: '#fff', fontSize: 16, fontWeight: '600' },
});