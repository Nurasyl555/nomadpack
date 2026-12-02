import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile
} from "firebase/auth";
import { auth, googleProvider, isFirebaseConfigured } from "../firebase.js";
import { userDataService } from "../services/userDataService.js";

const AuthContext = createContext(null);

function formatAuthError(err) {
  const code = err?.code || "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password.";
    case "auth/email-already-in-use":
      return "An account with this email already exists.";
    case "auth/weak-password":
      return "Password does not meet security requirements.";
    case "auth/too-many-requests":
      return "Too many attempts. Please try again later.";
    case "auth/popup-closed-by-user":
      return "Google sign-in popup was closed before completion.";
    default:
      return err?.message || "Authentication failed.";
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authPending, setAuthPending] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        await userDataService.hydrateUserState(currentUser.uid);
      }
      setUser(currentUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const signup = useCallback(async (email, password, displayName = "") => {
    if (!auth) throw new Error("Firebase authentication is not configured.");
    setError(null);
    setAuthPending(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (displayName.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim() });
      }
      return cred.user;
    } catch (err) {
      const message = formatAuthError(err);
      setError(message);
      throw new Error(message);
    } finally {
      setAuthPending(false);
    }
  }, []);

  const login = useCallback(async (email, password) => {
    if (!auth) throw new Error("Firebase authentication is not configured.");
    setError(null);
    setAuthPending(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      await userDataService.hydrateUserState(cred.user.uid);
      return cred.user;
    } catch (err) {
      const message = formatAuthError(err);
      setError(message);
      throw new Error(message);
    } finally {
      setAuthPending(false);
    }
  }, []);

  const loginWithGoogle = useCallback(async () => {
    if (!auth) throw new Error("Firebase authentication is not configured.");
    setError(null);
    setAuthPending(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await userDataService.hydrateUserState(cred.user.uid);
      return cred.user;
    } catch (err) {
      const message = formatAuthError(err);
      setError(message);
      throw new Error(message);
    } finally {
      setAuthPending(false);
    }
  }, []);

  const logout = useCallback(async () => {
    if (!auth) return;
    setError(null);
    setAuthPending(true);
    try {
      await signOut(auth);
    } catch (err) {
      const message = formatAuthError(err);
      setError(message);
      throw new Error(message);
    } finally {
      setAuthPending(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      userId: user?.uid || null,
      loading,
      authPending,
      error,
      isAuthenticated: Boolean(user),
      isFirebaseConfigured,
      clearError,
      signup,
      login,
      loginWithGoogle,
      logout
    }),
    [user, loading, authPending, error, clearError, signup, login, loginWithGoogle, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
