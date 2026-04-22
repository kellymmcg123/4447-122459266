import { useState, useEffect, useMemo } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, TextInput, ScrollView, Modal
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { db } from '../../../db/client';
import { activities, categories } from '../../../db/schema';
import { eq } from 'drizzle-orm';
import { differenceInMinutes, parseISO, format } from 'date-fns';
import { useTheme } from '../../../context/ThemeContext';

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

function formatDisplay(iso: string): string {
  try { return format(parseISO(iso), 'dd MMM HH:mm'); }
  catch { return iso; }
}

export default function TripDetailScreen() {
  const { id }  = useLocalSearchParams<{ id: string }>();
  const router  = useRouter();
  const { colors } = useTheme();

  const [actList, setActList] = useState<any[]>([]);
  const [catList, setCatList] = useState<any[]>([]);
  const [search,      setSearch]      = useState('');
  const [filterCatId, setFilterCatId] = useState<number | null>(null);
  const [filterFrom,  setFilterFrom]  = useState('');
  const [filterTo,    setFilterTo]    = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const reload = async () => {
    const [rows, cats] = await Promise.all([
      db.select().from(activities).where(eq(activities.tripId, Number(id))),
      db.select().from(categories),
    ]);
    setActList(rows);
    setCatList(cats);
  };

  useEffect(() => { reload(); }, [id]);

  const deleteActivity = async (actId: number) => {
    await db.delete(activities).where(eq(activities.id, actId));
    await reload();
  };

  const filtered = useMemo(() => {
    return actList.filter(a => {
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!a.title?.toLowerCase().includes(q) && !a.notes?.toLowerCase().includes(q)) return false;
      }
      if (filterCatId && a.categoryId !== filterCatId) return false;
      const actDate = a.startTime ? a.startTime.slice(0, 10) : '';
      if (filterFrom && actDate < filterFrom) return false;
      if (filterTo   && actDate > filterTo)   return false;
      return true;
    });
  }, [actList, search, filterCatId, filterFrom, filterTo]);

  const hasActiveFilters = filterCatId !== null || filterFrom !== '' || filterTo !== '';

  const clearFilters = () => {
    setFilterCatId(null);
    setFilterFrom('');
    setFilterTo('');
  };

  const getCatForActivity = (catId: number) => catList.find(c => c.id === catId);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>

      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Activities</Text>
        <View style={styles.headerBtns}>
          <TouchableOpacity
            onPress={() => router.push(`/targets?tripId=${id}`)}
            accessibilityLabel="View targets"
            style={[styles.editBtn, { backgroundColor: colors.card }]}
          >
            <Text style={[styles.editBtnText, { color: colors.accent }]}>🎯 Targets</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push(`/trip/${id}/edit`)}
            accessibilityLabel="Edit trip"
            style={[styles.editBtn, { backgroundColor: colors.card }]}
          >
            <Text style={[styles.editBtnText, { color: colors.accent }]}>Edit ✏️</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.searchRow}>
        <TextInput
          style={[styles.searchInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
          placeholder="🔍  Search activities..."
          placeholderTextColor={colors.subtext}
          value={search}
          onChangeText={setSearch}
          accessibilityLabel="Search activities"
          clearButtonMode="while-editing"
        />
        <TouchableOpacity
          style={[styles.filterBtn, { backgroundColor: colors.card, borderColor: colors.border },
            hasActiveFilters && { backgroundColor: colors.primary, borderColor: colors.primary }]}
          onPress={() => setShowFilters(true)}
          accessibilityLabel="Open filters"
        >
          <Text style={[styles.filterBtnText, { color: colors.subtext },
            hasActiveFilters && { color: '#fff' }]}>
            {hasActiveFilters ? '⚙️ Filtered' : '⚙️ Filter'}
          </Text>
        </TouchableOpacity>
      </View>

      {hasActiveFilters && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          {filterCatId && (
            <View style={[styles.chip, { backgroundColor: getCatForActivity(filterCatId)?.color ?? colors.accent }]}>
              <Text style={styles.chipText}>
                {getCatForActivity(filterCatId)?.icon} {getCatForActivity(filterCatId)?.name}
              </Text>
            </View>
          )}
          {filterFrom && <View style={styles.chip}><Text style={styles.chipText}>From: {filterFrom}</Text></View>}
          {filterTo   && <View style={styles.chip}><Text style={styles.chipText}>To: {filterTo}</Text></View>}
          <TouchableOpacity style={[styles.chipClear, { borderColor: colors.border }]}
            onPress={clearFilters} accessibilityLabel="Clear all filters">
            <Text style={styles.chipClearText}>✕ Clear</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {(search || hasActiveFilters) && (
        <Text style={[styles.resultsCount, { color: colors.subtext }]}>
          {filtered.length} result{filtered.length !== 1 ? 's' : ''}
        </Text>
      )}

      <FlatList
        data={filtered}
        keyExtractor={a => String(a.id)}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>{search || hasActiveFilters ? '🔍' : '🌟'}</Text>
            <Text style={[styles.empty, { color: colors.subtext }]}>
              {search || hasActiveFilters
                ? 'No activities match your search.'
                : 'No activities yet. Tap + to add one!'}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const cat      = getCatForActivity(item.categoryId);
          const duration = calcDuration(item.startTime, item.endTime);
          const startFmt = formatDisplay(item.startTime);
          const endFmt   = formatDisplay(item.endTime);
          return (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: colors.card }]}
              onPress={() => router.push(`/trip/${id}/activity/${item.id}/edit`)}
              onLongPress={() => deleteActivity(item.id)}
              accessibilityLabel={`Activity: ${item.title}`}
            >
              <View style={styles.cardTop}>
                <Text style={[styles.actTitle, { color: colors.text }]}>
                  {item.completed === 1 ? '✅' : '⏳'} {item.title}
                </Text>
                {cat && (
                  <View style={[styles.catBadge, { backgroundColor: cat.color }]}>
                    <Text style={styles.catBadgeText}>{cat.icon} {cat.name}</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.meta, { color: colors.subtext }]}>🕐 {startFmt} → {endFmt}</Text>
              {duration ? <Text style={[styles.duration, { color: colors.accent }]}>⏱ {duration}</Text> : null}
              {item.notes ? <Text style={[styles.notes, { color: colors.subtext }]}>📝 {item.notes}</Text> : null}
            </TouchableOpacity>
          );
        }}
      />

      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.accent }]}
        onPress={() => router.push(`/trip/${id}/activity/add`)}
        accessibilityLabel="Add activity"
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <Modal visible={showFilters} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.background }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Filter Activities</Text>

            <Text style={[styles.formLabel, { color: colors.subtext }]}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
              <TouchableOpacity
                style={[styles.catChip, { backgroundColor: colors.card, borderColor: colors.border },
                  !filterCatId && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                onPress={() => setFilterCatId(null)}
                accessibilityLabel="Show all categories"
              >
                <Text style={[styles.catChipText, { color: colors.text }, !filterCatId && { color: '#fff' }]}>
                  🌍 All
                </Text>
              </TouchableOpacity>
              {catList.map(c => (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.catChip, { backgroundColor: colors.card, borderColor: colors.border },
                    filterCatId === c.id && { backgroundColor: c.color }]}
                  onPress={() => setFilterCatId(c.id)}
                  accessibilityLabel={`Filter by ${c.name}`}
                >
                  <Text style={[styles.catChipText, { color: colors.text },
                    filterCatId === c.id && { color: '#fff' }]}>
                    {c.icon} {c.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={[styles.formLabel, { color: colors.subtext }]}>Start date from (YYYY-MM-DD)</Text>
            <TextInput
              style={[styles.dateInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
              placeholder="e.g. 2025-06-01"
              placeholderTextColor={colors.subtext}
              value={filterFrom}
              onChangeText={setFilterFrom}
              accessibilityLabel="Filter from date"
            />

            <Text style={[styles.formLabel, { color: colors.subtext }]}>Start date to (YYYY-MM-DD)</Text>
            <TextInput
              style={[styles.dateInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
              placeholder="e.g. 2025-06-14"
              placeholderTextColor={colors.subtext}
              value={filterTo}
              onChangeText={setFilterTo}
              accessibilityLabel="Filter to date"
            />

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={[styles.modalClear, { borderColor: colors.border }]}
                onPress={() => { clearFilters(); setShowFilters(false); }}
                accessibilityLabel="Clear filters"
              >
                <Text style={styles.modalClearText}>Clear All</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalApply, { backgroundColor: colors.primary }]}
                onPress={() => setShowFilters(false)}
                accessibilityLabel="Apply filters"
              >
                <Text style={styles.modalApplyText}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container:           { flex: 1, padding: 16 },
  header:              { flexDirection: 'row', justifyContent: 'space-between',
                         alignItems: 'center', marginBottom: 12 },
  headerTitle:         { fontSize: 20, fontWeight: '700' },
  headerBtns:          { flexDirection: 'row', gap: 8 },
  editBtn:             { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  editBtnText:         { fontWeight: '600', fontSize: 14 },
  searchRow:           { flexDirection: 'row', gap: 8, marginBottom: 8 },
  searchInput:         { flex: 1, borderWidth: 1, borderRadius: 10,
                         paddingHorizontal: 12, paddingVertical: 8, fontSize: 14 },
  filterBtn:           { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12,
                         paddingVertical: 8, justifyContent: 'center' },
  filterBtnText:       { fontSize: 13, fontWeight: '600' },
  chipRow:             { marginBottom: 8 },
  chip:                { backgroundColor: '#2E86C1', borderRadius: 16,
                         paddingHorizontal: 10, paddingVertical: 4, marginRight: 6 },
  chipText:            { color: '#fff', fontSize: 12, fontWeight: '600' },
  chipClear:           { borderWidth: 1, borderRadius: 16,
                         paddingHorizontal: 10, paddingVertical: 4, marginRight: 6 },
  chipClearText:       { color: '#C0392B', fontSize: 12, fontWeight: '600' },
  resultsCount:        { fontSize: 12, marginBottom: 8 },
  emptyContainer:      { alignItems: 'center', marginTop: 60 },
  emptyIcon:           { fontSize: 40, marginBottom: 8 },
  empty:               { textAlign: 'center', fontSize: 15 },
  card:                { borderRadius: 10, padding: 14, marginBottom: 10 },
  cardTop:             { flexDirection: 'row', justifyContent: 'space-between',
                         alignItems: 'flex-start', marginBottom: 6 },
  actTitle:            { fontSize: 16, fontWeight: '600', flex: 1, marginRight: 8 },
  catBadge:            { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3 },
  catBadgeText:        { color: '#fff', fontSize: 11, fontWeight: '600' },
  meta:                { fontSize: 13, marginBottom: 2 },
  duration:            { fontSize: 12, fontWeight: '600', marginBottom: 2 },
  notes:               { fontSize: 12, fontStyle: 'italic' },
  fab:                 { position: 'absolute', right: 20, bottom: 20,
                         width: 56, height: 56, borderRadius: 28,
                         justifyContent: 'center', alignItems: 'center', elevation: 4 },
  fabText:             { color: '#fff', fontSize: 28, lineHeight: 30 },
  modalOverlay:        { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard:           { borderTopLeftRadius: 20, borderTopRightRadius: 20,
                         padding: 24, paddingBottom: 40 },
  modalTitle:          { fontSize: 20, fontWeight: '700', marginBottom: 16 },
  formLabel:           { fontSize: 13, fontWeight: '600', marginBottom: 6, marginTop: 14 },
  dateInput:           { borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 14 },
  catChip:             { borderWidth: 1, borderRadius: 20, paddingHorizontal: 12,
                         paddingVertical: 6, marginRight: 8 },
  catChipText:         { fontSize: 13 },
  modalBtns:           { flexDirection: 'row', gap: 12, marginTop: 24 },
  modalClear:          { flex: 1, borderWidth: 1, borderRadius: 10,
                         padding: 14, alignItems: 'center' },
  modalClearText:      { color: '#C0392B', fontWeight: '600' },
  modalApply:          { flex: 1, borderRadius: 10, padding: 14, alignItems: 'center' },
  modalApplyText:      { color: '#fff', fontWeight: '700' },
});