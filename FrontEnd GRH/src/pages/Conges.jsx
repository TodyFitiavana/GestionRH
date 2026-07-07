import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { congeService } from "../services/referentielService";
import { agentService } from "../services/agentService";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Palmtree,
  Clock,
  CheckCircle2,
  XCircle,
  BarChart3,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";

// ── Config statuts congé ──────────────────────────────────────
const STATUT_STYLE = {
  en_attente: { bg: "#fef3c7", color: "#d97706", label: "⏳ En attente" },
  en_cours: { bg: "#dbeafe", color: "#1d4ed8", label: "🔵 En cours" },
  termine: { bg: "#f3f4f6", color: "#6b7280", label: "✓ Terminé" },
  refuse: { bg: "#fee2e2", color: "#dc2626", label: "✗ Refusé" },
};

// ── Types de congés ───────────────────────────────────────────
const TYPES_CONGE = [
  "Annuel",
  "Maladie",
  "Maternité",
  "Paternité",
  "Exceptionnel",
  "Sans solde",
];

const TYPE_STYLE = {
  Annuel: { bg: "#dbeafe", color: "#1d4ed8" },
  Maladie: { bg: "#fee2e2", color: "#dc2626" },
  Maternité: { bg: "#fce7f3", color: "#be185d" },
  Paternité: { bg: "#ede9fe", color: "#7c3aed" },
  Exceptionnel: { bg: "#fef3c7", color: "#d97706" },
  "Sans solde": { bg: "#f3f4f6", color: "#6b7280" },
};

const emptyForm = {
  id_agent: "",
  type_conge: "",
  date_deb: "",
  date_fin: "",
  motif: "",
};

const getInitials = (nom = "", prenoms = "") =>
  `${nom[0] || ""}${prenoms[0] || ""}`.toUpperCase();

// ── Calcul durée en jours ─────────────────────────────────────
const getDuree = (deb, fin) => {
  if (!deb || !fin) return "—";
  const diff = (new Date(fin) - new Date(deb)) / (1000 * 60 * 60 * 24);
  return diff >= 0 ? `${diff + 1}j` : "—";
};

// const getDureeNumerique = (deb, fin) => {
//   if (!deb || !fin) return 0;
//   const diff = (new Date(fin) - new Date(deb)) / (1000 * 60 * 60 * 24);
//   return diff >= 0 ? diff + 1 : 0;
// };

const getRenewedSolde = (agent) => {
  if (!agent) return 30;
  const baseSolde = agent.solde_conge !== undefined ? agent.solde_conge : 30;
  const lastRenewalYear = agent.dernier_renouvellement_conge;
  const currentYear = new Date().getFullYear();
  if (!lastRenewalYear || currentYear <= lastRenewalYear) {
    return baseSolde;
  }
  const yearsDiff = currentYear - lastRenewalYear;
  return baseSolde + yearsDiff * 30;
};

const getTotalAccorde = (agent) => {
  const available = getRenewedSolde(agent);
  const taken = agent?.conge_pris ?? 0;
  return available + taken;
};

