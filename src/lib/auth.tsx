import { createContext, useContext, useState, ReactNode, useEffect } from "react";
import { AuthSession } from "./types";
import { getSession, setSession as saveSession, initializeDefaultAdmin } from "./storage";

interface AuthContextValue {
  session: AuthSession;
  login: (role: 'admin' | 'client', options?: { memberId?: string; gymId: string }) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  session: null,
  login: () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession>(getSession);

  // Inicializar admin por defecto al arrancar la aplicación
  useEffect(() => {
    initializeDefaultAdmin();
  }, []);

  function login(role: 'admin' | 'client', options?: { memberId?: string; gymId: string }) {
    if (!options?.gymId) {
      console.error('gymId es requerido para iniciar sesión');
      return;
    }
    let newSession: AuthSession;
    if (role === 'admin') {
      newSession = { role: 'admin', gymId: options.gymId };
    } else {
      if (!options.memberId) {
        console.error('memberId es requerido para clientes');
        return;
      }
      newSession = { role: 'client', memberId: options.memberId, gymId: options.gymId };
    }
    saveSession(newSession);
    setSession(newSession);
  }

  function logout() {
    saveSession(null);
    setSession(null);
  }

  return (
    <AuthContext.Provider value={{ session, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}