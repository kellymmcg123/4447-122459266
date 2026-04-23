import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Switch, ActivityIndicator, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { db } from '../../../../../db/client';
import { activities, categories } from '../../../../../db/schema';
import { eq } from 'drizzle-orm';
import FormField from '../../../../../components/FormField';
import { differenceInMinutes, parseISO, format } from 'date-fns';
import { useTheme } from '../../../../../context/ThemeContext';

function calcDuration(start: string, end: string): string {
  try {
    const mins = differenceInMinutes(parseISO(end), parseISO(start));
    if (mins <= 0) return '';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  } catch { return ''; }
}

function splitISO(iso: string): { date: string; time: string } {
  try {
    const d = parseISO(iso);
    return { date: format(d, 'yyyy-MM-dd'), time: format(d, 'HH:mm') };
  } catch { return { date: '', time: '' }; }
}

export default function EditActivityScreen() {
  const { id: tripId, actId } = useLocalSearchParams<{ id: string; actId: string }>();
  const router                = useRouter();
  const { colors }            = useTheme();

  const [title, setTitle]           = useState('');
  const [startDate, setStartDate]   = useState('');
  const [startTime, setStartTime]   = useState('');
  const [endDate, setEndDate]       = useState('');
  const [endTime, setEndTime]       = useState('');
  const [count, setCount]           = useState('1');
  const [notes, setNotes]           = useState('');
  const [completed, setCompleted]   = useState(false);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [catList, setCatList]       = useState<any[]>([]);
  const [error, setError]           = useState('');
  const [loading, setLoading]       = useState(true);

  useEffect(() => {
    (async () => {
      const [act, cats] = await Promise.all([
        db.select().from(activities).where(eq(activities.id, Number(actId))),
        db.select().from(categories),
      ]);
      if (act.length) {
        const a     = act[0];
        const start = splitISO(a.startTime);
        const end   = splitISO(a.endTime);
        setTitle(a.title);
        setStartDate(start.date);
        setStartTime(start.time);
        setEndDate(end.date);
        setEndTime(end.time);
        setCount(String(a.count));
        setNotes(a.notes ?? '');
        setCompleted(a.completed === 1);
        setCategoryId(a.categoryId);
      }
      setCatList(cats);
      setLoading(false);
    })();
  }, [actId]);

  // This calculates the duration between start and end date
  const startISO = `${startDate}T${startTime}:00`;
  const endISO   = `${endDate}T${endTime}:00`;
  const duration = calcDuration(startISO, endISO);

  const save = async () => {
    if (!title.trim()) { setError('Activity title is required.'); return; } // This shows an error if the user doesn't include a title for the activity
    if (!categoryId)   { setError('Please select a category.'); return; } // This shows and error if the user doesn't pick a category
    const mins = differenceInMinutes(parseISO(endISO), parseISO(startISO));
    if (mins <= 0) { setError('End time must be after start time.'); return; } // This shows an error if the end time is before the start time
    await db.update(activities).set({
      title: title.trim(), startTime: startISO, endTime: endISO,
      count: Number(count) || 1, notes: notes.trim() || null,
      completed: completed ? 1 : 0, categoryId,
    }).where(eq(activities.id, Number(actId)));
    router.back();
  };

  // This makes sure that the user is certain about deleting an activity
  const handleDelete = () => {
    Alert.alert('Delete Activity', 'Are you sure you want to delete this activity?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await db.delete(activities).where(eq(activities.id, Number(actId)));
        router.back();
      }},
    ]);
  };

  if (loading) {
    return <ActivityIndicator style={{ flex: 1 }} size="large" color="#2E86C1" />;
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Edit Activity ✏️</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FormField label="Activity title" placeholder="e.g. Palma Cathedral visit"
        value={title} onChangeText={setTitle} />

      <Text style={[styles.sectionLabel, { color: colors.primary }]}>Start</Text>
      <View style={styles.dateTimeRow}>
        <View style={styles.dateField}>
          <FormField label="Date" placeholder="YYYY-MM-DD"
            value={startDate} onChangeText={setStartDate} />
        </View>
        <View style={styles.timeField}>
          <FormField label="Time (HH:MM)" placeholder="09:00"
            value={startTime} onChangeText={setStartTime} />
        </View>
      </View>

      <Text style={[styles.sectionLabel, { color: colors.primary }]}>End</Text>
      <View style={styles.dateTimeRow}>
        <View style={styles.dateField}>
          <FormField label="Date" placeholder="YYYY-MM-DD"
            value={endDate} onChangeText={setEndDate} />
        </View>
        <View style={styles.timeField}>
          <FormField label="Time (HH:MM)" placeholder="10:00"
            value={endTime} onChangeText={setEndTime} />
        </View>
      </View>

      {duration ? (
        <View style={[styles.durationBadge, { backgroundColor: colors.card }]}>
          <Text style={[styles.durationText, { color: colors.accent }]}>⏱ Duration: {duration}</Text>
        </View>
      ) : null}

      <FormField label="Count" placeholder="e.g. 1" value={count} onChangeText={setCount} />
      <FormField label="Notes (optional)" placeholder="Any notes..."
        value={notes} onChangeText={setNotes} multiline />

      <View style={styles.toggleRow}>
        <Text style={[styles.toggleLabel, { color: colors.text }]}>Completed</Text>
        <Switch value={completed} onValueChange={setCompleted}
          trackColor={{ false: '#ddd', true: '#27AE60' }} thumbColor="#fff" />
      </View>

      <Text style={[styles.label, { color: colors.text }]}>Category *</Text>
      <View style={styles.catGrid}>
        {catList.map(c => (
          <TouchableOpacity
            key={c.id}
            style={[styles.catChip,
              { backgroundColor: colors.card, borderColor: colors.border },
              categoryId === c.id && { backgroundColor: c.color, borderColor: c.color }]}
            onPress={() => setCategoryId(c.id)}
            accessibilityLabel={`Select category ${c.name}`}
          >
            <Text style={styles.catIcon}>{c.icon}</Text>
            <Text style={[styles.catName, { color: colors.text },
              categoryId === c.id && { color: '#fff' }]}>
              {c.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={[styles.btn, { backgroundColor: colors.primary }]}
        onPress={save} accessibilityLabel="Save changes">
        <Text style={styles.btnText}>Save Changes</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.deleteBtn}
        onPress={handleDelete} accessibilityLabel="Delete activity">
        <Text style={styles.btnText}>Delete Activity</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:     { flex: 1, padding: 20 },
  title:         { fontSize: 24, fontWeight: '700', marginBottom: 16 },
  error:         { color: 'red', marginBottom: 12 },
  sectionLabel:  { fontSize: 14, fontWeight: '700', marginTop: 8, marginBottom: 4 },
  dateTimeRow:   { flexDirection: 'row', gap: 10 },
  dateField:     { flex: 2 },
  timeField:     { flex: 1 },
  durationBadge: { borderRadius: 8, padding: 10, marginBottom: 14, alignItems: 'center' },
  durationText:  { fontWeight: '700', fontSize: 14 },
  toggleRow:     { flexDirection: 'row', justifyContent: 'space-between',
                   alignItems: 'center', marginBottom: 20 },
  toggleLabel:   { fontSize: 15, fontWeight: '600' },
  label:         { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  catGrid:       { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  catChip:       { flexDirection: 'row', alignItems: 'center', gap: 4,
                   borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  catIcon:       { fontSize: 16 },
  catName:       { fontSize: 13 },
  btn:           { borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 8 },
  deleteBtn:     { backgroundColor: '#C0392B', borderRadius: 10,
                   padding: 14, alignItems: 'center', marginTop: 12, marginBottom: 40 },
  btnText:       { color: '#fff', fontSize: 16, fontWeight: '600' },
});