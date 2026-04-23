import { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import FormField from '../../components/FormField';


export default function LoginScreen() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const { login }               = useAuth();
  const { colors }              = useTheme();
  const router                  = useRouter();

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    setError('');
    // This logs the user in if they put in the right email and password
    const success = await login(email.trim(), password);
    setLoading(false);
    // This will show a message to the user that they put in the wrong email or password
    if (!success) {
      setError('Incorrect email or password. Please try again.');
    }
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}
      keyboardShouldPersistTaps="handled"
    >
      {/* This makes the login page look a bit more appealing by adding a plane emoji as the icon and having the Holiplan name underneath */}
      <View style={styles.header}>
        <Text style={styles.logo}>✈️</Text>
        <Text style={[styles.title, { color: colors.primary }]}>Holiplan</Text>
        <Text style={[styles.subtitle, { color: colors.subtext }]}>Sign in to your account</Text>
      </View>

      <View style={[styles.form, { backgroundColor: colors.card }]}>
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <FormField
          label="Email"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          testID="email-input"
        />
        <FormField
          label="Password"
          placeholder="Your password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          testID="password-input"
        />
      {/* This is for the sign in button */}
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: colors.primary }, loading && styles.btnDisabled]}
          onPress={handleLogin}
          disabled={loading}
          accessibilityLabel="Sign in"
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.btnText}>Sign In</Text>
          }
        </TouchableOpacity>
        {/* This is for the register button */}
        <TouchableOpacity
          style={styles.linkBtn}
          onPress={() => router.push('/(auth)/register')}
          accessibilityLabel="Go to register screen"
        >
          <Text style={[styles.linkText, { color: colors.subtext }]}>
            Don't have an account?{' '}
            <Text style={[styles.linkBold, { color: colors.accent }]}>Register</Text>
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
                 shadowColor: '#040404', shadowOpacity: 0.08, shadowRadius: 12, elevation: 3 },
  error:       { backgroundColor: '#fdfafa', color: '#fd0606', borderRadius: 8,
                 padding: 10, marginBottom: 16, fontSize: 14 },
  btn:         { borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 8 },
  btnDisabled: { opacity: 0.6 },
  btnText:     { color: '#fff', fontSize: 16, fontWeight: '700' },
  linkBtn:     { alignItems: 'center', marginTop: 20 },
  linkText:    { fontSize: 14 },
  linkBold:    { fontWeight: '700' },
});