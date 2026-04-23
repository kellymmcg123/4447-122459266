import { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '../db/client';
import { users } from '../db/schema';
import { eq } from 'drizzle-orm';

type AuthContextType = {
  userId:      number | null;
  displayName: string | null;
  login:       (email: string, password: string) => Promise<boolean>;
  register:    (email: string, password: string, name: string) => Promise<boolean>;
  logout:      () => void;
  deleteAccount: () => Promise<void>;
};


export const AuthContext = createContext<AuthContextType | null>(null);

function hashPassword(pw: string) {
  let hash = 0;
  for (let i = 0; i < pw.length; i++) {
    hash = ((hash << 5) - hash) + pw.charCodeAt(i);
    hash |= 0;
  }
  return String(Math.abs(hash));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [userId,      setUserId]      = useState<number | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem('userId').then(async v => {
      if (!v) return;
      const rows = await db.select().from(users).where(eq(users.id, Number(v)));
      if (rows.length > 0) {
        setUserId(Number(v));
        setDisplayName(rows[0].displayName);
      } else {
        await AsyncStorage.removeItem('userId');
      }
    });
  }, []);

  const login = async (email: string, password: string) => {
    const hash = hashPassword(password);
    const rows = await db.select().from(users).where(eq(users.email, email));
    if (rows.length && rows[0].passwordHash === hash) {
      setUserId(rows[0].id);
      setDisplayName(rows[0].displayName);
      await AsyncStorage.setItem('userId', String(rows[0].id));
      return true;
    }
    return false;
  };

  const register = async (email: string, password: string, name: string) => {
    const hash = hashPassword(password);
    try {
      await db.insert(users).values({
        email, passwordHash: hash, displayName: name,
        createdAt: new Date().toISOString(),
      });
      return await login(email, password);
    } catch { return false; }
  };

  const logout = async () => {
    setUserId(null);
    setDisplayName(null);
    await AsyncStorage.removeItem('userId');
  };

  const deleteAccount = async () => {
    if (!userId) return;
    await db.delete(users).where(eq(users.id, userId));
    logout();
  };

  return (
    <AuthContext.Provider value={{ userId, displayName, login, register, logout, deleteAccount }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext)!;