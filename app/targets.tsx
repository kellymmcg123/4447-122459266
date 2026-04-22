import { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Alert, Modal
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { db } from '../db/client';
import { targets, activities, categories } from '../db/schema';
import { eq } from 'drizzle-orm';
import { differenceInMinutes, parseISO } from 'date-fns';
import { useTheme } from '../context/ThemeContext';

function getDurationMins(startTime: string, endTime: string): number {
  try {
    return Math.max(differenceInMinutes(parseISO(endTime), parseISO(startTime)), 0);
  } catch { return 0; }
}

function formatMins(totalMins: number): string {
  if (totalMins === 0) return '0m';
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function ProgressBar({ progress, color }: { progress: number; color: string }) {
  return (
    <View style={bar.track}>
      <View style={[bar.fill, { width: `${Math.min(progress * 100, 100)}%`, backgroundColor: color }]} />
    </View>
  );
}
const bar = StyleSheet.create({
  track: { height: 10, backgroundColor: '#E0E0E0', borderRadius: 5, overflow: 'hidden', marginVertical: 6 },
  fill:  { height: 10, borderRadius: 5 },
});

export default function TargetsScreen() {
  const { tripId }    = useLocalSearchParams<{ tripId: string }>();
  const { colors }    = useTheme();

  const [targetList,   setTargetList]   = useState<any[]>([]);
  const [actSummary,   setActSummary]   = useState<Record<number, number>>({});
  const [countSummary, setCountSummary] = useState<Record<number, number>>({});
  const [catList,      setCatList]      = useState<any[]>([]);
  const [showForm,     setShowForm]     = useState(false);
  const [period,       setPeriod]       = useState<'weekly' | 'monthly' | 'daily'>('weekly');
  const [metric,       setMetric]       = useState<'duration' | 'count'>('duration');
  const [targetValue,  setTargetValue]  = useState('');
  const [categoryId,   setCategoryId]   = useState<number | null>(null);
  const [formError,    setFormError]    = useState('');

  const reload = async () => {
    const [t, acts, cats] = await Promise.all([
      db.select().from(targets).where(eq(targets.tripId, Number(tripId))),
      db.select().from(activities).where(eq(activities.tripId, Number(tripId))),
      db.select().from(categories),
    ]);
    setTargetList(t);
    setCatList(cats);
    const durSummary: Record<number, number> = {};
    const cntSummary: Record<number, number> = {};
    for (const a of acts) {
      if (a.completed === 1) {
        const mins = getDurationMins(a.startTime, a.endTime);
        durSummary[a.categoryId] = (durSummary[a.categoryId] ?? 0) + mins;
        cntSummary[a.categoryId] = (cntSummary[a.categoryId] ?? 0) + (a.count ?? 1);
      }
    }
    setActSummary(durSummary);
    setCountSummary(cntSummary);
  };

  useEffect(() => { reload(); }, [tripId]);

  const resetForm = () => {
    setPeriod('weekly'); setMetric('duration');
    setTargetValue(''); setCategoryId(null);
    setFormError(''); setShowForm(false);
  };

  const saveTarget = async () => {
    const val = Number(targetValue);
    if (!targetValue || isNaN(val) || val <= 0) {
      setFormError('Please enter a valid target value greater than 0.');
      return;
    }
    await db.insert(targets).values({
      tripId: Number(tripId), categoryId, period, metric,
      targetValue: val, createdAt: new Date().toISOString(),
    });
    await reload();
    resetForm();
  };

  const deleteTarget = (id: number) => {
    Alert.alert('Delete Target', 'Are you sure you want to delete this target?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await db.delete(targets).where(eq(targets.id, id));
        await reload();
      }},
    ]);
  };

  const totalDuration = Object.values(actSummary).reduce((a, b) => a + b, 0);
  const totalCount    = Object.values(countSummary).reduce((a, b) => a + b, 0);
  const getCatName    = (id: number | null) =>
    !id ? 'All Categories' : catList.find(c => c.id === id)?.name ?? 'Unknown';

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: colors.text }]}>Targets 🎯</Text>
        <TouchableOpacity style={[styles.addBtn, { backgroundColor: colors.primary }]}
          onPress={() => setShowForm(true)} accessibilityLabel="Add new target">
          <Text style={styles.addBtnText}>+ Add Target</Text>
        </TouchableOpacity>
      </View>

      {targetList.length === 0 && (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🎯</Text>
          <Text style={[styles.emptyText, { color: colors.text }]}>No targets set yet.</Text>
          <Text style={[styles.emptySubtext, { color: colors.subtext }]}>
            Tap "Add Target" to set a goal for this trip.
          </Text>
        </View>
      )}

      {targetList.map(t => {
        const isDuration       = t.metric === 'duration';
        const summary          = isDuration ? actSummary : countSummary;
        const totalAll         = isDuration ? totalDuration : totalCount;
        const actual           = t.categoryId ? summary[t.categoryId] ?? 0 : totalAll;
        const pct              = t.targetValue > 0 ? actual / t.targetValue : 0;
        const exceeded         = actual > t.targetValue;
        const unmet            = actual < t.targetValue;
        const remaining        = Math.max(t.targetValue - actual, 0);
        const color            = exceeded ? '#27AE60' : unmet ? '#2E86C1' : '#F39C12';
        const actualDisplay    = isDuration ? formatMins(actual)        : String(actual);
        const targetDisplay    = isDuration ? formatMins(t.targetValue) : String(t.targetValue);
        const remainingDisplay = isDuration ? formatMins(remaining)     : String(remaining);
        const unit             = isDuration ? '' : ' activities';

        return (
          <View key={t.id} style={[
            styles.card, { backgroundColor: colors.card, borderColor: colors.border },
            exceeded && styles.cardExceeded,
            unmet && pct < 0.3 && styles.cardUnmet,
          ]}>
            <View style={styles.cardHeader}>
              <View>
                <Text style={[styles.cardTitle, { color: colors.text }]}>
                  {t.period.charAt(0).toUpperCase() + t.period.slice(1)} ·{' '}
                  {t.metric.charAt(0).toUpperCase() + t.metric.slice(1)}
                </Text>
                <Text style={[styles.cardCategory, { color: colors.subtext }]}>
                  📂 {getCatName(t.categoryId)}
                </Text>
              </View>
              <TouchableOpacity onPress={() => deleteTarget(t.id)}
                accessibilityLabel="Delete target" style={styles.deleteBtn}>
                <Text style={styles.deleteBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ProgressBar progress={pct} color={color} />

            <View style={styles.statsRow}>
              <Text style={[styles.statsActual, { color: colors.text }]}>
                {actualDisplay}<Text style={[styles.statsUnit, { color: colors.subtext }]}>{unit}</Text>
              </Text>
              <Text style={[styles.statsOf, { color: colors.subtext }]}>of {targetDisplay}{unit}</Text>
            </View>

            {exceeded ? (
              <View style={[styles.badge, styles.badgeGreen]}>
                <Text style={styles.badgeText}>✅ Target exceeded!</Text>
              </View>
            ) : unmet ? (
              <View style={[styles.badge, styles.badgeBlue]}>
                <Text style={styles.badgeText}>⏳ {remainingDisplay}{unit} remaining</Text>
              </View>
            ) : (
              <View style={[styles.badge, styles.badgeGold]}>
                <Text style={styles.badgeText}>🎯 Target met!</Text>
              </View>
            )}
          </View>
        );
      })}

      <Modal visible={showForm} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.background }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>New Target</Text>
            {formError ? <Text style={styles.formError}>{formError}</Text> : null}

            <Text style={[styles.formLabel, { color: colors.subtext }]}>Period</Text>
            <View style={styles.segmented}>
              {(['daily', 'weekly', 'monthly'] as const).map(p => (
                <TouchableOpacity key={p}
                  style={[styles.segment, { backgroundColor: colors.card, borderColor: colors.border },
                    period === p && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                  onPress={() => setPeriod(p)} accessibilityLabel={`Set period to ${p}`}>
                  <Text style={[styles.segmentText, { color: colors.text },
                    period === p && styles.segmentTextActive]}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.formLabel, { color: colors.subtext }]}>Metric</Text>
            <View style={styles.segmented}>
              {(['duration', 'count'] as const).map(m => (
                <TouchableOpacity key={m}
                  style={[styles.segment, { backgroundColor: colors.card, borderColor: colors.border },
                    metric === m && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                  onPress={() => setMetric(m)} accessibilityLabel={`Set metric to ${m}`}>
                  <Text style={[styles.segmentText, { color: colors.text },
                    metric === m && styles.segmentTextActive]}>
                    {m === 'duration' ? '⏱ Duration' : '🔢 Count'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.formLabel, { color: colors.subtext }]}>
              Target value ({metric === 'duration' ? 'minutes' : 'number of activities'})
            </Text>
            <View style={styles.valueRow}>
              {(metric === 'duration' ? [60, 120, 180, 300, 480] : [1, 2, 3, 5, 10]).map(v => (
                <TouchableOpacity key={v}
                  style={[styles.valueChip, { backgroundColor: colors.card, borderColor: colors.border },
                    targetValue === String(v) && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                  onPress={() => setTargetValue(String(v))} accessibilityLabel={`Set target to ${v}`}>
                  <Text style={[styles.valueChipText, { color: colors.text },
                    targetValue === String(v) && styles.valueChipTextActive]}>
                    {metric === 'duration' ? formatMins(v) : v}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.formLabel, { color: colors.subtext }]}>
              Category (optional — leave blank for global)
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
              <TouchableOpacity
                style={[styles.catChip, { backgroundColor: colors.card, borderColor: colors.border },
                  !categoryId && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                onPress={() => setCategoryId(null)} accessibilityLabel="Set target for all categories">
                <Text style={[styles.catChipText, { color: colors.text },
                  !categoryId && { color: '#fff' }]}>🌍 All</Text>
              </TouchableOpacity>
              {catList.map(c => (
                <TouchableOpacity key={c.id}
                  style={[styles.catChip, { backgroundColor: colors.card, borderColor: colors.border },
                    categoryId === c.id && { backgroundColor: c.color, borderColor: c.color }]}
                  onPress={() => setCategoryId(c.id)} accessibilityLabel={`Set target for ${c.name}`}>
                  <Text style={[styles.catChipText, { color: colors.text },
                    categoryId === c.id && { color: '#fff' }]}>
                    {c.icon} {c.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.modalBtns}>
              <TouchableOpacity style={[styles.modalCancel, { borderColor: colors.border }]}
                onPress={resetForm} accessibilityLabel="Cancel">
                <Text style={[styles.modalCancelText, { color: colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalSave, { backgroundColor: colors.primary }]}
                onPress={saveTarget} accessibilityLabel="Save target">
                <Text style={styles.modalSaveText}>Save Target</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:          { flex: 1, padding: 16 },
  headerRow:          { flexDirection: 'row', justifyContent: 'space-between',
                        alignItems: 'center', marginBottom: 16 },
  title:              { fontSize: 24, fontWeight: '700' },
  addBtn:             { borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  addBtnText:         { color: '#fff', fontWeight: '600', fontSize: 14 },
  empty:              { alignItems: 'center', marginTop: 60 },
  emptyIcon:          { fontSize: 48, marginBottom: 12 },
  emptyText:          { fontSize: 18, fontWeight: '600' },
  emptySubtext:       { fontSize: 14, marginTop: 4, textAlign: 'center' },
  card:               { borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: 1 },
  cardExceeded:       { borderColor: '#27AE60', borderWidth: 2 },
  cardUnmet:          { borderColor: '#E74C3C', borderWidth: 1 },
  cardHeader:         { flexDirection: 'row', justifyContent: 'space-between',
                        alignItems: 'flex-start', marginBottom: 4 },
  cardTitle:          { fontSize: 15, fontWeight: '700' },
  cardCategory:       { fontSize: 13, marginTop: 2 },
  deleteBtn:          { padding: 4 },
  deleteBtnText:      { color: '#C0392B', fontSize: 16, fontWeight: '700' },
  statsRow:           { flexDirection: 'row', justifyContent: 'space-between',
                        alignItems: 'baseline', marginTop: 4 },
  statsActual:        { fontSize: 22, fontWeight: '800' },
  statsUnit:          { fontSize: 13, fontWeight: '400' },
  statsOf:            { fontSize: 13 },
  badge:              { borderRadius: 6, paddingHorizontal: 10, paddingVertical: 5,
                        alignSelf: 'flex-start', marginTop: 8 },
  badgeGreen:         { backgroundColor: '#D4EFDF' },
  badgeBlue:          { backgroundColor: '#D6EAF8' },
  badgeGold:          { backgroundColor: '#FDEBD0' },
  badgeText:          { fontSize: 12, fontWeight: '600', color: '#333' },
  modalOverlay:       { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard:          { borderTopLeftRadius: 20, borderTopRightRadius: 20,
                        padding: 24, paddingBottom: 40 },
  modalTitle:         { fontSize: 20, fontWeight: '700', marginBottom: 16 },
  formError:          { color: '#C0392B', marginBottom: 10, fontSize: 13 },
  formLabel:          { fontSize: 13, fontWeight: '600', marginBottom: 8, marginTop: 14 },
  segmented:          { flexDirection: 'row', gap: 8 },
  segment:            { flex: 1, borderWidth: 1, borderRadius: 8,
                        padding: 10, alignItems: 'center' },
  segmentText:        { fontSize: 13, fontWeight: '600' },
  segmentTextActive:  { color: '#fff' },
  valueRow:           { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  valueChip:          { borderWidth: 1, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  valueChipText:      { fontSize: 14, fontWeight: '600' },
  valueChipTextActive:{ color: '#fff' },
  catScroll:          { marginBottom: 4 },
  catChip:            { borderWidth: 1, borderRadius: 20, paddingHorizontal: 12,
                        paddingVertical: 6, marginRight: 8 },
  catChipText:        { fontSize: 13 },
  modalBtns:          { flexDirection: 'row', gap: 12, marginTop: 24 },
  modalCancel:        { flex: 1, borderWidth: 1, borderRadius: 10,
                        padding: 14, alignItems: 'center' },
  modalCancelText:    { fontWeight: '600' },
  modalSave:          { flex: 1, borderRadius: 10, padding: 14, alignItems: 'center' },
  modalSaveText:      { color: '#fff', fontWeight: '700' },
});