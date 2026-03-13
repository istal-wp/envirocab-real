import { createContext, useContext, useState } from 'react';
import bcrypt from 'bcryptjs';
import { sbGet, sbPost, SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('envirocab_user') || 'null'); } catch { return null; }
  });
  const [loading, setLoading] = useState(false);

  const login = async (username, password) => {
    setLoading(true);
    try {
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(username);

      // ── 1. Try admin via Supabase Auth (email only) ──────────────────────
      if (isEmail) {
        const authRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
          method: 'POST',
          headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: username.toLowerCase(), password }),
        });
        if (authRes.ok) {
          const authData = await authRes.json();
          const userId = authData?.user?.id;
          const token = authData?.access_token;
          if (userId && token) {
            const adminRes = await fetch(
              `${SUPABASE_URL}/rest/v1/admin_accounts?id=eq.${userId}&select=id,email,display_name,role`,
              { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` } }
            );
            if (adminRes.ok) {
              const admins = await adminRes.json();
              if (admins?.length && admins[0]?.role === 'admin') {
                const u = { role: 'admin', user_id: admins[0].id, full_name: admins[0].display_name, email: admins[0].email, token };
                setUser(u); localStorage.setItem('envirocab_user', JSON.stringify(u));
                return { success: true, role: 'admin' };
              }
            }
          }
        }
      }

      // ── 2. Passenger login — fetch row then verify via RPC ───────────────
      const params = isEmail
        ? { email: `eq.${username.toLowerCase()}`, customer_type: 'eq.Passenger', status: 'eq.Active', select: 'customer_id,name,email,phone,password,status' }
        : { phone: `eq.${username}`, customer_type: 'eq.Passenger', status: 'eq.Active', select: 'customer_id,name,email,phone,password,status' };

      const rows = await sbGet('core2_customers', params);
      if (!rows?.length) {
        return { success: false, error: 'No account found with that email or phone number.' };
      }

      const p = rows[0];
      const storedHash = p.password || '';

      // Determine verification method
      let valid = false;

      if (storedHash.startsWith('$2y$') || storedHash.startsWith('$2a$') || storedHash.startsWith('$2b$')) {
        // PHP bcrypt hash — verify client-side using bcryptjs
        // bcryptjs handles $2y$ (PHP) by treating it as $2a$
        const normalizedHash = storedHash.replace(/^\$2y\$/, '$2a$');
        try {
          valid = await bcrypt.compare(password, normalizedHash);
        } catch {
          valid = false;
        }
      } else {
        // Plaintext password stored (new registrations from React)
        valid = storedHash === password;
      }

      if (valid) {
        const u = { role: 'passenger', customer_id: p.customer_id, user_id: p.customer_id, full_name: p.name, email: p.email, phone: p.phone };
        setUser(u); localStorage.setItem('envirocab_user', JSON.stringify(u));
        return { success: true, role: 'passenger' };
      }

      return { success: false, error: 'Incorrect password. Please try again.' };
    } catch (e) {
      return { success: false, error: e.message };
    } finally {
      setLoading(false);
    }
  };

  const register = async ({ full_name, email, phone, password }) => {
    setLoading(true);
    try {
      // Check duplicates first
      const [existingEmail, existingPhone] = await Promise.all([
        sbGet('core2_customers', { email: `eq.${email.toLowerCase()}`, select: 'customer_id' }),
        sbGet('core2_customers', { phone: `eq.${phone}`, select: 'customer_id' }),
      ]);
      if (existingEmail?.length) return { success: false, error: 'This email is already registered.' };
      if (existingPhone?.length) return { success: false, error: 'This phone number is already registered.' };

      const customer_code = `PASS-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${String(Math.floor(Math.random()*99999)).padStart(5,'0')}`;
      const result = await sbPost('core2_customers', {
        customer_code, name: full_name, email: email.toLowerCase(), phone,
        password, // stored as plaintext for React-registered users (RPC not needed)
        customer_type: 'Passenger', status: 'Active',
      });
      if (result?.customer_id) {
        const u = { role: 'passenger', customer_id: result.customer_id, user_id: result.customer_id, full_name, email, phone };
        setUser(u); localStorage.setItem('envirocab_user', JSON.stringify(u));
        return { success: true };
      }
      return { success: false, error: 'Registration failed. Please try again.' };
    } catch (e) {
      return { success: false, error: e.message };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('envirocab_user');
  };

  return <AuthContext.Provider value={{ user, loading, login, logout, register }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
