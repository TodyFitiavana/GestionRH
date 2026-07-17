import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Settings,
  User,
  Shield,
  Bell,
  Save,
  Trash2,
  Plus,
  Pencil,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  DEFAULT_LOGO,
  getCurrentLogo,
  readImageAsDataUrl,
  resetLogo,
  saveLogo,
} from "@/utils/logo";

// ── Tabs ──────────────────────────────────────────────────────
const TABS = [
  { id: "general", label: "Général", icon: Settings },
  // { id: "utilisateurs", label: "Utilisateurs", icon: User },
  // { id: "roles", label: "Rôles & Droits", icon: Shield },
  { id: "notifications", label: "Notifications", icon: Bell },
];

// ── Users mock ────────────────────────────────────────────────
const MOCK_USERS = [
  {
    id: 1,
    nom: "Administrateur",
    email: "admin@meh.gov.mg",
    role: "admin",
    derniere_connexion: "2026-03-25 09:15",
  },
  {
    id: 2,
    nom: "Chef Service RH",
    email: "csrh@meh.gov.mg",
    role: "gestionnaire",
    derniere_connexion: "2026-03-25 08:40",
  },
  {
    id: 3,
    nom: "Consultant RH",
    email: "consultant@meh.gov.mg",
    role: "consultant",
    derniere_connexion: "2026-03-24 14:20",
  },
];

// ── Droits par rôle ───────────────────────────────────────────
const DROITS = [
  {
    module: "Agents",
    admin: "✓ Complet",
    gestionnaire: "✓ Complet",
    consultant: "👁 Lecture",
  },
  {
    module: "Carrières",
    admin: "✓ Complet",
    gestionnaire: "✓ Complet",
    consultant: "👁 Lecture",
  },
  {
    module: "Grades",
    admin: "✓ Complet",
    gestionnaire: "✓ Complet",
    consultant: "👁 Lecture",
  },
  {
    module: "Absences",
    admin: "✓ Complet",
    gestionnaire: "✓ Complet",
    consultant: "👁 Lecture",
  },
  {
    module: "Congés",
    admin: "✓ Complet",
    gestionnaire: "✓ Complet",
    consultant: "✗ Aucun",
  },
  {
    module: "Missions",
    admin: "✓ Complet",
    gestionnaire: "✓ Complet",
    consultant: "✗ Aucun",
  },
  {
    module: "Rapports",
    admin: "✓ Complet",
    gestionnaire: "👁 Lecture",
    consultant: "✗ Aucun",
  },
  {
    module: "Paramètres",
    admin: "✓ Complet",
    gestionnaire: "✗ Aucun",
    consultant: "✗ Aucun",
  },
];

const ROLE_STYLE = {
  admin: { bg: "#dbeafe", color: "#1d4ed8", label: "Administrateur" },
  gestionnaire: { bg: "#f3f4f6", color: "#c8972a", label: "Gestionnaire RH" },
  consultant: { bg: "#fef3c7", color: "#d97706", label: "Consultant" },
};

const INITIAL_NOTIFICATION_SETTINGS = [
  {
    key: "absences",
    label: "Absences non justifiées",
    desc: "Notifier quand une absence dépasse 2 jours",
    enabled: true,
  },
  {
    key: "avancements",
    label: "Avancements dus",
    desc: "Rappel mensuel des agents éligibles",
    enabled: true,
  },
  {
    key: "conges",
    label: "Congés en attente",
    desc: "Alerte pour les demandes non traitées",
    enabled: true,
  },
  {
    key: "fin_contrat",
    label: "Fin de contrat",
    desc: "Rappel 30 jours avant expiration",
    enabled: false,
  },
  {
    key: "rapport",
    label: "Rapport mensuel auto",
    desc: "Génération automatique chaque 1er du mois",
    enabled: false,
  },
];

const DROIT_STYLE = {
  "✓ Complet": { bg: "#f3f4f6", color: "#c8972a" },
  "👁 Lecture": { bg: "#fef3c7", color: "#d97706" },
  "✗ Aucun": { bg: "#f3f4f6", color: "#9ca3af" },
};

const getStoredValue = (key, fallback) => {
  if (typeof window === "undefined") return fallback;

  try {
    const stored = window.localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
};

const saveStoredValue = (key, value) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
};

