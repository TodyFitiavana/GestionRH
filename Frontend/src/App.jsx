import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Layout from "./components/layout/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Agents from "./pages/Agents";
import AgentsArchives from "./pages/AgentsArchives";
import Grades from "./pages/Grades";
import Fonctions from "./pages/Fonctions";
import Statuts from "./pages/Statuts";
import Directions from "./pages/Directions";
import Services from "./pages/Services";
import Absences from "./pages/Absences";
import Conges from "./pages/Conges";
import Missions from "./pages/Missions";
import Rapports from "./pages/Rapports";
import Parametres from "./pages/Parametres";
import Corps from "./pages/Corps";
import Retraites from "./pages/Retraites";

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div
          className="w-8 h-8 border-2 border-gray-300 border-t-[#080c11f1]
                      rounded-full animate-spin"
        />
      </div>
    );
  return user ? children : <Navigate to="/login" replace />;
};

const AppRoutes = () => {
  const { user } = useAuth();
  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <Login />}
      />
      <Route
        path="/"
        element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="agents" element={<Agents />} />
        <Route path="agents/archives" element={<AgentsArchives />} />
        <Route path="grades" element={<Grades />} />
        <Route path="fonctions" element={<Fonctions />} />
        <Route path="statuts" element={<Statuts />} />
        <Route path="directions" element={<Directions />} />
        <Route path="services" element={<Services />} />
        <Route path="absences" element={<Absences />} />
        <Route path="conges" element={<Conges />} />
        <Route path="missions" element={<Missions />} />
        <Route path="retraites" element={<Retraites />} />
        <Route path="rapports" element={<Rapports />} />
        <Route path="parametres" element={<Parametres />} />
        <Route path="corps" element={<Corps />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
