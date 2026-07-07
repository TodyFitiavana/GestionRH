import { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";
import {
  LayoutDashboard,
  Users,
  Medal,
  Briefcase,
  Tag,
  Building2,
  FolderOpen,
  CalendarOff,
  Palmtree,
  Plane,
  Calendar,
  LogOut,
  Settings,
} from "lucide-react";
import api from "../../services/api";

// ── Couleur par item ──────────────────────────────────────────
const NAV_SECTIONS = [
  {
    label: "Tableau de bord",
    items: [
      { to: "/", icon: LayoutDashboard, label: "Dashboard", color: "#e8b84b" },
    ],
  },
  {
    label: "Gestion RH",
    items: [
      {
        to: "/agents",
        icon: Users,
        label: "Agents",
        color: "#60a5fa",
        badgeKey: "agents",
      },
      { to: "/grades", icon: Medal, label: "Grades", color: "#f59e0b" },
      {
        to: "/fonctions",
        icon: Briefcase,
        label: "Fonctions",
        color: "#a78bfa",
      },
      { to: "/statuts", icon: Tag, label: "Statuts", color: "#34d399" },
      {
        to: "/corps",
        icon: Users,
        label: "Corps & Catégories",
        color: "#f59e0b",
      },
    ],
  },
  {
    label: "Structure",
    items: [
      {
        to: "/directions",
        icon: Building2,
        label: "Directions",
        color: "#f87171",
      },
      {
        to: "/services",
        icon: FolderOpen,
        label: "Services",
        color: "#fb923c",
      },
    ],
  },
  {
    label: "Mouvements",
    items: [
      {
        to: "/absences",
        icon: CalendarOff,
        label: "Autorisation d'absences",
        color: "#f87171",
        badgeDangerKey: "absences",
      },
      {
        to: "/conges",
        icon: Palmtree,
        label: "Congés",
        color: "#4ade80",
        badgeKey: "conges",
      },
      {
        to: "/missions",
        icon: Plane,
        label: "Missions",
        color: "#38bdf8",
        badgeKey: "mission",
      },
      {
        to: "/retraites",
        icon: Calendar,
        label: "Retraites",
        color: "#fbbf24",
      },
    ],
  },
  {
    label: "Rapports",
    items: [
      // { to: '/rapports',   icon: FileText, label: 'Rapports',   color: '#c084fc' },
      {
        to: "/parametres",
        icon: Settings,
        label: "Paramètres",
        color: "#94a3b8",
      },
    ],
  },
];

const getInitials = (nom = "") =>
  nom
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    agents: 0,
    absences: 0,
    conges: 0,
    mission: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);

  const handleLogout = () => {
    logout();
    toast.success("Déconnexion réussie");
    navigate("/login");
  };

  useEffect(() => {
    const fetchSidebarStats = async () => {
      try {
        const res = await api.get("/dashboard");

        setStats({
          agents: res.data?.stats?.totalAgents ?? 0,
          absences: res.data?.stats?.absences ?? 0,
          conges: res.data?.stats?.conges ?? 0,
          mission: res.data?.stats?.mission ?? 0,
        });
      } catch (err) {
        console.error("Erreur chargement badges sidebar :", err);
      } finally {
        setStatsLoading(false);
      }
    };

    fetchSidebarStats();
  }, []);

  return (
    <aside
      className="fixed top-0 left-0 bottom-0 w-64 flex flex-col
                 z-50 select-none"
      style={{ backgroundColor: "#0f1e35" }}
    >
      {/* ── Logo ─────────────────────────────────────────── */}
      <div
        className="px-5 py-5 flex items-center gap-3 shrink-0"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
      >
        <img
          src="/Logo-MEH.png"
          alt="MEH"
          className="w-9 h-9 object-contain shrink-0"
        />
        <div>
          <p
            className="text-white font-bold text-sm leading-tight"
            style={{ fontFamily: "Playfair Display, serif" }}
          >
            GRH Ministère
          </p>
          <p
            className="tracking-widest uppercase mt-0.5"
            style={{ color: "#c8972a", fontSize: "10px" }}
          >
            Gestion des Carrières
          </p>
        </div>
      </div>

      {/* ── Navigation ───────────────────────────────────── */}
      <div
        className="flex-1 overflow-y-auto py-4 px-3"
        style={{
          scrollbarWidth: "thin",
          scrollbarColor: "rgba(255,255,255,0.1) transparent",
        }}
      >
        <div className="space-y-5">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              <p
                className="px-3 mb-1.5 font-semibold tracking-widest
                           uppercase text-white/30"
                style={{ fontSize: "10px" }}
              >
                {section.label}
              </p>
              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === "/"}
                    className={({ isActive }) =>
                      `relative flex items-center gap-2.5 px-3 py-2
                       rounded-lg text-sm transition-all duration-150
                       ${
                         isActive
                           ? "text-white font-medium"
                           : "text-white/55 hover:text-white hover:bg-white/5"
                       }`
                    }
                    style={({ isActive }) =>
                      isActive
                        ? { backgroundColor: "rgba(255,255,255,0.08)" }
                        : {}
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {/* Barre gauche active */}
                        {isActive && (
                          <span
                            className="absolute left-0 top-1/2
                                       -translate-y-1/2 w-0.5 h-5 rounded-r"
                            style={{ backgroundColor: item.color }}
                          />
                        )}

                        {/* Icône colorée */}
                        <div
                          className="w-7 h-7 rounded-lg flex items-center
                                     justify-center shrink-0
                                     transition-all duration-150"
                          style={{
                            backgroundColor: isActive
                              ? `${item.color}25`
                              : "rgba(255,255,255,0.05)",
                          }}
                        >
                          <item.icon size={14} style={{ color: item.color }} />
                        </div>

                        <span className="flex-1">{item.label}</span>

                        {/* Badge gold */}
                        {(item.badge || item.badgeKey) && (
                          <span
                            className="text-white font-bold rounded-full
                                       px-1.5 py-0.5 leading-none"
                            style={{
                              backgroundColor: "#c8972a",
                              fontSize: "10px",
                            }}
                          >
                            {item.badgeKey
                              ? statsLoading
                                ? "…"
                                : (stats[item.badgeKey] ?? 0)
                              : item.badge}
                          </span>
                        )}

                        {/* Badge danger */}
                        {(item.badgeDanger || item.badgeDangerKey) && (
                          <span
                            className="bg-red-500 text-white font-bold
                                       rounded-full px-1.5 py-0.5 leading-none"
                            style={{ fontSize: "10px" }}
                          >
                            {item.badgeDangerKey
                              ? statsLoading
                                ? "…"
                                : (stats[item.badgeDangerKey] ?? 0)
                              : item.badgeDanger}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── User card ────────────────────────────────────── */}
      <div
        className="p-3 shrink-0"
        style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div
          className="flex items-center gap-2.5 p-2.5 rounded-xl"
          style={{ backgroundColor: "rgba(255,255,255,0.05)" }}
        >
          <div
            className="w-8 h-8 rounded-full flex items-center
                       justify-center text-white text-xs font-bold
                       shrink-0"
            style={{ backgroundColor: "#c8972a" }}
          >
            {getInitials(user?.nom)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-medium truncate">
              {user?.nom}
            </p>
            <p
              className="text-white/40 capitalize"
              style={{ fontSize: "10px" }}
            >
              {user?.role}
            </p>
          </div>
          <button
            onClick={handleLogout}
            title="Se déconnecter"
            className="flex items-center justify-center w-7 h-7
                       rounded-lg transition-all duration-150
                       text-white/30 hover:text-white
                       hover:bg-red-500/20 shrink-0"
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </aside>
  );
}