export default function Conges() {
  const [conges, setConges] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [filterType, setFilterType] = useState("");
  const [filterStatut, setFilterStatut] = useState("");

  const updateSearch = (value) => {
    setSearch(value);
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set("q", value);
    } else {
      params.delete("q");
    }
    setSearchParams(params, { replace: true });
  };

  useEffect(() => {
    const q = searchParams.get("q") || "";
    if (q !== search) {
      setSearch(q);
    }
  }, [searchParams, search]);
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [agentSearch, setAgentSearch] = useState("");
  const selectedAgentObj = agents.find(
    (a) => String(a._id) === String(form.id_agent),
  );

  const filteredAgents = agents.filter((a) => {
    const fullName = `${a.nom} ${a.prenoms} ${a.matricule}`.toLowerCase();
    return fullName.includes(agentSearch.toLowerCase());
  });

  const selectAgent = (agentId, agentName) => {
    setForm((f) => ({ ...f, id_agent: agentId }));
    setAgentSearch(agentName);
  };

  // ── Charger les données ──────────────────────────────────
  const loadData = async () => {
    setLoading(true);
    try {
      const [cRes, aRes] = await Promise.all([
        congeService.getAll(),
        agentService.getAll({ limit: 1000 }),
      ]);
      setConges(cRes.data.data);
      setAgents(aRes.data.data);
    } catch {
      toast.error("Erreur lors du chargement des données");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ── Stats ─────────────────────────────────────────────────
  const getComputedStatut = (c) => {
    try {
      if (!c) return "";
      // garder les congés refusés tels quels
      if (c.statut === "refuse") return "refuse";
      if (!c.date_fin) return c.statut;
      const end = new Date(c.date_fin);
      const now = new Date();
      // si la date de fin est strictement antérieure à maintenant -> terminé
      if (end < now) return "termine";
      return c.statut;
      // eslint-disable-next-line no-unused-vars
    } catch (e) {
      return c.statut;
    }
  };

  const enAttente = conges.filter(
    (c) => getComputedStatut(c) === "en_attente",
  ).length;
  const enCours = conges.filter(
    (c) => getComputedStatut(c) === "en_cours",
  ).length;
  const termines = conges.filter(
    (c) => getComputedStatut(c) === "termine",
  ).length;

  // ── Filtrage ──────────────────────────────────────────────
  const filtered = conges.filter((c) => {
    const nomAgent = c.id_agent?.nom || "";
    const prenomsAgent = c.id_agent?.prenoms || "";
    const matriculeAgent = c.id_agent?.matricule || "";
    const matchSearch = `${nomAgent} ${prenomsAgent} ${matriculeAgent}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchType = filterType ? c.type_conge === filterType : true;
    const matchStatut = filterStatut
      ? getComputedStatut(c) === filterStatut
      : true;
    return matchSearch && matchType && matchStatut;
  });

  // ── Ouvrir création ───────────────────────────────────────
  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setAgentSearch("");
    setOpen(true);
  };

  // ── Ouvrir édition ────────────────────────────────────────
  const openEdit = (c) => {
    setEditing(c._id);
    setForm({
      id_agent: String(c.id_agent?._id || c.id_agent),
      type_conge: c.type_conge,
      date_deb: c.date_deb ? c.date_deb.substring(0, 10) : "",
      date_fin: c.date_fin ? c.date_fin.substring(0, 10) : "",
      motif: c.motif || "",
    });
    const agentName =
      `${c.id_agent?.nom || ""} ${c.id_agent?.prenoms || ""}`.trim();
    setAgentSearch(agentName);
    setOpen(true);
  };

  // ── Valider / Refuser ─────────────────────────────────────
  const handleValider = async (id) => {
    try {
      await congeService.update(id, { statut: "en_cours" });
      toast.success("Congé validé");
      loadData();
    } catch {
      toast.error("Erreur de validation");
    }
  };

  const handleRefuser = async (id) => {
    try {
      await congeService.update(id, { statut: "refuse" });
      toast.error("Congé refusé");
      loadData();
    } catch {
      toast.error("Erreur de modification");
    }
  };

  // ── Sauvegarder ───────────────────────────────────────────
  const handleSave = async () => {
    if (
      !form.id_agent ||
      !form.type_conge ||
      !form.date_deb ||
      !form.date_fin
    ) {
      toast.error("Tous les champs obligatoires doivent être remplis");
      return;
    }
    if (new Date(form.date_fin) < new Date(form.date_deb)) {
      toast.error("La date de fin doit être après la date de début");
      return;
    }

    if (selectedAgentObj && form.type_conge === "Annuel") {
      const duration =
        Math.ceil(
          (new Date(form.date_fin) - new Date(form.date_deb)) /
            (1000 * 60 * 60 * 24),
        ) + 1;
      const available =
        selectedAgentObj.solde_conge !== undefined
          ? selectedAgentObj.solde_conge
          : 30;
      if (available <= 0) {
        toast.error("Solde restant épuisé : impossible de demander un congé");
        return;
      }
      if (duration > available) {
        toast.error(
          `Solde de congé insuffisant (${available} jours disponibles)`,
        );
        return;
      }
    }

    try {
      if (editing) {
        await congeService.update(editing, form);
        toast.success("Congé mis à jour");
      } else {
        await congeService.create({
          ...form,
          statut: "en_attente",
        });
        toast.success("Demande de congé soumise");
      }
      setOpen(false);
      setAgentSearch("");
      loadData();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Erreur lors de la sauvegarde",
      );
    }
  };

  // ── Supprimer ─────────────────────────────────────────────
  const handleDelete = async () => {
    try {
      await congeService.remove(deleteId);
      toast.success("Congé supprimé");
      setDeleteId(null);
      loadData();
    } catch {
      toast.error("Erreur lors du retrait");
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          {/* <h2
            className="text-xl font-bold text-gray-900"
            style={{ fontFamily: 'Playfair Display, serif' }}
          >
            Gestion des Congés
          </h2> */}
          <p className="text-sm text-gray-500 mt-0.5">
            Planification et suivi des congés
          </p>
        </div>
        <Button
          onClick={openCreate}
          style={{ backgroundColor: "#0f1e35" }}
          className="gap-2 text-white"
        >
          <Plus size={15} />
          Nouvelle Demande
        </Button>
      </div>

      {/* ── Stat Cards ─────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            icon: Clock,
            value: enAttente,
            label: "En Attente",
            delta: "À valider",
            color: "#d97706",
            bg: "#fef3c7",
            deltaColor: "#d97706",
          },
          {
            icon: Palmtree,
            value: enCours,
            label: "En Cours",
            delta: "Agents absents",
            color: "#2563eb",
            bg: "#dbeafe",
            deltaColor: "#2563eb",
          },
          {
            icon: CheckCircle2,
            value: termines,
            label: "Terminés",
            delta: "Congés clôturés",
            color: "#16a34a",
            bg: "#dcfce7",
            deltaColor: "#16a34a",
          },
          {
            icon: BarChart3,
            value: conges.length,
            label: "Total Demandes",
            delta: "Toutes demandes",
            color: "#0f1e35",
            bg: "#e8edf3",
            deltaColor: "#6b7280",
          },
        ].map((stat) => (
          <Card
            key={stat.label}
            className="border-gray-100 hover:shadow-md transition-all
                       duration-200 hover:-translate-y-0.5 overflow-hidden
                       relative"
          >
            <div
              className="absolute bottom-0 left-0 right-0 h-0.5"
              style={{ backgroundColor: stat.color }}
            />
            <CardContent className="p-4">
              <div
                className="w-9 h-9 rounded-lg flex items-center
                           justify-center mb-3"
                style={{ backgroundColor: stat.bg }}
              >
                <stat.icon size={18} style={{ color: stat.color }} />
              </div>
              <p
                className="text-2xl font-bold text-gray-900"
                style={{ fontFamily: "Playfair Display, serif" }}
              >
                {stat.value}
              </p>
              <p
                className="text-xs text-gray-500 uppercase
                            tracking-wide mt-1"
              >
                {stat.label}
              </p>
              <p
                className="text-xs mt-1.5 font-medium"
                style={{ color: stat.deltaColor }}
              >
                {stat.delta}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ── Alerte en attente ──────────────────────────────── */}
      {enAttente > 0 && (
        <div
          className="flex items-center gap-3 p-4 rounded-xl border-l-4"
          style={{
            backgroundColor: "#fffbeb",
            borderLeftColor: "#d97706",
          }}
        >
          <Clock size={18} className="shrink-0" style={{ color: "#d97706" }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: "#92400e" }}>
              {enAttente} demande{enAttente > 1 ? "s" : ""} de congé en attente
              de validation.
            </p>
            <p className="text-xs mt-0.5" style={{ color: "#b45309" }}>
              Veuillez traiter ces demandes dans les meilleurs délais.
            </p>
          </div>
        </div>
      )}

      {/* ── Tableau ────────────────────────────────────────── */}
      <Card className="border-gray-100">
        {/* Filtres */}
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Type congé */}
            <Select
              value={filterType}
              onValueChange={(v) => setFilterType(v === "all" ? "" : v)}
            >
              <SelectTrigger className="h-9 w-44 bg-gray-50 border-gray-200">
                <SelectValue placeholder="Tous types" />
              </SelectTrigger>
              <SelectContent className="w-max bg-white">
                <SelectItem value="all">Tous types</SelectItem>
                {TYPES_CONGE.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Statut */}
            <Select
              value={filterStatut}
              onValueChange={(v) => setFilterStatut(v === "all" ? "" : v)}
            >
              <SelectTrigger className="h-9 w-44 bg-gray-50 border-gray-200">
                <SelectValue placeholder="Tous statuts" />
              </SelectTrigger>
              <SelectContent className="w-max bg-white">
                <SelectItem value="all">Tous statuts</SelectItem>
                <SelectItem value="en_attente">En attente</SelectItem>
                <SelectItem value="en_cours">En cours</SelectItem>
                <SelectItem value="termine">Terminé</SelectItem>
                <SelectItem value="refuse">Refusé</SelectItem>
              </SelectContent>
            </Select>

            {/* Recherche */}
            <div className="relative flex-1 max-w-64">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2
                           text-gray-400 pointer-events-none"
              />
              <Input
                value={search}
                onChange={(e) => updateSearch(e.target.value)}
                placeholder="Rechercher un agent..."
                className="pl-8 h-9 bg-gray-50 border-gray-200"
              />
            </div>

            {/* Reset */}
            {(search || filterType || filterStatut) && (
              <button
                onClick={() => {
                  setSearch("");
                  setFilterType("");
                  setFilterStatut("");
                }}
                className="text-xs text-gray-400 hover:text-gray-600
                           underline transition-colors"
              >
                Réinitialiser
              </button>
            )}

            <p className="text-xs text-gray-400 ml-auto">
              {filtered.length} résultat{filtered.length > 1 ? "s" : ""}
            </p>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="animate-spin text-gray-400" size={28} />
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr
                  style={{
                    backgroundColor: "#f9fafb",
                    borderBottom: "1px solid #f3f4f6",
                  }}
                >
                  {[
                    "Agent",
                    "Type",
                    "Du",
                    "Au",
                    "Durée",
                    "Statut",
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
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-12 text-center">
                      <Palmtree
                        size={28}
                        className="text-gray-300 mx-auto mb-2"
                      />
                      <p className="text-sm text-gray-400">
                        Aucun congé trouvé
                      </p>
                    </td>
                  </tr>
                ) : (
                  filtered.map((c) => {
                    const computedStat = getComputedStatut(c);
                    const statStyle =
                      STATUT_STYLE[computedStat] || STATUT_STYLE.termine;
                    const typeStyle = TYPE_STYLE[c.type_conge] || {
                      bg: "#f3f4f6",
                      color: "#6b7280",
                    };
                    const isAttente = computedStat === "en_attente";

                    return (
                      <tr
                        key={c._id}
                        className="hover:bg-gray-50 transition-colors"
                        style={{
                          borderBottom: "1px solid #f9fafb",
                          backgroundColor: isAttente
                            ? "rgba(254,243,199,0.3)"
                            : undefined,
                        }}
                      >
                        {/* Agent */}
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <div
                              className="w-8 h-8 rounded-full flex items-center
                                         justify-center text-white text-xs
                                         font-bold shrink-0"
                              style={{ backgroundColor: "#0f1e35" }}
                            >
                              {getInitials(
                                c.id_agent?.nom,
                                c.id_agent?.prenoms,
                              )}
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">
                                {c.id_agent?.nom} {c.id_agent?.prenoms}
                              </p>
                              <p
                                className="text-gray-400"
                                style={{
                                  fontFamily: "DM Mono, monospace",
                                  fontSize: "11px",
                                }}
                              >
                                {c.id_agent?.matricule}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Type */}
                        <td className="px-5 py-3">
                          <span
                            className="inline-flex items-center px-2.5 py-0.5
                                       rounded-full text-xs font-semibold"
                            style={{
                              backgroundColor: typeStyle.bg,
                              color: typeStyle.color,
                            }}
                          >
                            {c.type_conge}
                          </span>
                        </td>

                        {/* Du */}
                        <td
                          className="px-5 py-3 text-gray-600"
                          style={{
                            fontFamily: "DM Mono, monospace",
                            fontSize: "12px",
                          }}
                        >
                          {c.date_deb ? c.date_deb.substring(0, 10) : ""}
                        </td>

                        {/* Au */}
                        <td
                          className="px-5 py-3 text-gray-600"
                          style={{
                            fontFamily: "DM Mono, monospace",
                            fontSize: "12px",
                          }}
                        >
                          {c.date_fin ? c.date_fin.substring(0, 10) : ""}
                        </td>

                        {/* Durée */}
                        <td className="px-5 py-3">
                          <span
                            className="font-bold text-sm"
                            style={{ color: "#0f1e35" }}
                          >
                            {getDuree(c.date_deb, c.date_fin)}
                          </span>
                        </td>

                        {/* Solde avant
                        <td className="px-5 py-3 text-gray-500 text-xs">
                          {c.type_conge === "Annuel"
                            ? (() => {
                                const soldeAv =
                                  c.solde_avant !== undefined &&
                                  c.solde_avant !== null
                                    ? c.solde_avant
                                    : c.id_agent?.solde_conge !== undefined
                                      ? c.id_agent.solde_conge
                                      : 30;
                                const duration = getDureeNumerique(
                                  c.date_deb,
                                  c.date_fin,
                                );
                                return (
                                  <span>
                                    {soldeAv}j
                                    {computedStat === "en_cours" ||
                                    computedStat === "termine" ? (
                                      <span className="text-gray-400 font-normal">
                                        {" "}
                                        → {soldeAv - duration}j
                                      </span>
                                    ) : (
                                      <span className="text-amber-600 font-normal">
                                        {" "}
                                        (attente: {soldeAv - duration}j)
                                      </span>
                                    )}
                                  </span>
                                );
                              })()
                            : "—"}
                        </td> */}

                        {/* Statut */}
                        <td className="px-5 py-3">
                          <span
                            className="inline-flex items-center px-2.5 py-0.5
                                       rounded-full text-xs font-semibold"
                            style={{
                              backgroundColor: statStyle.bg,
                              color: statStyle.color,
                            }}
                          >
                            {statStyle.label}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-1">
                            {/* Valider si en attente */}
                            {isAttente && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 hover:bg-green-50
                                             hover:text-green-600"
                                  title="Valider"
                                  onClick={() => handleValider(c._id)}
                                >
                                  <CheckCircle2 size={13} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 hover:bg-red-50
                                             hover:text-red-600"
                                  title="Refuser"
                                  onClick={() => handleRefuser(c._id)}
                                >
                                  <XCircle size={13} />
                                </Button>
                              </>
                            )}

                            {/* Modifier */}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 hover:bg-amber-50
                                         hover:text-amber-600"
                              title="Modifier"
                              onClick={() => openEdit(c)}
                            >
                              <Pencil size={13} />
                            </Button>

                            {/* Supprimer */}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 hover:bg-red-50
                                         text-red-400 hover:text-red-600"
                              title="Supprimer"
                              onClick={() => setDeleteId(c._id)}
                            >
                              <Trash2 size={13} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}

          {/* Footer */}
          <div
            className="px-5 py-3 flex items-center justify-between"
            style={{ borderTop: "1px solid #f3f4f6" }}
          >
            <p className="text-xs text-gray-400">
              {filtered.length} congé{filtered.length > 1 ? "s" : ""}
              {search && ` pour "${search}"`}
            </p>
            <div className="flex items-center gap-4">
              {[
                { label: "En attente", value: enAttente, color: "#d97706" },
                { label: "En cours", value: enCours, color: "#2563eb" },
                { label: "Terminés", value: termines, color: "#16a34a" },
              ].map((s) => (
                <span
                  key={s.label}
                  className="flex items-center gap-1.5 text-xs text-gray-500"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  {s.label} : {s.value}
                </span>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Modal Création / Édition ────────────────────────── */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md bg-gray-50">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "Playfair Display, serif" }}>
              {editing ? "Modifier le Congé" : "Nouvelle Demande de Congé"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Agent */}
            <div className="space-y-1.5 mb-3">
              <Label>
                Agent <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  value={agentSearch}
                  onChange={(e) => setAgentSearch(e.target.value)}
                  placeholder="Taper le nom ou matricule..."
                  className="h-10"
                />
                {agentSearch && filteredAgents.length > 0 && (
                  <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-md mt-1 shadow-lg z-50 max-h-48 overflow-y-auto">
                    {filteredAgents.map((a) => (
                      <div
                        key={a._id}
                        onClick={() =>
                          selectAgent(String(a._id), `${a.nom} ${a.prenoms}`)
                        }
                        className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm border-b border-gray-100 last:border-b-0"
                      >
                        <p className="font-medium">
                          {a.nom} {a.prenoms}
                        </p>
                        <p className="text-xs text-gray-500">{a.matricule}</p>
                      </div>
                    ))}
                  </div>
                )}
                {agentSearch && filteredAgents.length === 0 && (
                  <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-md mt-1 shadow-lg z-50 px-3 py-2 text-sm text-gray-500">
                    Aucun agent trouvé
                  </div>
                )}
              </div>
              {selectedAgentObj && (
                <>
                  <div className="grid grid-cols-3 gap-2 p-2.5 bg-blue-50/50 rounded-lg border border-blue-100/50 mt-2">
                    <div>
                      <p className="text-[10px] text-blue-500 uppercase font-semibold">
                        Total Accordé
                      </p>
                      <p className="text-xs font-bold text-gray-700 mt-0.5">
                        {getTotalAccorde(selectedAgentObj)} j
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-blue-500 uppercase font-semibold">
                        Congés Pris
                      </p>
                      <p className="text-xs font-bold text-red-600 mt-0.5">
                        {selectedAgentObj.conge_pris || 0} j
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-blue-500 uppercase font-semibold">
                        Solde Restant
                      </p>
                      <p className="text-xs font-bold text-green-600 mt-0.5">
                        {getRenewedSolde(selectedAgentObj)} j
                      </p>
                    </div>
                  </div>
                  <p className="text-[10px] text-gray-500 mt-2">
                    Chaque nouvelle année civile, le solde restant augmente de
                    30 jours.
                  </p>
                </>
              )}
            </div>

            {/* Type */}
            <div className="space-y-1.5">
              <Label>
                Type de congé <span className="text-red-500">*</span>
              </Label>
              <Select
                value={form.type_conge}
                onValueChange={(v) => setForm((f) => ({ ...f, type_conge: v }))}
              >
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Choisir un type..." />
                </SelectTrigger>
                <SelectContent className="bg-white w-max">
                  {TYPES_CONGE.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>
                  Date début <span className="text-red-500">*</span>
                </Label>
                <Input
                  type="date"
                  value={form.date_deb}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, date_deb: e.target.value }))
                  }
                  className="h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label>
                  Date fin <span className="text-red-500">*</span>
                </Label>
                <Input
                  type="date"
                  value={form.date_fin}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, date_fin: e.target.value }))
                  }
                  className="h-10"
                />
              </div>
            </div>

            {/* Durée calculée */}
            {form.date_deb && form.date_fin && (
              <div
                className="flex items-center justify-between p-3 rounded-lg"
                style={{ backgroundColor: "#f0f4f9" }}
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500">
                    Durée calculée :
                  </span>
                  <span
                    className="text-sm font-bold"
                    style={{ color: "#0f1e35" }}
                  >
                    {getDuree(form.date_deb, form.date_fin)}
                  </span>
                </div>
                {selectedAgentObj &&
                  form.type_conge === "Annuel" &&
                  (() => {
                    const duration =
                      Math.ceil(
                        (new Date(form.date_fin) - new Date(form.date_deb)) /
                          (1000 * 60 * 60 * 24),
                      ) + 1;
                    const available =
                      selectedAgentObj.solde_conge !== undefined
                        ? selectedAgentObj.solde_conge
                        : 30;
                    if (duration > available) {
                      return (
                        <span className="text-xs text-red-600 font-bold animate-pulse">
                          Dépasse le solde ({available}j) !
                        </span>
                      );
                    }
                    return null;
                  })()}
              </div>
            )}

            {/* Motif */}
            <div className="space-y-1.5">
              <Label>Motif / Observations</Label>
              <Input
                value={form.motif}
                onChange={(e) =>
                  setForm((f) => ({ ...f, motif: e.target.value }))
                }
                placeholder="Informations complémentaires..."
                className="h-10"
              />
            </div>

            {/* Aperçu type */}
            {form.type_conge && (
              <div
                className="flex items-center gap-2 p-3 rounded-lg"
                style={{ backgroundColor: "#f9fafb" }}
              >
                <span className="text-xs text-gray-500">Type :</span>
                <span
                  className="inline-flex items-center px-2.5 py-0.5
                             rounded-full text-xs font-semibold"
                  style={{
                    backgroundColor: (
                      TYPE_STYLE[form.type_conge] || { bg: "#f3f4f6" }
                    ).bg,
                    color: (TYPE_STYLE[form.type_conge] || { color: "#6b7280" })
                      .color,
                  }}
                >
                  {form.type_conge}
                </span>
                <span className="text-xs text-gray-400 ml-auto">
                  Statut : En attente après soumission
                </span>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setOpen(false);
                setAgentSearch("");
              }}
            >
              Annuler
            </Button>
            <Button
              onClick={handleSave}
              style={{ backgroundColor: "#0f1e35" }}
              className="text-white"
            >
              {editing ? "Mettre à jour" : "Soumettre"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Alert Suppression ───────────────────────────────── */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer cette demande de congé ?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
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
