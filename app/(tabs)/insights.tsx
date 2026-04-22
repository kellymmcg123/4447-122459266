import { useState, useEffect, useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { BarChart, PieChart } from 'react-native-gifted-charts';
import { db } from '../../db/client';
import { activities, categories } from '../../db/schema';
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
  const [allActs, setAllActs] = useState<any[]>([]);
  const [catList, setCatList] = useState<any[]>([]);
  const [period,  setPeriod]  = useState<Period>('weekly');

  useEffect(() => {
    (async () => {
      const [cats, acts] = await Promise.all([
        db.select().from(categories),
        db.select().from(activities),
      ]);
      setCatList(cats);
      setAllActs(acts);
    })();
  }, []);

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
      label:      c.icon + ' ' + c.name,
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

  const periodLabel: Record<Period, string> = {
    daily: 'Today', weekly: 'This Week', monthly: 'This Month', all: 'All Time',
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Insights 📊</Text>

      {/* Period switcher */}
      <View style={styles.switcher}>
        {(['daily', 'weekly', 'monthly', 'all'] as Period[]).map(p => (
          <TouchableOpacity
            key={p}
            style={[styles.switchBtn, period === p && styles.switchBtnActive]}
            onPress={() => setPeriod(p)}
            accessibilityLabel={`View ${p} insights`}
          >
            <Text style={[styles.switchText, period === p && styles.switchTextActive]}>
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{totalActivities}</Text>
          <Text style={styles.summaryLabel}>Activities</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{completedCount}</Text>
          <Text style={styles.summaryLabel}>Completed</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{formatMins(totalMins)}</Text>
          <Text style={styles.summaryLabel}>Duration</Text>
        </View>
      </View>

      <Text style={styles.chartTitle}>
        Duration by Category — {periodLabel[period]}
      </Text>
      {barData.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyIcon}>📭</Text>
          <Text style={styles.empty}>
            No completed activities {period === 'all' ? 'yet' : periodLabel[period].toLowerCase()}.
          </Text>
        </View>
      ) : (
        <View style={styles.chartWrapper}>
          <BarChart
            data={barData}
            width={width - 80}
            barWidth={32}
            barBorderRadius={4}
            noOfSections={4}
            yAxisTextStyle={{ color: '#888', fontSize: 11 }}
            xAxisLabelTextStyle={{ color: '#555', fontSize: 10 }}
            isAnimated
          />
        </View>
      )}

      <Text style={styles.chartTitle}>
        Activity Distribution — {periodLabel[period]}
      </Text>
      {pieData.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyIcon}>📭</Text>
          <Text style={styles.empty}>
            No activities {period === 'all' ? 'yet' : periodLabel[period].toLowerCase()}.
          </Text>
        </View>
      ) : (
        <View style={styles.pieWrapper}>
          <PieChart data={pieData} isAnimated />
          <View style={styles.legend}>
            {pieData.map((d, i) => (
              <View key={i} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: d.color }]} />
                <Text style={styles.legendText}>{d.text} ({d.value})</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {filteredActs.length > 0 && (
        <>
          <Text style={styles.chartTitle}>Category Breakdown</Text>
          {catList.map(c => {
            const catActs = filteredActs.filter(a => a.categoryId === c.id);
            if (catActs.length === 0) return null;
            const mins = catActs
              .filter(a => a.completed === 1)
              .reduce((sum, a) => sum + getDurationMins(a.startTime, a.endTime), 0);
            return (
              <View key={c.id} style={styles.breakdownRow}>
                <View style={[styles.breakdownDot, { backgroundColor: c.color }]}>
                  <Text style={styles.breakdownIcon}>{c.icon}</Text>
                </View>
                <View style={styles.breakdownInfo}>
                  <Text style={styles.breakdownName}>{c.name}</Text>
                  <Text style={styles.breakdownMeta}>
                    {catActs.length} activit{catActs.length === 1 ? 'y' : 'ies'} · {formatMins(mins)}
                  </Text>
                </View>
                <Text style={styles.breakdownPct}>
                  {totalActivities > 0
                    ? Math.round((catActs.length / totalActivities) * 100)
                    : 0}%
                </Text>
              </View>
            );
          })}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:       { flex: 1, padding: 16, backgroundColor: '#fff' },
  title:           { fontSize: 24, fontWeight: '700', marginBottom: 12, color: '#1E3A5F' },
  switcher:        { flexDirection: 'row', backgroundColor: '#F0F4F8',
                     borderRadius: 10, padding: 3, marginBottom: 16 },
  switchBtn:       { flex: 1, paddingVertical: 7, alignItems: 'center', borderRadius: 8 },
  switchBtnActive: { backgroundColor: '#1E3A5F' },
  switchText:      { fontSize: 12, fontWeight: '600', color: '#666' },
  switchTextActive:{ color: '#fff' },
  summaryRow:      { flexDirection: 'row', gap: 10, marginBottom: 16 },
  summaryCard:     { flex: 1, backgroundColor: '#F0F4F8', borderRadius: 12,
                     padding: 12, alignItems: 'center' },
  summaryValue:    { fontSize: 20, fontWeight: '800', color: '#1E3A5F' },
  summaryLabel:    { fontSize: 11, color: '#888', marginTop: 2 },
  chartTitle:      { fontSize: 15, fontWeight: '700', marginTop: 20, marginBottom: 10, color: '#333' },
  chartWrapper:    { alignItems: 'center', marginBottom: 8 },
  pieWrapper:      { alignItems: 'center', marginBottom: 16 },
  emptyBox:        { alignItems: 'center', paddingVertical: 24,
                     backgroundColor: '#F8F9FA', borderRadius: 12, marginBottom: 8 },
  emptyIcon:       { fontSize: 32, marginBottom: 6 },
  empty:           { color: '#888', fontStyle: 'italic', fontSize: 14 },
  legend:          { marginTop: 12, width: '100%' },
  legendItem:      { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  legendDot:       { width: 12, height: 12, borderRadius: 6, marginRight: 8 },
  legendText:      { fontSize: 13, color: '#333' },
  breakdownRow:    { flexDirection: 'row', alignItems: 'center',
                     paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  breakdownDot:    { width: 36, height: 36, borderRadius: 18,
                     justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  breakdownIcon:   { fontSize: 18 },
  breakdownInfo:   { flex: 1 },
  breakdownName:   { fontSize: 14, fontWeight: '600', color: '#333' },
  breakdownMeta:   { fontSize: 12, color: '#888', marginTop: 1 },
  breakdownPct:    { fontSize: 15, fontWeight: '700', color: '#1E3A5F' },
});