import { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import FormField from '../../components/FormField';

export default function RegisterScreen() {
  const [name, setName]         = useState('');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm]   = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const { register }            = useAuth();
  const { colors }              = useTheme();
  const router                  = useRouter();

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError('All fields are required.');
      return;
    }
    // This will show an error message if the passwords don't match
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    // This will show an error message if the password length is less than 6 characters
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    setError('');
    const success = await register(email.trim(), password, name.trim());
    setLoading(false);
    // This will show an error message if someone tries registering with an email that is already registered.
    if (!success) {
      setError('An account with this email already exists.');
    }
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}
      keyboardShouldPersistTaps="handled"
    >
      {/* Like the login page this will make the register page look more appealing with the plane emoji logo and the Holiplan name underneath */}
      <View style={styles.header}>
        <Text style={styles.logo}>✈️</Text>
        <Text style={[styles.title, { color: colors.primary }]}>Holiplan</Text>
        <Text style={[styles.subtitle, { color: colors.subtext }]}>Create your account</Text>
      </View>

      <View style={[styles.form, { backgroundColor: colors.card }]}>
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <FormField
          label="Display name"
          placeholder="Your name"
          value={name}
          onChangeText={setName}
          testID="name-input"
        />
        <FormField
          label="Email"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          testID="email-input"
        />
        <FormField
          label="Password"
          placeholder="At least 6 characters"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          testID="password-input"
        />
        <FormField
          label="Confirm password"
          placeholder="Repeat your password"
          value={confirm}
          onChangeText={setConfirm}
          secureTextEntry
          testID="confirm-input"
        />

        <TouchableOpacity
          style={[styles.btn, { backgroundColor: colors.primary }, loading && styles.btnDisabled]}
          onPress={handleRegister}
          disabled={loading}
          accessibilityLabel="Create account"
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.btnText}>Create Account</Text>
          }
        </TouchableOpacity>
        
        {/* This will bring the user back to the login page if they already have an account */}
        <TouchableOpacity
          style={styles.linkBtn}
          onPress={() => router.push('/(auth)/login')}
          accessibilityLabel="Go to login screen"
        >
          <Text style={[styles.linkText, { color: colors.subtext }]}>
            Already have an account?{' '}
            <Text style={[styles.linkBold, { color: colors.accent }]}>Sign In</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:   { flexGrow: 1, justifyContent: 'center', padding: 24 },
  header:      { alignItems: 'center', marginBottom: 40 },
  logo:        { fontSize: 56, marginBottom: 8 },
  title:       { fontSize: 28, fontWeight: '800', letterSpacing: 0.5 },
  subtitle:    { fontSize: 15, marginTop: 4 },
  form:        { borderRadius: 16, padding: 24,
                 shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, elevation: 3 },
  error:       { backgroundColor: '#FEE2E2', color: '#B91C1C', borderRadius: 8,
                 padding: 10, marginBottom: 16, fontSize: 14 },
  btn:         { borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 8 },
  btnDisabled: { opacity: 0.6 },
  btnText:     { color: '#fff', fontSize: 16, fontWeight: '700' },
  linkBtn:     { alignItems: 'center', marginTop: 20 },
  linkText:    { fontSize: 14 },
  linkBold:    { fontWeight: '700' },
});