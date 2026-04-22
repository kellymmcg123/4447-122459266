import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert, TextInput } from 'react-native';
import { db } from '../db/client';
import { categories } from '../db/schema';
import { eq } from 'drizzle-orm';
import { useTheme } from '../context/ThemeContext';

const PRESET_COLORS = [
  '#E74C3C', '#E67E22', '#F1C40F', '#27AE60',
  '#1ABC9C', '#2980B9', '#8E44AD', '#2C3E50',
  '#E91E63', '#FF5722',
];

const PRESET_ICONS = [
  '🏛️', '🥾', '🍽️', '🚗', '🏖️',
  '🎭', '🛍️', '🏊', '⛷️', '📸',
  '🎵', '🌿', '🏰', '🚢', '✈️',
];

export default function CategoriesScreen() {
  const { colors } = useTheme();

  const [catList,   setCatList]   = useState<any[]>([]);
  const [name,      setName]      = useState('');
  const [color,     setColor]     = useState(PRESET_COLORS[0]);
  const [icon,      setIcon]      = useState(PRESET_ICONS[0]);
  const [error,     setError]     = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);

  const reload = async () => {
    const rows = await db.select().from(categories);
    setCatList(rows);
  };

  useEffect(() => { reload(); }, []);

  const resetForm = () => {
    setName(''); setColor(PRESET_COLORS[0]);
    setIcon(PRESET_ICONS[0]); setError(''); setEditingId(null);
  };

  const startEdit = (cat: any) => {
    setEditingId(cat.id); setName(cat.name);
    setColor(cat.color); setIcon(cat.icon);
  };

  const save = async () => {
    if (!name.trim()) { setError('Category name is required.'); return; }
    if (editingId) {
      await db.update(categories).set({ name: name.trim(), color, icon })
        .where(eq(categories.id, editingId));
    } else {
      await db.insert(categories).values({ name: name.trim(), color, icon });
    }
    await reload();
    resetForm();
  };

  const handleDelete = (cat: any) => {
    Alert.alert(
      'Delete Category',
      `Delete "${cat.name}"? Activities using this category will lose their category reference.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: async () => {
          await db.delete(categories).where(eq(categories.id, cat.id));
          await reload();
        }},
      ]
    );
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Categories 🏷️</Text>

      <View style={[styles.form, { backgroundColor: colors.card }]}>
        <Text style={[styles.formTitle, { color: colors.primary }]}>
          {editingId ? 'Edit Category' : 'New Category'}
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Text style={[styles.label, { color: colors.subtext }]}>Name</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.background,
            borderColor: colors.border, color: colors.text }]}
          placeholder="e.g. Sightseeing"
          placeholderTextColor={colors.subtext}
          value={name}
          onChangeText={setName}
          accessibilityLabel="Category name"
        />

        <Text style={[styles.label, { color: colors.subtext }]}>Icon</Text>
        <View style={styles.grid}>
          {PRESET_ICONS.map(i => (
            <TouchableOpacity
              key={i}
              style={[styles.iconChip, { backgroundColor: colors.background, borderColor: colors.border },
                icon === i && { borderColor: colors.accent, borderWidth: 2, backgroundColor: colors.card }]}
              onPress={() => setIcon(i)}
              accessibilityLabel={`Select icon ${i}`}
            >
              <Text style={styles.iconText}>{i}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.label, { color: colors.subtext }]}>Colour</Text>
        <View style={styles.grid}>
          {PRESET_COLORS.map(c => (
            <TouchableOpacity
              key={c}
              style={[styles.colorChip, { backgroundColor: c },
                color === c && { borderWidth: 3, borderColor: colors.text }]}
              onPress={() => setColor(c)}
              accessibilityLabel={`Select colour ${c}`}
            />
          ))}
        </View>

        <View style={styles.preview}>
          <View style={[styles.previewBadge, { backgroundColor: color }]}>
            <Text style={styles.previewIcon}>{icon}</Text>
            <Text style={styles.previewName}>{name || 'Preview'}</Text>
          </View>
        </View>

        <View style={styles.formBtns}>
          <TouchableOpacity style={[styles.btn, { backgroundColor: colors.primary }]}
            onPress={save} accessibilityLabel="Save category">
            <Text style={styles.btnText}>{editingId ? 'Save Changes' : 'Add Category'}</Text>
          </TouchableOpacity>
          {editingId ? (
            <TouchableOpacity style={[styles.cancelBtn, { backgroundColor: colors.card }]}
              onPress={resetForm} accessibilityLabel="Cancel editing">
              <Text style={[styles.cancelText, { color: colors.text }]}>Cancel</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Your Categories</Text>
      {catList.length === 0 ? (
        <Text style={[styles.empty, { color: colors.subtext }]}>No categories yet. Add one above!</Text>
      ) : (
        catList.map(cat => (
          <View key={cat.id} style={[styles.catRow, { borderBottomColor: colors.border }]}>
            <View style={[styles.catDot, { backgroundColor: cat.color }]}>
              <Text style={styles.catDotIcon}>{cat.icon}</Text>
            </View>
            <Text style={[styles.catName, { color: colors.text }]}>{cat.name}</Text>
            <View style={styles.catActions}>
              <TouchableOpacity onPress={() => startEdit(cat)}
                accessibilityLabel={`Edit ${cat.name}`} style={styles.actionBtn}>
                <Text style={[styles.actionEdit, { color: colors.accent }]}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleDelete(cat)}
                accessibilityLabel={`Delete ${cat.name}`} style={styles.actionBtn}>
                <Text style={styles.actionDelete}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:   { flex: 1, padding: 16 },
  title:       { fontSize: 24, fontWeight: '700', marginBottom: 16 },
  form:        { borderRadius: 12, padding: 16, marginBottom: 24 },
  formTitle:   { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  error:       { color: 'red', marginBottom: 8 },
  label:       { fontSize: 13, fontWeight: '600', marginBottom: 6, marginTop: 12 },
  input:       { borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 15 },
  grid:        { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  iconChip:    { width: 44, height: 44, borderRadius: 22, borderWidth: 1,
                 justifyContent: 'center', alignItems: 'center' },
  iconText:    { fontSize: 20 },
  colorChip:   { width: 36, height: 36, borderRadius: 18 },
  preview:     { alignItems: 'center', marginTop: 16 },
  previewBadge:{ flexDirection: 'row', alignItems: 'center', gap: 6,
                 borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  previewIcon: { fontSize: 18 },
  previewName: { color: '#fff', fontWeight: '600', fontSize: 14 },
  formBtns:    { flexDirection: 'row', gap: 10, marginTop: 16 },
  btn:         { flex: 1, borderRadius: 10, padding: 13, alignItems: 'center' },
  btnText:     { color: '#fff', fontSize: 15, fontWeight: '600' },
  cancelBtn:   { flex: 1, borderRadius: 10, padding: 13, alignItems: 'center' },
  cancelText:  { fontSize: 15, fontWeight: '600' },
  sectionTitle:{ fontSize: 16, fontWeight: '700', marginBottom: 12 },
  empty:       { fontStyle: 'italic' },
  catRow:      { flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
                 borderBottomWidth: 1 },
  catDot:      { width: 36, height: 36, borderRadius: 18, justifyContent: 'center',
                 alignItems: 'center', marginRight: 12 },
  catDotIcon:  { fontSize: 18 },
  catName:     { flex: 1, fontSize: 15 },
  catActions:  { flexDirection: 'row', gap: 12 },
  actionBtn:   { paddingHorizontal: 8 },
  actionEdit:  { fontWeight: '600' },
  actionDelete:{ color: '#C0392B', fontWeight: '600' },
});