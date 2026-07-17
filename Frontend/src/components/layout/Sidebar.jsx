import { useState, useEffect, useRef } from "react";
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
  Menu,
  ChevronLeft,
  ChevronRight,
  Trash2,
} from "lucide-react";
import api from "../../services/api";
import { getCurrentLogo } from "../../utils/logo";

const NAV_SECTIONS = [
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
      {
        to: "/agents/archives",
        icon: Trash2,
        label: "Archives",
        color: "#f87171",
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

const DEFAULT_STATS = {
  agents: 0,
  absences: 0,
  conges: 0,
  mission: 0,
};

const getInitials = (nom = "") =>
  nom
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();

export default function Sidebar({ onWidthChange }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [, setStats] = useState(DEFAULT_STATS);
  const [, setStatsLoading] = useState(true);
  const [logoSrc, setLogoSrc] = useState(getCurrentLogo());
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobileView, setIsMobileView] = useState(
    typeof window !== "undefined" ? window.innerWidth <= 640 : false,
  );
  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef(null);
  const userAvatarRef = useRef(null);

  const handleLogout = () => {
    logout();
    toast.success("Déconnexion réussie");
    navigate("/login");
  };

  useEffect(() => {
    const syncLogo = () => setLogoSrc(getCurrentLogo());
    window.addEventListener("app-logo-updated", syncLogo);

    const handleResize = () => setIsMobileView(window.innerWidth <= 640);
    window.addEventListener("resize", handleResize);

    const fetchSidebarStats = async () => {
      try {
        const res = await api.get("/dashboard");
        const dashboardStats = res.data?.stats || {};

        setStats({
          agents: dashboardStats.totalAgents ?? 0,
          absences: dashboardStats.absences ?? 0,
          conges: dashboardStats.conges ?? 0,
          mission: dashboardStats.mission ?? 0,
        });
      } catch (err) {
        console.error("Erreur chargement badges sidebar :", err);
      } finally {
        setStatsLoading(false);
      }
    };

    fetchSidebarStats();

    return () => {
      window.removeEventListener("app-logo-updated", syncLogo);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  useEffect(() => {
    if (!onWidthChange) return;

    const width = isMobileView || mobileOpen ? 0 : collapsed ? 80 : 256;
    onWidthChange(width);
  }, [collapsed, isMobileView, mobileOpen, onWidthChange]);

  // Close user menu when clicking outside
  useEffect(() => {
    const handleDocClick = (e) => {
      if (!showUserMenu) return;
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target) &&
        userAvatarRef.current &&
        !userAvatarRef.current.contains(e.target)
      ) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener("mousedown", handleDocClick);
    return () => document.removeEventListener("mousedown", handleDocClick);
  }, [showUserMenu]);

  return (
    <>
      {/* Mobile toggle button */}
      <button
        aria-label="Ouvrir le menu"
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed bottom-6 left-4 z-50 flex items-center justify-center w-12 h-12 rounded-md shadow-lg"
        style={{ backgroundColor: "#080c11f1", color: "white" }}
      >
        <Menu size={12} />
      </button>

      {/* Overlay for mobile when open */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 bottom-0 z-50 select-none transform transition-all duration-300 ease-in-out overflow-x-hidden
                    ${collapsed ? "lg:w-20" : "lg:w-64"}`}
        style={{
          width: mobileOpen ? "20rem" : undefined,
          backgroundColor: "#080c11f1",
          transform: mobileOpen ? "translateX(0)" : undefined,
        }}
      >
        <div
          className={`h-full flex flex-col ${mobileOpen ? "w-80" : "w-full"}`}
          style={{ minWidth: collapsed ? 80 : 256 }}
        >
          {/* Top: logo + controls */}
          <div
            className="flex items-center justify-between px-2 py-2 shrink-0"
            style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
          >
            <NavLink
              to="/"
              className="flex items-center gap-3 cursor-pointer hover:opacity-90"
            >
              <img
                src={logoSrc}
                alt="MEH"
                className="object-contain"
                style={{
                  width: collapsed ? 36 : 36,
                  height: collapsed ? 36 : 36,
                }}
              />
              {!collapsed && (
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
              )}
            </NavLink>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCollapsed((c) => !c)}
                title={collapsed ? "Développer" : "Réduire"}
                className="hidden lg:flex items-center justify-center w-8 h-8 rounded-md text-white hover:text-blue-500 transition-colors"
                style={{ backgroundColor: "transparent" }}
              >
                {collapsed ? (
                  <ChevronRight size={20} />
                ) : (
                  <ChevronLeft size={20} />
                )}
              </button>

              <button
                onClick={() => setMobileOpen(false)}
                className="lg:hidden flex items-center justify-center w-8 h-8 rounded-md text-white/80 hover:text-white transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
            </div>
          </div>

          <nav
            className="flex-1 overflow-y-auto overflow-x-hidden py-4"
            style={{
              scrollbarWidth: "thin",
              scrollbarColor: "rgba(255,255,255,0.1) transparent",
            }}
          >
            <div className="px-2 space-y-4">
              {NAV_SECTIONS.map((section) => (
                <div key={section.label}>
                  {!collapsed && !isMobileView && (
                    <p
                      className="px-3 mb-1.5 font-semibold tracking-widest uppercase text-white/30"
                      style={{ fontSize: "10px" }}
                    >
                      {section.label}
                    </p>
                  )}

                  <div className="space-y-1">
                    {section.items.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.to === "/"}
                        className={({ isActive }) =>
                          `group relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-150 ${
                            isActive
                              ? "text-white font-medium"
                              : "text-white/90 hover:text-white"
                          }`
                        }
                        style={({ isActive }) =>
                          isActive
                            ? { backgroundColor: "rgba(255,255,255,0.06)" }
                            : {}
                        }
                        title={item.label}
                      >
                        {({ isActive }) => (
                          <>
                            {/* Left accent when active */}
                            {isActive && (
                              <span
                                className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r"
                                style={{ backgroundColor: item.color }}
                              />
                            )}

                            {/* Icon + optional top badge for mobile */}
                            <div className="relative">
                              <div
                                className={`flex items-center justify-center shrink-0 transition-all duration-150 rounded-lg ${collapsed ? "w-9 h-9" : "w-7 h-7"}`}
                                style={{
                                  backgroundColor: isActive
                                    ? `${item.color}25`
                                    : "rgba(255,255,255,0.03)",
                                }}
                              >
                                <item.icon size={14} className="text-white" />
                              </div>

                              {/* mobile badges removed (icons-only view) */}
                            </div>

                            {/* Label (hidden on mobile compact) */}
                            <span
                              className={`flex-1 truncate ${collapsed || isMobileView ? "hidden" : ""}`}
                            >
                              {item.label}
                            </span>
                          </>
                        )}
                      </NavLink>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </nav>

          {/* Bottom: user card */}
          <div
            className=" shrink-0"
            style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}
          >
            <div
              className="relative flex items-center gap-2.5 p-2.5 rounded-xl"
              style={{ backgroundColor: "rgba(255,255,255,0.03)" }}
            >
              <div
                ref={userAvatarRef}
                onClick={() => {
                  if (isMobileView) setShowUserMenu((s) => !s);
                }}
                className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 cursor-pointer"
                style={{ backgroundColor: "#c8972a" }}
              >
                {getInitials(user?.nom)}
              </div>

              <div className={`flex-1 min-w-0 ${collapsed ? "hidden" : ""}`}>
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

              <div className="flex items-center gap-2">
                {/* On mobile we remove the visible logout icon and show via the avatar menu */}
                {!isMobileView && (
                  <button
                    onClick={handleLogout}
                    title="Se déconnecter"
                    className="flex items-center justify-center w-8 h-8 rounded-md transition-all duration-150 text-white/30 hover:text-white hover:bg-red-500/20 shrink-0"
                  >
                    <LogOut size={14} />
                  </button>
                )}
              </div>

              {/* Mobile absolute menu (shows when clicking avatar) */}
              {isMobileView && showUserMenu && (
                <div
                  ref={userMenuRef}
                  className="absolute right-3 bottom-14 w-44 p-2 rounded-md shadow-lg"
                  style={{
                    backgroundColor: "#080c11f1",
                    border: "1px solid rgba(255,255,255,0.06)",
                  }}
                >
                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      handleLogout();
                    }}
                    className="w-full text-left px-2 py-2 rounded text-white hover:bg-white/5"
                  >
                    Se déconnecter
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