export default function Parametres() {
  const [activeTab, setActiveTab] = useState("general");
  const [users, setUsers] = useState(() =>
    getStoredValue("grh_users", MOCK_USERS),
  );
  const [deleteUserId, setDeleteUserId] = useState(null);
  const [logoSrc, setLogoSrc] = useState(getCurrentLogo());
  const fileInputRef = useRef(null);
  const [config, setConfig] = useState(() =>
    getStoredValue("grh_config", {
      nom_ministere: "Ministère de l'Énergie et des Hydrocarbures",
      sigle: "MEH",
      exercice: "2026",
      jours_conge_annuel: "30",
      delai_avancement: "24",
      adresse: "Antananarivo, Madagascar",
      email_contact: "contact@meh.gov.mg",
      tel_contact: "+261 20 XX XXX XX",
    }),
  );
  const [notifications, setNotifications] = useState(() =>
    getStoredValue("grh_notifications", INITIAL_NOTIFICATION_SETTINGS),
  );
  const [isUserDialogOpen, setIsUserDialogOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [userForm, setUserForm] = useState({
    nom: "",
    email: "",
    role: "consultant",
  });

  useEffect(() => {
    const syncLogo = () => setLogoSrc(getCurrentLogo());
    window.addEventListener("app-logo-updated", syncLogo);
    return () => window.removeEventListener("app-logo-updated", syncLogo);
  }, []);

  useEffect(() => {
    saveStoredValue("grh_config", config);
  }, [config]);

  useEffect(() => {
    saveStoredValue("grh_users", users);
  }, [users]);

  useEffect(() => {
    saveStoredValue("grh_notifications", notifications);
  }, [notifications]);

  const handleSaveConfig = () => {
    saveStoredValue("grh_config", config);
    toast.success("Configuration sauvegardée");
  };

  const handleLogoPick = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const dataUrl = await readImageAsDataUrl(file);
      saveLogo(dataUrl);
      setLogoSrc(dataUrl);
      toast.success("Logo mis à jour");
    } catch (error) {
      console.error(error);
      toast.error("Impossible de charger le logo");
    } finally {
      event.target.value = "";
    }
  };

  const handleResetLogo = () => {
    const nextLogo = resetLogo();
    setLogoSrc(nextLogo);
    toast.success("Logo réinitialisé");
  };

  const handleDeleteUser = () => {
    setUsers((prev) => prev.filter((u) => u.id !== deleteUserId));
    toast.success("Utilisateur supprimé");
    setDeleteUserId(null);
  };

  const openUserDialog = (user = null) => {
    if (user) {
      setEditingUserId(user.id);
      setUserForm({
        nom: user.nom,
        email: user.email,
        role: user.role,
      });
    } else {
      setEditingUserId(null);
      setUserForm({ nom: "", email: "", role: "consultant" });
    }
    setIsUserDialogOpen(true);
  };

  const handleUserSubmit = (event) => {
    event.preventDefault();

    if (!userForm.nom.trim() || !userForm.email.trim()) {
      toast.error("Le nom et l’email sont obligatoires");
      return;
    }

    if (editingUserId) {
      setUsers((prev) =>
        prev.map((user) =>
          user.id === editingUserId
            ? { ...user, ...userForm, nom: userForm.nom.trim() }
            : user,
        ),
      );
      toast.success("Utilisateur modifié");
    } else {
      const nextUser = {
        id: Date.now(),
        nom: userForm.nom.trim(),
        email: userForm.email.trim(),
        role: userForm.role,
        derniere_connexion: "À l'instant",
      };
      setUsers((prev) => [nextUser, ...prev]);
      toast.success("Utilisateur ajouté");
    }

    setIsUserDialogOpen(false);
    setEditingUserId(null);
    setUserForm({ nom: "", email: "", role: "consultant" });
  };

  const toggleNotification = (key) => {
    setNotifications((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, enabled: !item.enabled } : item,
      ),
    );
  };

  const handleSaveNotifications = () => {
    saveStoredValue("grh_notifications", notifications);
    toast.success("Préférences sauvegardées");
  };

  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────── */}
      <div>
        <h2
          className="text-xl font-bold text-gray-900"
          style={{ fontFamily: "Playfair Display, serif" }}
        >
          Paramètres
        </h2>
        <p className="text-sm text-gray-500 mt-0.5">
          Configuration du système GRH
        </p>
      </div>

      <div className="flex gap-6">
        {/* ── Menu latéral tabs ─────────────────────────────── */}
        <div className="w-52 shrink-0">
          <Card className="border-gray-100">
            <CardContent className="p-2">
              <nav className="space-y-0.5">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5
                               rounded-lg text-sm transition-all duration-150
                               text-left"
                    style={
                      activeTab === tab.id
                        ? { backgroundColor: "#080c11f1", color: "#fff" }
                        : { color: "#6b7280" }
                    }
                  >
                    <tab.icon size={15} className="shrink-0" />
                    {tab.label}
                  </button>
                ))}
              </nav>
            </CardContent>
          </Card>
        </div>

        {/* ── Contenu tab ───────────────────────────────────── */}
        <div className="flex-1 min-w-0">
          {/* ── Tab Général ──────────────────────────────────── */}
          {activeTab === "general" && (
            <Card className="border-gray-100">
              <CardHeader className="pb-3">
                <CardTitle
                  className="text-base font-semibold text-gray-900"
                  style={{ fontFamily: "Playfair Display, serif" }}
                >
                  Informations du Ministère
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Infos générales */}
                <div className="grid grid-cols-2 gap-4">
                  {[
                    {
                      id: "nom_ministere",
                      label: "Nom du Ministère",
                      full: true,
                    },
                    { id: "sigle", label: "Sigle", full: false },
                    { id: "exercice", label: "Exercice fiscal", full: false },
                    { id: "adresse", label: "Adresse", full: true },
                    {
                      id: "email_contact",
                      label: "Email de contact",
                      full: false,
                    },
                    { id: "tel_contact", label: "Téléphone", full: false },
                  ].map((field) => (
                    <div
                      key={field.id}
                      className={`space-y-1.5 ${field.full ? "col-span-2" : ""}`}
                    >
                      <Label htmlFor={field.id}>{field.label}</Label>
                      <Input
                        id={field.id}
                        value={config[field.id]}
                        onChange={(e) =>
                          setConfig((c) => ({
                            ...c,
                            [field.id]: e.target.value,
                          }))
                        }
                        className="h-10"
                      />
                    </div>
                  ))}
                </div>

                <Separator />

                {/* Paramètres RH */}
                <div>
                  <p
                    className="font-semibold text-gray-900 text-sm mb-4"
                    style={{ fontFamily: "Playfair Display, serif" }}
                  >
                    Paramètres RH
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="jours_conge">Jours de congé annuel</Label>
                      <Input
                        id="jours_conge"
                        type="number"
                        value={config.jours_conge_annuel}
                        onChange={(e) =>
                          setConfig((c) => ({
                            ...c,
                            jours_conge_annuel: e.target.value,
                          }))
                        }
                        className="h-10"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="delai_avancement">
                        Délai avancement (mois)
                      </Label>
                      <Input
                        id="delai_avancement"
                        type="number"
                        value={config.delai_avancement}
                        onChange={(e) =>
                          setConfig((c) => ({
                            ...c,
                            delai_avancement: e.target.value,
                          }))
                        }
                        className="h-10"
                      />
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Logo */}
                <div>
                  <p
                    className="font-semibold text-gray-900 text-sm mb-3"
                    style={{ fontFamily: "Playfair Display, serif" }}
                  >
                    Logo du Ministère
                  </p>
                  <div className="flex items-center gap-4">
                    <img
                      src={logoSrc || DEFAULT_LOGO}
                      alt="Logo MEH"
                      className="w-16 h-16 object-contain rounded-xl
                                 border border-gray-200 p-1"
                    />
                    <div>
                      <p className="text-sm text-gray-600 mb-2">
                        Logo actuel :{" "}
                        <span className="font-mono text-xs">logo-meh.png</span>
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleLogoPick}
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs h-8"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          Changer le logo
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-xs h-8"
                          onClick={handleResetLogo}
                        >
                          Réinitialiser
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Save */}
                <div className="flex justify-end pt-2">
                  <Button
                    onClick={handleSaveConfig}
                    style={{ backgroundColor: "#080c11f1" }}
                    className="gap-2 text-white"
                  >
                    <Save size={15} />
                    Sauvegarder
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* ── Tab Utilisateurs ─────────────────────────────── */}
          {activeTab === "utilisateurs" && (
            <Card className="border-gray-100">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle
                    className="text-base font-semibold text-gray-900"
                    style={{ fontFamily: "Playfair Display, serif" }}
                  >
                    Gestion des Utilisateurs
                  </CardTitle>
                  <Button
                    size="sm"
                    style={{ backgroundColor: "#080c11f1" }}
                    className="gap-2 h-8 text-xs text-white"
                    onClick={() => openUserDialog()}
                  >
                    <Plus size={13} />
                    Ajouter
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead>
                    <tr
                      style={{
                        backgroundColor: "#f9fafb",
                        borderBottom: "1px solid #f3f4f6",
                      }}
                    >
                      {[
                        "Utilisateur",
                        "Email",
                        "Rôle",
                        "Dernière connexion",
                        "Actions",
                      ].map((h) => (
                        <th
                          key={h}
                          className="text-left px-5 py-3 font-semibold
                                       text-gray-500 uppercase tracking-wide"
                          style={{ fontSize: "11px" }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => {
                      const role = ROLE_STYLE[u.role] || ROLE_STYLE.consultant;
                      return (
                        <tr
                          key={u.id}
                          className="hover:bg-gray-50 transition-colors"
                          style={{ borderBottom: "1px solid #f9fafb" }}
                        >
                          {/* Nom */}
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2.5">
                              <div
                                className="w-8 h-8 rounded-full flex items-center
                                           justify-center text-white text-xs
                                           font-bold shrink-0"
                                style={{ backgroundColor: "#080c11f1" }}
                              >
                                {u.nom
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")
                                  .slice(0, 2)
                                  .toUpperCase()}
                              </div>
                              <span className="font-medium text-gray-900">
                                {u.nom}
                              </span>
                            </div>
                          </td>

                          {/* Email */}
                          <td className="px-5 py-3 text-gray-500 text-xs font-mono">
                            {u.email}
                          </td>

                          {/* Rôle */}
                          <td className="px-5 py-3">
                            <span
                              className="inline-flex items-center px-2.5 py-0.5
                                         rounded-full text-xs font-semibold"
                              style={{
                                backgroundColor: role.bg,
                                color: role.color,
                              }}
                            >
                              {role.label}
                            </span>
                          </td>

                          {/* Connexion */}
                          <td
                            className="px-5 py-3 text-gray-400"
                            style={{
                              fontFamily: "DM Mono, monospace",
                              fontSize: "11px",
                            }}
                          >
                            {u.derniere_connexion}
                          </td>

                          {/* Actions */}
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 hover:bg-blue-50
                                           hover:text-blue-600"
                                onClick={() => openUserDialog(u)}
                              >
                                <Pencil size={13} />
                              </Button>
                              {u.role !== "admin" && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 hover:bg-red-50
                                             text-red-400 hover:text-red-600"
                                  onClick={() => setDeleteUserId(u.id)}
                                >
                                  <Trash2 size={13} />
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}

          {/* ── Tab Rôles & Droits ───────────────────────────── */}
          {activeTab === "roles" && (
            <Card className="border-gray-100">
              <CardHeader className="pb-3">
                <CardTitle
                  className="text-base font-semibold text-gray-900"
                  style={{ fontFamily: "Playfair Display, serif" }}
                >
                  Rôles et Droits d'Accès
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead>
                    <tr
                      style={{
                        backgroundColor: "#f9fafb",
                        borderBottom: "1px solid #f3f4f6",
                      }}
                    >
                      {[
                        "Module",
                        "Administrateur",
                        "Gestionnaire RH",
                        "Consultant",
                      ].map((h) => (
                        <th
                          key={h}
                          className="text-left px-5 py-3 font-semibold
                                       text-gray-500 uppercase tracking-wide"
                          style={{ fontSize: "11px" }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {DROITS.map((d, i) => (
                      <tr
                        key={i}
                        className="hover:bg-gray-50 transition-colors"
                        style={{ borderBottom: "1px solid #f9fafb" }}
                      >
                        <td className="px-5 py-3 font-medium text-gray-900">
                          {d.module}
                        </td>
                        {[d.admin, d.gestionnaire, d.consultant].map(
                          (droit, j) => {
                            const style =
                              DROIT_STYLE[droit] || DROIT_STYLE["✗ Aucun"];
                            return (
                              <td key={j} className="px-5 py-3">
                                <span
                                  className="inline-flex items-center px-2.5 py-0.5
                                           rounded-full text-xs font-semibold"
                                  style={{
                                    backgroundColor: style.bg,
                                    color: style.color,
                                  }}
                                >
                                  {droit}
                                </span>
                              </td>
                            );
                          },
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}

          {/* ── Tab Notifications ────────────────────────────── */}
          {activeTab === "notifications" && (
            <Card className="border-gray-100">
              <CardHeader className="pb-3">
                <CardTitle
                  className="text-base font-semibold text-gray-900"
                  style={{ fontFamily: "Playfair Display, serif" }}
                >
                  Préférences de Notifications
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {notifications.map((notif) => (
                  <div
                    key={notif.key}
                    className="flex items-center justify-between p-4
                               rounded-xl"
                    style={{ backgroundColor: "#f9fafb" }}
                  >
                    <div>
                      <p className="font-medium text-gray-900 text-sm">
                        {notif.label}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {notif.desc}
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={notif.enabled}
                        onChange={() => toggleNotification(notif.key)}
                        className="sr-only peer"
                      />
                      <div
                        className="w-10 h-6 rounded-full peer
                                   peer-checked:after:translate-x-4
                                   after:content-[''] after:absolute
                                   after:top-0.5 after:left-0.5
                                   after:bg-white after:rounded-full
                                   after:h-5 after:w-5
                                   after:transition-all"
                        style={{
                          backgroundColor: notif.enabled
                            ? "#080c11f1"
                            : "#d1d5db",
                        }}
                      />
                    </label>
                  </div>
                ))}

                <div className="flex justify-end pt-2">
                  <Button
                    onClick={handleSaveNotifications}
                    style={{ backgroundColor: "#080c11f1" }}
                    className="gap-2 text-white"
                  >
                    <Save size={15} />
                    Sauvegarder
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* ── Dialog ajout / édition utilisateur ───────────────── */}
      <Dialog open={isUserDialogOpen} onOpenChange={setIsUserDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingUserId
                ? "Modifier l’utilisateur"
                : "Ajouter un utilisateur"}
            </DialogTitle>
            <DialogDescription>
              Renseignez les informations de l’utilisateur et son rôle d’accès.
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-4" onSubmit={handleUserSubmit}>
            <div className="space-y-1.5">
              <Label htmlFor="user-name">Nom complet</Label>
              <Input
                id="user-name"
                value={userForm.nom}
                onChange={(e) =>
                  setUserForm((prev) => ({ ...prev, nom: e.target.value }))
                }
                placeholder="Nom et prénom"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-email">Email</Label>
              <Input
                id="user-email"
                type="email"
                value={userForm.email}
                onChange={(e) =>
                  setUserForm((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="nom@meh.gov.mg"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-role">Rôle</Label>
              <Select
                value={userForm.role}
                onValueChange={(value) =>
                  setUserForm((prev) => ({ ...prev, role: value }))
                }
              >
                <SelectTrigger id="user-role" className="h-10">
                  <SelectValue placeholder="Choisir un rôle" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Administrateur</SelectItem>
                  <SelectItem value="gestionnaire">Gestionnaire RH</SelectItem>
                  <SelectItem value="consultant">Consultant</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsUserDialogOpen(false)}
              >
                Annuler
              </Button>
              <Button
                type="submit"
                style={{ backgroundColor: "#080c11f1" }}
                className="text-white"
              >
                {editingUserId ? "Enregistrer" : "Ajouter"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Alert suppression utilisateur ──────────────────── */}
      <AlertDialog
        open={!!deleteUserId}
        onOpenChange={() => setDeleteUserId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer l'utilisateur</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer cet utilisateur ? Il perdra
              tout accès au système GRH.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
