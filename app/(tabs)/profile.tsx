import { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { db } from '../../db/client';
import { activities, trips, categories } from '../../db/schema';
import { eq } from 'drizzle-orm';
import { differenceInMinutes, parseISO } from 'date-fns';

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

export default function ProfileScreen() {
  const router = useRouter();
  const { logout, deleteAccount, userId, displayName } = useAuth();
  const { colors, theme, toggleTheme }                 = useTheme();
  const [exporting, setExporting]                      = useState(false);

  // This makes sure that the user doesn't log out by mistake and is actually sure they want to log out.
  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: logout },
    ]);
  };

  // This makes sure that the user doesn't delete their account by mistake and actually want to delete it or go back
  const handleDelete = () => {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your account and all your data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: deleteAccount },
      ]
    );
  };

  // This allows the user to export all their activities via a spreadsheet 
  const handleExportCSV = async () => {
    try {
      setExporting(true);

      const allTrips      = await db.select().from(trips).where(eq(trips.userId, userId!));
      const allActivities = await db.select().from(activities);
      const allCategories = await db.select().from(categories);

      const tripMap = Object.fromEntries(allTrips.map(t => [t.id, t.name]));
      const catMap  = Object.fromEntries(allCategories.map(c => [c.id, c.name]));

      const escape = (val: any) => {
        const str = String(val ?? '');
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      const header = [
        'Activity ID', 'Trip', 'Title', 'Category',
        'Start Time', 'End Time', 'Duration', 'Count', 'Completed', 'Notes',
      ].join(',');

      const rows = allActivities
        .filter(a => tripMap[a.tripId])
        .map(a => {
          const mins = getDurationMins(a.startTime, a.endTime);
          return [
            escape(a.id),
            escape(tripMap[a.tripId] ?? 'Unknown Trip'),
            escape(a.title),
            escape(catMap[a.categoryId] ?? 'Unknown Category'),
            escape(a.startTime),
            escape(a.endTime),
            escape(formatMins(mins)),
            escape(a.count),
            escape(a.completed === 1 ? 'Yes' : 'No'),
            escape(a.notes ?? ''),
          ].join(',');
        });

      const csv      = [header, ...rows].join('\n');
      const filename = `holiplan_activities_${new Date().toISOString().slice(0, 10)}.csv`;
      const fileUri  = (FileSystem as any).documentDirectory + filename;

      await (FileSystem as any).writeAsStringAsync(fileUri, csv, {
        encoding: 'utf8',
      });

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(fileUri, {
          mimeType:    'text/csv',
          dialogTitle: 'Export Activities CSV',
          UTI:         'public.comma-separated-values-text',
        });
      } else {
        Alert.alert('Exported', `File saved to:\n${fileUri}`);
      }
    } catch (err) {
      Alert.alert('Export Failed', 'Something went wrong while exporting. Please try again.');
      console.error('CSV export error:', err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Profile 👤</Text>

      {/* This displays the name of the user to make it more personal */}
      <View style={[styles.section, { backgroundColor: colors.card }]}>
        <Text style={[styles.sectionTitle, { color: colors.subtext }]}>ACCOUNT</Text>
        <View style={styles.row}>
          <Text style={[styles.rowLabel, { color: colors.text }]}>Name</Text>
          <Text style={[styles.rowValue, { color: colors.subtext }]}>
            {displayName ?? 'Unknown'}
          </Text>
        </View>
      </View>

      {/* This section allows the user to create new categories */}
      <View style={[styles.section, { backgroundColor: colors.card }]}>
        <Text style={[styles.sectionTitle, { color: colors.subtext }]}>MANAGE</Text>
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: colors.primary }]}
          onPress={() => router.push('/categories')}
          accessibilityLabel="Manage categories"
        >
          <Text style={styles.btnText}>Manage Categories</Text>
        </TouchableOpacity>
      </View>

    {/* This section is what the user actually sees that allows them to export their activities as a spreadsheet */}
      <View style={[styles.section, { backgroundColor: colors.card }]}>
        <Text style={[styles.sectionTitle, { color: colors.subtext }]}>DATA</Text>
        <Text style={[styles.exportDesc, { color: colors.subtext }]}>
          Export all your activity records to a CSV file you can open in Excel or Google Sheets.
        </Text>
        <TouchableOpacity
          style={[styles.btn, styles.exportBtn, exporting && styles.btnDisabled]}
          onPress={handleExportCSV}
          disabled={exporting}
          accessibilityLabel="Export activities to CSV"
        >
          {exporting
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.btnText}>Export Activities (CSV)</Text>
          }
        </TouchableOpacity>
      </View>

      {/* This allows the user to change between light and dark mode */}
      <View style={[styles.section, { backgroundColor: colors.card }]}>
        <Text style={[styles.sectionTitle, { color: colors.subtext }]}>APPEARANCE</Text>
        <TouchableOpacity
          style={styles.row}
          onPress={toggleTheme}
          accessibilityLabel="Toggle dark mode"
        >
          <Text style={[styles.rowLabel, { color: colors.text }]}>
            {theme === 'dark' ? '🌙 Dark Mode' : '☀️ Light Mode'}
          </Text>
          <View style={[styles.toggle, { backgroundColor: theme === 'dark' ? colors.primary : '#ddd' }]}>
            <View style={[styles.toggleKnob, theme === 'dark' && styles.toggleKnobOn]} />
          </View>
        </TouchableOpacity>
      </View>

      <View style={[styles.section, { backgroundColor: colors.card }]}>
        <Text style={[styles.sectionTitle, { color: colors.subtext }]}>ACCOUNT ACTIONS</Text>
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: colors.primary }]}
          onPress={handleLogout}
          accessibilityLabel="Log out"
        >
          <Text style={styles.btnText}>Log Out</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, styles.dangerBtn]}
          onPress={handleDelete}
          accessibilityLabel="Delete account"
        >
          <Text style={styles.btnText}>Delete Account</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1, padding: 16 },
  title:        { fontSize: 24, fontWeight: '700', marginTop: 30 },
  section:      { borderRadius: 12, padding: 16, marginBottom: 16,
                  shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 1 },
  sectionTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 1, marginBottom: 12 },
  row:          { flexDirection: 'row', justifyContent: 'space-between',
                  alignItems: 'center', paddingVertical: 8 },
  rowLabel:     { fontSize: 15 },
  rowValue:     { fontSize: 15 },
  toggle:       { width: 44, height: 24, borderRadius: 12, padding: 2, justifyContent: 'center' },
  toggleKnob:   { width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' },
  toggleKnobOn: { alignSelf: 'flex-end' },
  exportDesc:   { fontSize: 13, marginBottom: 10, lineHeight: 18 },
  btn:          { borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 8 },
  exportBtn:    { backgroundColor: '#1ed369' },
  btnDisabled:  { opacity: 0.6 },
  dangerBtn:    { backgroundColor: '#C0392B' },
  btnText:      { color: '#fff', fontSize: 15, fontWeight: '600' },
});