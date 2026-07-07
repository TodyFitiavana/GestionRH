import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { absenceService } from "../services/referentielService";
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
  AlertTriangle,
  CalendarOff,
  CheckCircle2,
  Stethoscope,
  BarChart3,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";

// ── Config statuts ────────────────────────────────────────────
const STATUT_STYLE = {
  "Non justifiée": {
    bg: "#fee2e2",
    color: "#dc2626",
    label: "⚠️ Non justifiée",
  },
  Justifiée: { bg: "#dcfce7", color: "#16a34a", label: "✓ Justifiée" },
  Maladie: { bg: "#dbeafe", color: "#1d4ed8", label: "🏥 Maladie" },
  Familiale: { bg: "#fef3c7", color: "#d97706", label: "👨‍👩‍👧 Familiale" },
  Autre: { bg: "#f3f4f6", color: "#6b7280", label: "Autre" },
};

const CAUSES = ["Non justifiée", "Maladie", "Familiale", "Autre"];

const emptyForm = {
  id_agent: "",
  cause: "",
  nombre_jours: "",
  date: "",
  justificatif: "",
};

const getInitials = (nom = "", prenoms = "") =>
  `${nom[0] || ""}${prenoms[0] || ""}`.toUpperCase();

export default function Absences() {
  const [absences, setAbsences] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [filterCause, setFilterCause] = useState("");
  const [filterMois, setFilterMois] = useState("");
  const [open, setOpen] = useState(false);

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
  const [deleteId, setDeleteId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [agentSearch, setAgentSearch] = useState("");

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
      const [abRes, agRes] = await Promise.all([
        absenceService.getAll(),
        agentService.getAll({ limit: 1000 }),
      ]);
      setAbsences(abRes.data.data);
      setAgents(agRes.data.data);
    } catch {
      toast.error("Erreur lors du chargement des absences");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ── Stats ─────────────────────────────────────────────────
  const nonJustifiees = absences.filter(
    (a) => a.cause === "Non justifiée",
  ).length;
  const justifiees = absences.filter((a) => a.cause !== "Non justifiée").length;
  const maladies = absences.filter((a) => a.cause === "Maladie").length;
  const moyJours = absences.length
    ? (
        absences.reduce((acc, a) => acc + (a.nombre_jours || 0), 0) /
        absences.length
      ).toFixed(1)
    : 0;

  // ── Filtrage ──────────────────────────────────────────────
  const filtered = absences.filter((a) => {
    const nomAgent = a.id_agent?.nom || "";
    const prenomsAgent = a.id_agent?.prenoms || "";
    const matriculeAgent = a.id_agent?.matricule || "";
    const matchSearch = `${nomAgent} ${prenomsAgent} ${matriculeAgent}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchCause = filterCause ? a.cause === filterCause : true;
    const matchMois = filterMois ? a.date?.startsWith(filterMois) : true;
    return matchSearch && matchCause && matchMois;
  });

  // ── Ouvrir création ───────────────────────────────────────
  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setAgentSearch("");
    setOpen(true);
  };

  // ── Ouvrir édition ────────────────────────────────────────
  const openEdit = (a) => {
    setEditing(a._id);
    setForm({
      id_agent: String(a.id_agent?._id || a.id_agent),
      cause: a.cause,
      nombre_jours: String(a.nombre_jours || 1),
      date: a.date ? a.date.substring(0, 10) : "",
      justificatif: a.justificatif || "",
    });
    const agentName =
      `${a.id_agent?.nom || ""} ${a.id_agent?.prenoms || ""}`.trim();
    setAgentSearch(agentName);
    setOpen(true);
  };

  // ── Sauvegarder ───────────────────────────────────────────
  const handleSave = async () => {
    if (!form.id_agent || !form.cause || !form.date) {
      toast.error("Agent, cause et date sont obligatoires");
      return;
    }

    try {
      const payload = {
        ...form,
        nombre_jours: Number(form.nombre_jours || 1),
      };

      if (editing) {
        await absenceService.update(editing, payload);
        toast.success("Absence mise à jour");
      } else {
        await absenceService.create(payload);
        toast.success("Absence enregistrée");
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
      await absenceService.remove(deleteId);
      toast.success("Absence supprimée");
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
            style={{ fontFamily: "Playfair Display, serif" }}
          >
            Gestion des Absences
          </h2> */}
          <p className="text-sm text-gray-500 mt-0.5">
            Suivi et justification des absences
          </p>
        </div>
        <Button
          onClick={openCreate}
          style={{ backgroundColor: "#0f1e35" }}
          className="gap-2 text-white"
        >
          <Plus size={15} />
          Enregistrer Absence
        </Button>
      </div>

      {/* ── Stat Cards ─────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            icon: AlertTriangle,
            value: nonJustifiees,
            label: "Non Justifiées",
            delta: "À traiter",
            color: "#dc2626",
            bg: "#fee2e2",
            deltaColor: "#dc2626",
          },
          {
            icon: CheckCircle2,
            value: justifiees,
            label: "Justifiées",
            delta: "Traitées",
            color: "#16a34a",
            bg: "#dcfce7",
            deltaColor: "#16a34a",
          },
          {
            icon: Stethoscope,
            value: maladies,
            label: "Maladie",
            delta: "Avec certificat",
            color: "#2563eb",
            bg: "#dbeafe",
            deltaColor: "#2563eb",
          },
          {
            icon: BarChart3,
            value: `${moyJours}j`,
            label: "Moy. / Absence",
            delta: "Jours par absence",
            color: "#d97706",
            bg: "#fef3c7",
            deltaColor: "#d97706",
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

      {/* ── Alerte non justifiées ──────────────────────────── */}
      {nonJustifiees > 0 && (
        <div
          className="flex items-center gap-3 p-4 rounded-xl border-l-4"
          style={{
            backgroundColor: "#fff5f5",
            borderLeftColor: "#dc2626",
          }}
        >
          <AlertTriangle size={18} className="text-red-500 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-red-700">
              {nonJustifiees} absence{nonJustifiees > 1 ? "s" : ""} non
              justifiée{nonJustifiees > 1 ? "s" : ""} nécessitent une action
              immédiate.
            </p>
            <p className="text-xs text-red-500 mt-0.5">
              Veuillez contacter les agents concernés ou saisir les
              justificatifs.
            </p>
          </div>
        </div>
      )}

      {/* ── Tableau ────────────────────────────────────────── */}
      <Card className="border-gray-100">
        {/* Filtres */}
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Filtre cause */}
            <Select
              value={filterCause}
              onValueChange={(v) => setFilterCause(v === "all" ? "" : v)}
            >
              <SelectTrigger className="h-9 w-48 bg-gray-50 border-gray-200">
                <SelectValue placeholder="Tous types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous types</SelectItem>
                {CAUSES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Filtre mois */}
            <Input
              type="month"
              value={filterMois}
              onChange={(e) => setFilterMois(e.target.value)}
              className="h-9 w-44 bg-gray-50 border-gray-200"
            />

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
            {(search || filterCause || filterMois) && (
              <button
                onClick={() => {
                  setSearch("");
                  setFilterCause("");
                  setFilterMois("");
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
                    "Matricule",
                    "Date",
                    "Nb Jours",
                    "Motif",
                    "Justificatif",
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
                      <CalendarOff
                        size={28}
                        className="text-gray-300 mx-auto mb-2"
                      />
                      <p className="text-sm text-gray-400">
                        Aucune absence trouvée
                      </p>
                    </td>
                  </tr>
                ) : (
                  filtered.map((a) => {
                    const style =
                      STATUT_STYLE[a.cause] || STATUT_STYLE["Autre"];
                    const isNJ = a.cause === "Non justifiée";
                    return (
                      <tr
                        key={a._id}
                        className="hover:bg-gray-50 transition-colors"
                        style={{
                          borderBottom: "1px solid #f9fafb",
                          backgroundColor: isNJ
                            ? "rgba(254,226,226,0.2)"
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
                              style={{
                                backgroundColor: isNJ ? "#dc2626" : "#0f1e35",
                              }}
                            >
                              {getInitials(
                                a.id_agent?.nom,
                                a.id_agent?.prenoms,
                              )}
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">
                                {a.id_agent?.nom} {a.id_agent?.prenoms}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Matricule */}
                        <td
                          className="px-5 py-3 text-gray-400"
                          style={{
                            fontFamily: "DM Mono, monospace",
                            fontSize: "12px",
                          }}
                        >
                          {a.id_agent?.matricule}
                        </td>

                        {/* Date */}
                        <td
                          className="px-5 py-3 text-gray-600"
                          style={{
                            fontFamily: "DM Mono, monospace",
                            fontSize: "12px",
                          }}
                        >
                          {a.date ? a.date.substring(0, 10) : ""}
                        </td>

                        {/* Nb jours */}
                        <td className="px-5 py-3">
                          <span
                            className="font-bold text-sm"
                            style={{ color: isNJ ? "#dc2626" : "#0f1e35" }}
                          >
                            {a.nombre_jours}j
                          </span>
                        </td>

                        {/* Motif */}
                        <td className="px-5 py-3 text-gray-600 text-xs">
                          {a.cause}
                        </td>

                        {/* Justificatif */}
                        <td className="px-5 py-3">
                          {a.justificatif ? (
                            <span
                              className="inline-flex items-center px-2 py-0.5
                                         rounded text-xs font-medium"
                              style={{
                                backgroundColor: "#dcfce7",
                                color: "#16a34a",
                              }}
                            >
                              📎 {a.justificatif}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-300 italic">
                              Aucun
                            </span>
                          )}
                        </td>

                        {/* Statut */}
                        <td className="px-5 py-3">
                          <span
                            className="inline-flex items-center px-2.5 py-0.5
                                       rounded-full text-xs font-semibold"
                            style={{
                              backgroundColor: style.bg,
                              color: style.color,
                            }}
                          >
                            {style.label}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 hover:bg-amber-50
                                         hover:text-amber-600"
                              onClick={() => openEdit(a)}
                              title="Modifier"
                            >
                              <Pencil size={13} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 hover:bg-red-50
                                         text-red-400 hover:text-red-600"
                              onClick={() => setDeleteId(a._id)}
                              title="Supprimer"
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

          <div
            className="px-5 py-3 flex items-center justify-between"
            style={{ borderTop: "1px solid #f3f4f6" }}
          >
            <p className="text-xs text-gray-400">
              {filtered.length} absence{filtered.length > 1 ? "s" : ""}
              {search && ` pour "${search}"`}
            </p>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 text-xs text-gray-500">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: "#dc2626" }}
                />
                Non justifiée : {nonJustifiees}
              </span>
              <span className="flex items-center gap-1.5 text-xs text-gray-500">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: "#16a34a" }}
                />
                Justifiée : {justifiees}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Modal Création / Édition ────────────────────────── */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md bg-gray-50">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "Playfair Display, serif" }}>
              {editing ? "Modifier l'Absence" : "Enregistrer une Absence"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Agent */}
            <div className="space-y-1.5 mb-17">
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
                  <div className="absolute top-full left-0 bg-white right-0 border border-gray-200 rounded-md mt-1 shadow-lg z-50 max-h-48 overflow-y-auto">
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
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Cause */}
              <div className="space-y-1.5">
                <Label>
                  Cause <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={form.cause}
                  onValueChange={(v) => setForm((f) => ({ ...f, cause: v }))}
                >
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Cause..." />
                  </SelectTrigger>
                  <SelectContent className="bg-white w-max">
                    {CAUSES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Nb jours */}
              <div className="space-y-1.5">
                <Label>Nombre de jours</Label>
                <Input
                  type="number"
                  min="1"
                  value={form.nombre_jours}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, nombre_jours: e.target.value }))
                  }
                  className="h-10"
                  placeholder="1"
                />
              </div>
            </div>

            {/* Date */}
            <div className="space-y-1.5">
              <Label>
                Date <span className="text-red-500">*</span>
              </Label>
              <Input
                type="date"
                value={form.date}
                onChange={(e) =>
                  setForm((f) => ({ ...f, date: e.target.value }))
                }
                className="h-10"
              />
            </div>

            {/* Justificatif */}
            <div className="space-y-1.5">
              <Label>Justificatif</Label>
              <Input
                value={form.justificatif}
                onChange={(e) =>
                  setForm((f) => ({ ...f, justificatif: e.target.value }))
                }
                placeholder="Ex: Certificat médical, ordonnance..."
                className="h-10"
              />
            </div>

            {/* Aperçu statut */}
            {form.cause && (
              <div
                className="flex items-center gap-2 p-3 rounded-lg"
                style={{ backgroundColor: "#f9fafb" }}
              >
                <span className="text-xs text-gray-500">Statut :</span>
                <span
                  className="inline-flex items-center px-2.5 py-0.5
                             rounded-full text-xs font-semibold"
                  style={{
                    backgroundColor: (
                      STATUT_STYLE[form.cause] || STATUT_STYLE["Autre"]
                    ).bg,
                    color: (STATUT_STYLE[form.cause] || STATUT_STYLE["Autre"])
                      .color,
                  }}
                >
                  {(STATUT_STYLE[form.cause] || STATUT_STYLE["Autre"]).label}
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
              {editing ? "Mettre à jour" : "Enregistrer"}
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
              Êtes-vous sûr de vouloir supprimer cette absence ?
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
