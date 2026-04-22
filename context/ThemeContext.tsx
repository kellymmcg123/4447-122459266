import { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Theme = 'light' | 'dark';

const lightColors = {
  background: '#FFFFFF', card: '#F5F5F5', text: '#1A1A2E',
  subtext: '#666666', primary: '#1E3A5F', accent: '#2E86C1',
  border: '#DDDDDD',
};

const darkColors = {
  background: '#1A1A2E', card: '#2C2C44', text: '#EAEAEA',
  subtext: '#AAAAAA', primary: '#2E86C1', accent: '#5DADE2',
  border: '#444444',
};

type ThemeContextType = {
  theme: Theme;
  colors: typeof lightColors;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextType | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light');

  useEffect(() => {
    AsyncStorage.getItem('theme').then(v => {
      if (v === 'light' || v === 'dark') setTheme(v);
    });
  }, []);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    AsyncStorage.setItem('theme', next);
  };

  return (
    <ThemeContext.Provider
      value={{ theme, colors: theme==='light' ? lightColors : darkColors, toggleTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext)!;
