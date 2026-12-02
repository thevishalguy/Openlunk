import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from '@openlunk/shared';
import { api, currentUser } from './api';
interface Session { user: User | null; loading: boolean; setUser: (u: User | null) => void; logout: () => Promise<void>; }
const context = createContext<Session | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) { const [user, setUser] = useState<User | null>(null); const [loading, setLoading] = useState(true); useEffect(() => { currentUser().then(setUser).catch(() => setUser(null)).finally(() => setLoading(false)); }, []); async function logout() { await api('/auth/logout', { method: 'POST' }); setUser(null); } return <context.Provider value={{ user, loading, setUser, logout }}>{children}</context.Provider>; }
export function useAuth(): Session { const value = useContext(context); if (!value) throw Error('Missing AuthProvider'); return value; }
