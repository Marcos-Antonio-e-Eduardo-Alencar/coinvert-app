import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { FIREBASE_AUTH_BASE, FIRESTORE_BASE, firebaseConfig } from "@/services/firebase";

type AppUser = {
  uid: string;
  email: string;
  idToken: string;
  refreshToken: string;
};

type AuthContextValue = {
  user: AppUser | null;
  initializing: boolean;
  authLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AUTH_SESSION_KEY = "@conv/firebaseSession";
const AuthContext = createContext<AuthContextValue | null>(null);

const friendlyError = (error: unknown) => {
  const raw = axios.isAxiosError(error) ? error.response?.data?.error?.message : "";
  const code = String(raw || "");

  if (code.includes("EMAIL_EXISTS")) return "Este e-mail já está cadastrado.";
  if (code.includes("INVALID_EMAIL")) return "Digite um e-mail válido.";
  if (code.includes("WEAK_PASSWORD")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (code.includes("EMAIL_NOT_FOUND") || code.includes("INVALID_PASSWORD") || code.includes("INVALID_LOGIN_CREDENTIALS")) {
    return "E-mail ou senha incorretos.";
  }
  if (code.includes("OPERATION_NOT_ALLOWED")) return "Ative o provedor Email/Senha no Firebase Authentication.";
  if (code.includes("CONFIGURATION_NOT_FOUND")) {
    return "O Firebase Authentication ainda não foi configurado neste projeto. Ative Authentication e o provedor Email/Senha no Console Firebase.";
  }
  if (code.includes("API_KEY_INVALID")) return "A chave de API do Firebase está inválida.";

  return "Não foi possível concluir a operação. Tente novamente.";
};

const saveUserDocument = async (user: AppUser) => {
  try {
    await axios.patch(
      `${FIRESTORE_BASE}/users/${user.uid}?key=${firebaseConfig.apiKey}`,
      {
        fields: {
          email: { stringValue: user.email },
          provider: { stringValue: "password" },
          updatedAt: { timestampValue: new Date().toISOString() },
        },
      },
      {
        headers: {
          Authorization: `Bearer ${user.idToken}`,
        },
      }
    );
  } catch {
    // Se o Firestore ainda não estiver com regras publicadas, o Auth continua funcionando.
  }
};

const authRequest = async (endpoint: "signUp" | "signInWithPassword", email: string, password: string) => {
  const response = await axios.post(`${FIREBASE_AUTH_BASE}/accounts:${endpoint}?key=${firebaseConfig.apiKey}`, {
    email: email.trim(),
    password,
    returnSecureToken: true,
  });

  return {
    uid: response.data.localId,
    email: response.data.email,
    idToken: response.data.idToken,
    refreshToken: response.data.refreshToken,
  } as AppUser;
};

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(AUTH_SESSION_KEY);
        setUser(raw ? JSON.parse(raw) : null);
      } finally {
        setInitializing(false);
      }
    })();
  }, []);

  const register = useCallback(async (email: string, password: string) => {
    setAuthLoading(true);
    try {
      const createdUser = await authRequest("signUp", email, password);
      await saveUserDocument(createdUser);
      await AsyncStorage.removeItem(AUTH_SESSION_KEY);
      setUser(null);
    } catch (error) {
      throw new Error(friendlyError(error));
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setAuthLoading(true);
    try {
      const loggedUser = await authRequest("signInWithPassword", email, password);
      await AsyncStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(loggedUser));
      setUser(loggedUser);
    } catch (error) {
      throw new Error(friendlyError(error));
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem(AUTH_SESSION_KEY);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, initializing, authLoading, login, register, logout }),
    [user, initializing, authLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth precisa ser usado dentro de AuthProvider.");
  return context;
}
