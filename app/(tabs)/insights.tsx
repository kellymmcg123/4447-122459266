import { useState, useMemo, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { BarChart, PieChart } from 'react-native-gifted-charts';
import { useFocusEffect } from 'expo-router';
import { db } from '../../db/client';
import { activities, categories } from '../../db/schema';
import { useTheme } from '../../context/ThemeContext';
import { startOfDay, startOfWeek, startOfMonth, isAfter, parseISO, differenceInMinutes } from 'date-fns';

const { width } = Dimensions.get('window');
type Period = 'daily' | 'weekly' | 'monthly' | 'all';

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

export default function InsightsScreen() {
  const { colors }            = useTheme();
  const [allActs, setAllActs] = useState<any[]>([]);
  const [catList, setCatList] = useState<any[]>([]);
  const [period,  setPeriod]  = useState<Period>('all');

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const [cats, acts] = await Promise.all([
          db.select().from(categories),
          db.select().from(activities),
        ]);
        setCatList(cats);
        setAllActs(acts);
      })();
    }, [])
  );

  const filteredActs = useMemo(() => {
    const now = new Date();
    let cutoff: Date | null = null;
    if (period === 'daily')   cutoff = startOfDay(now);
    if (period === 'weekly')  cutoff = startOfWeek(now, { weekStartsOn: 1 });
    if (period === 'monthly') cutoff = startOfMonth(now);
    if (!cutoff) return allActs;
    return allActs.filter(a => {
      try { return isAfter(parseISO(a.startTime), cutoff!); }
      catch { return false; }
    });
  }, [allActs, period]);

  const barData = useMemo(() =>
    catList.map(c => ({
      label:      c.name,
      value:      filteredActs
                    .filter(a => a.categoryId === c.id && a.completed === 1)
                    .reduce((sum, a) => sum + getDurationMins(a.startTime, a.endTime), 0),
      frontColor: c.color,
    })).filter(d => d.value > 0),
  [catList, filteredActs]);

  const pieData = useMemo(() =>
    catList.map(c => ({
      text:  c.name,
      value: filteredActs.filter(a => a.categoryId === c.id).length,
      color: c.color,
    })).filter(d => d.value > 0),
  [catList, filteredActs]);

  const totalMins       = filteredActs.filter(a => a.completed === 1)
    .reduce((sum, a) => sum + getDurationMins(a.startTime, a.endTime), 0);
  const totalActivities = filteredActs.length;
  const completedCount  = filteredActs.filter(a => a.completed === 1).length;

  // This is displayed at the top of the page and allows the user to switch between Today, Week, Month and All
  const periods: { key: Period; label: string }[] = [
    { key: 'daily',   label: 'Today' },
    { key: 'weekly',  label: 'Week' },
    { key: 'monthly', label: 'Month' },
    { key: 'all',     label: 'All' },
  ];

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.tabs, { borderBottomColor: colors.border }]}>
        {periods.map(p => (
          <TouchableOpacity
            key={p.key}
            style={[styles.tab,
              period === p.key && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
            onPress={() => setPeriod(p.key)}
            accessibilityLabel={`View ${p.label} insights`}
          >
            <Text style={[styles.tabText,
              { color: period === p.key ? colors.primary : colors.subtext }]}>
              {p.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* This shows the summary of activities, completed activities and total time spent on the activities */}
      <View style={styles.summaryRow}>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: colors.text }]}>{totalActivities}</Text>
          <Text style={[styles.summaryLabel, { color: colors.subtext }]}>Activities</Text>
        </View>
        <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: colors.text }]}>{completedCount}</Text>
          <Text style={[styles.summaryLabel, { color: colors.subtext }]}>Completed</Text>
        </View>
        <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: colors.text }]}>{formatMins(totalMins)}</Text>
          <Text style={[styles.summaryLabel, { color: colors.subtext }]}>Total time</Text>
        </View>
      </View>

      {/* This is to show a barchart of the completed activities in reference to the time they took in minutes */}
      <Text style={[styles.sectionLabel, { color: colors.subtext }]}>Time by category in Minutes (Completed Only)</Text>
      {barData.length === 0 ? (
        <Text style={[styles.empty, { color: colors.subtext }]}>No completed activities yet.</Text>
      ) : (
        <BarChart
          data={barData}
          width={width - 48}
          barWidth={40}
          barBorderRadius={3}
          noOfSections={4}
          yAxisTextStyle={{ color: colors.subtext, fontSize: 14 }}
          xAxisLabelTextStyle={{ color: colors.subtext, fontSize: 14 }}
          yAxisColor={colors.border}
          xAxisColor={colors.border}
          isAnimated
        />
      )}

      {/* This is to show a pie chart of the split between activities */}
      <Text style={[styles.sectionLabel, { color: colors.subtext, marginTop: 24 }]}>Activity split</Text>
      {pieData.length === 0 ? (
        <Text style={[styles.empty, { color: colors.subtext }]}>No activities yet.</Text>
      ) : (
        <View style={styles.pieRow}>
          <PieChart data={pieData} radius={70} isAnimated />
          <View style={styles.legend}>
            {pieData.map((d, i) => (
              <View key={i} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: d.color }]} />
                <Text style={[styles.legendText, { color: colors.text }]}>
                  {d.text}
                  <Text style={{ color: colors.subtext }}> ({d.value})</Text>
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:      { flex: 1, padding: 16 },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, marginBottom: 20, marginTop: 25 },
  tab:  { flex: 1, paddingVertical: 12, alignItems: 'center',
          borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabText: { fontSize: 15, fontWeight: '700' },
  summaryRow:     { flexDirection: 'row', alignItems: 'center', marginBottom: 28 },
  summaryItem:    { flex: 1, alignItems: 'center' },
  summaryDivider: { width: 1, height: 32 },
  summaryValue:   { fontSize: 22, fontWeight: '700' },
  summaryLabel:   { fontSize: 12, marginTop: 2 },
  sectionLabel:   { fontSize: 12, fontWeight: '600', letterSpacing: 0.8,
                    textTransform: 'uppercase', marginBottom: 12 },
  empty:          { fontSize: 14, marginBottom: 16 },
  pieRow:         { flexDirection: 'row', alignItems: 'center', gap: 20, marginBottom: 24 },
  legend:         { flex: 1 },
  legendItem:     { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  legendDot:      { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  legendText:     { fontSize: 13 },
});