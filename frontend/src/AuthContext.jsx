import { createContext, useContext, useEffect, useState } from 'react';
import api from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    const token = localStorage.getItem('bloodnow_token');
    const role = localStorage.getItem('bloodnow_role');
    const name = localStorage.getItem('bloodnow_name');
    return token ? { token, role, name } : null;
  });
  const [loading, setLoading] = useState(false);

  const login = (data) => {
    localStorage.setItem('bloodnow_token', data.access_token);
    localStorage.setItem('bloodnow_role', data.role);
    localStorage.setItem('bloodnow_name', data.name);
    setAuth({ token: data.access_token, role: data.role, name: data.name });
  };

  const logout = () => {
    localStorage.removeItem('bloodnow_token');
    localStorage.removeItem('bloodnow_role');
    localStorage.removeItem('bloodnow_name');
    setAuth(null);
  };

  useEffect(() => {
    const handleUnauthorized = () => setAuth(null);
    window.addEventListener('bloodnow:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('bloodnow:unauthorized', handleUnauthorized);
  }, []);

  return (
    <AuthContext.Provider value={{ auth, login, logout, loading, setLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
