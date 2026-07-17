import { createContext, useContext, useState, useEffect } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("grh_user");
    const token = localStorage.getItem("grh_token");

    if (stored && token) {
      try {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setUser(JSON.parse(stored));
      } catch {
        setUser(null);
      }
    }

    setLoading(false);
  }, []);

  const login = async (identifier, password) => {
    const { data } = await api.post("/auth/login", {
      identifier,
      password,
    });

    if (data.token) {
      localStorage.setItem("grh_token", data.token);
      localStorage.setItem("grh_user", JSON.stringify(data.user));
      setUser(data.user);
      return data;
    }

    throw new Error(data.message || "Erreur de connexion");
  };

  const logout = () => {
    localStorage.removeItem("grh_token");
    localStorage.removeItem("grh_user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

//
// 🔥 IMPORTANT FIX ICI
//
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
