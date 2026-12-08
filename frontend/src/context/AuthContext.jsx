import { createContext, useContext, useState } from 'react';

// Global auth state: { user, token, role } + login() / logout().
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Restore session on refresh from localStorage.
  const [token, setToken] = useState(() => localStorage.getItem('ms_token'));
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ms_user')) || null;
    } catch {
      return null;
    }
  });
  const [role, setRole] = useState(() => localStorage.getItem('ms_role'));

  async function login(email, password) {
    const res = await fetch(
      `${import.meta.env.VITE_API_URL}/api/v1/auth/login`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      }
    );
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Login failed');

    setToken(json.token);
    setUser(json.user);
    setRole(json.user.role);
    localStorage.setItem('ms_token', json.token);
    localStorage.setItem('ms_user', JSON.stringify(json.user));
    localStorage.setItem('ms_role', json.user.role);
    return json.user;
  }

  function logout() {
    setToken(null);
    setUser(null);
    setRole(null);
    localStorage.removeItem('ms_token');
    localStorage.removeItem('ms_user');
    localStorage.removeItem('ms_role');
  }

  return (
    <AuthContext.Provider value={{ user, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
