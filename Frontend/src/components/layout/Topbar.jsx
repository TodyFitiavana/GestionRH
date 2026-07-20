import { useState, useEffect } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Search,
  Bell,
  Trash2,
  Calendar,
  Clock,
  Briefcase,
  Award,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/UI/dropdown-menu";
import notificationService from "@/services/notificationService";

const PAGE_TITLES = {
  "/": "Tableau de bord",
  "/agents": "Agents",
  "/grades": "Grades",
  "/fonctions": "Fonctions",
  "/statuts": "Statuts",
  "/structures": "Structures",
  "/directions": "Directions",
  "/services": "Services",
  "/absences": "Absences",
  "/conges": "Congés",
  "/missions": "Missions",
  "/retraites": "Retraites",
};

const getNotificationIcon = (type) => {
  switch (type) {
    case "conge_termine":
      return { icon: Calendar, color: "text-blue-600", bg: "bg-blue-50" };
    case "absence_termine":
      return { icon: Clock, color: "text-amber-600", bg: "bg-amber-50" };
    case "mission_termine":
      return {
        icon: Briefcase,
        color: "text-emerald-600",
        bg: "bg-emerald-50",
      };
    case "retirement_confirmed":
      return { icon: Award, color: "text-purple-600", bg: "bg-purple-50" };
    case "agent_archived":
      return { icon: Trash2, color: "text-red-600", bg: "bg-red-50" };
    case "agent_restored":
      return { icon: Award, color: "text-emerald-600", bg: "bg-emerald-50" };
    default:
      return { icon: Bell, color: "text-gray-600", bg: "bg-gray-50" };
  }
};

export default function Topbar() {
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const [, setQuery] = useState(() => searchParams.get("q") || "");
  const title = PAGE_TITLES[pathname] || "GRH Ministère";

  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    const q = searchParams.get("q") || "";
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuery(q);
  }, [searchParams]);

  useEffect(() => {
    let mounted = true;

    const loadNotifications = async () => {
      const list = await notificationService.getAll();
      if (mounted) {
        setNotifications(list);
      }
    };

    loadNotifications();

    const interval = setInterval(() => {
      loadNotifications();
    }, 5000); 

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const reload = async () => {
    const list = await notificationService.getAll();
    setNotifications(list);
  };

  const handleDelete = async (id) => {
    const ok = await notificationService.remove(id);
    if (ok) reload();
  };

  const handleClearAll = async () => {
    const ok = await notificationService.clearAll();
    if (ok) setNotifications([]);
  };

  return (
    <header
      className="sticky top-0 z-40 bg-white border-b border-gray-200
                       flex items-center gap-4 px-6 h-14"
    >
      <h1
        className="font-semibold text-gray-900 text-lg flex-1"
        style={{ fontFamily: "Playfair Display, serif" }}
      >
        {title}
      </h1>

      {/* <div className="relative w-72">
        <Search
          size={14}
          className="absolute left-3 top-1/2 -translate-y-1/2
                                     text-gray-400 pointer-events-none"
        />
        <Input
          value={query}
          onChange={(e) => updateQuery(e.target.value)}
          placeholder="Rechercher..."
          className="pl-8 h-9 text-sm bg-gray-50 border-gray-200"
        />
      </div> */}

      <DropdownMenu>
        <DropdownMenuTrigger>
          <Button
            variant="ghost"
            size="icon"
            className="relative h-9 w-9 text-slate-700"
          >
            <Bell size={16} className="text-slate-700" />
            {notifications.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-5 h-5 rounded-full bg-red-600 text-white text-xs flex items-center justify-center px-1.5">
                {notifications.length}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent className="w-80 h-max-full bg-white shadow-lg rounded-md overflow-hidden">
          <div className="flex items-center justify-between px-2 py-1">
            <strong className="text-sm">Notifications</strong>
            {notifications.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearAll}
                className="text-xs"
              >
                Supprimer tout
              </Button>
            )}
          </div>

          {notifications.length === 0 && (
            <DropdownMenuItem className="cursor-default">
              Aucune notification
            </DropdownMenuItem>
          )}
          {notifications.map((n) => {
            const {
              icon: IconComponent,
              color,
              bg,
            } = getNotificationIcon(n.type);
            return (
              <div
                key={n._id || n.id}
                className={`flex items-start gap-3 px-3 py-2 border-b border-gray-100 ${bg} hover:bg-opacity-75 transition`}
              >
                <IconComponent
                  size={18}
                  className={`${color} shrink-0 mt-0.5`}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900 wrap-break-word">
                    {n.message}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDelete(n._id || n.id)}
                  className="shrink-0"
                >
                  <Trash2 size={12} className="text-slate-600" />
                </Button>
              </div>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
