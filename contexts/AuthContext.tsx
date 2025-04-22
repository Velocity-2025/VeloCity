import React, { createContext, useState, useEffect, useContext } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth, db } from "../firebaseConfig";
import { doc, getDoc } from "firebase/firestore";

interface UserData {
  uid: string;
  displayName?: string | undefined;  // ✅ Fixed type issue
  email?: string | null;
}

interface AuthContextType {
  user: UserData | null;
  userDetails: any | null;
  loading: boolean;
  logout: () => Promise<void>;
  refreshUserDetails: (uid: string) => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  userDetails: null,
  loading: true,
  logout: async () => {},
  refreshUserDetails: async () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<UserData | null>(null);
  const [userDetails, setUserDetails] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const { uid, email, displayName } = firebaseUser;
        const userData: UserData = { 
            uid, 
            email, 
            displayName: displayName ?? undefined  // Convert `null` to `undefined`
          };
        setUser(userData);
      } else {
        setUser(null);
        setUserDetails(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user?.uid) {
      refreshUserDetails(user.uid);
      setLoading(false);
    }
  }, [user]);  // ✅ Fetch details only when `user` is updated

  const refreshUserDetails = async (uid: string) => {
    try {
      const docRef = doc(db, "users", uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setUserDetails(docSnap.data());
      } else {
        setUserDetails(null);
      }
    } catch (error) {
      console.error("Error fetching user details:", error);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setUser(null);   // ✅ Ensure user state is reset
      setUserDetails(null);
    } catch (error) {
      console.log("Logout error:", error);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, userDetails, loading, logout, refreshUserDetails }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
