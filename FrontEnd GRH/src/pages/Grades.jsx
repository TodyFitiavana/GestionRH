import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { gradeService, echelonService } from "../services/referentielService";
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
import { Search, Plus, Pencil, Trash2, Medal, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

const GRADE_STYLE = {
  1: { bg: "#dbeafe", color: "#1d4ed8", light: "#eff6ff", icon: "I" },
  2: { bg: "#dcfce7", color: "#16a34a", light: "#f0fdf4", icon: "II" },
  3: { bg: "#fef3c7", color: "#d97706", light: "#fffbeb", icon: "III" },
  4: { bg: "#ede9fe", color: "#7c3aed", light: "#f5f3ff", icon: "HC" },
  5: { bg: "#f3f4f6", color: "#6b7280", light: "#f9fafb", icon: "STO" },
};
const DEFAULT_STYLE = {
  bg: "#f3f4f6",
  color: "#6b7280",
  light: "#f9fafb",
  icon: "?",
};

const getGradeBadgeText = (nom_grade) => {
  switch (nom_grade) {
    case "STO":
      return "STO";
    case "Grade I":
      return "CLASS I";
    case "Grade II":
      return "CLASS II";
    case "Grade III":
      return "PR";
    case "Hors Classe":
      return "EXP";
    default:
      return nom_grade.replace("Grade ", "CLASS ");
  }
};

const TABS = [{ id: "grades", label: "Grades & Échelons", icon: Medal }];

export default function Grades() {
  const [activeTab, setActiveTab] = useState("grades");
  const [grades, setGrades] = useState([]);
  const [echelons, setEchelons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [filterGrade, setFilterGrade] = useState(null);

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

  // ── Modal grade ───────────────────────────────────────────
  const [gradeOpen, setGradeOpen] = useState(false);
  const [gradeEditing, setGradeEditing] = useState(null);
  const [gradeForm, setGradeForm] = useState({ nom_grade: "", ordre: "" });
  const [gradeDeleteId, setGradeDeleteId] = useState(null);
  const [gradeSaving, setGradeSaving] = useState(false);

  // ── Modal échelon ─────────────────────────────────────────
  const [echelonOpen, setEchelonOpen] = useState(false);
  const [echelonEditing, setEchelonEditing] = useState(null);
  const [echelonForm, setEchelonForm] = useState({
    id_grade: "",
    echelon: "",
    anciennete: "",
    indice: "",
  });
  const [echelonDeleteId, setEchelonDeleteId] = useState(null);
  const [echelonSaving, setEchelonSaving] = useState(false);

  // ── Charger ───────────────────────────────────────────────
  const loadAll = async () => {
    setLoading(true);
    try {
      const [g, e] = await Promise.all([
        gradeService.getAll(),
        echelonService.getAll(),
      ]);
      setGrades(g.data.data);
      setEchelons(e.data.data);
    } catch {
      toast.error("Erreur lors du chargement");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // ── Helpers ───────────────────────────────────────────────
  const getStyle = (index) => GRADE_STYLE[index + 1] || DEFAULT_STYLE;
  const getStyleById = (id) => {
    const idx = grades.findIndex((g) => g._id === id);
    return getStyle(idx);
  };

  const filteredEchelons = echelons.filter((e) => {
    const grade = grades.find((g) => g._id === (e.id_grade?._id || e.id_grade));
    const matchSearch = grade?.nom_grade
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchGrade = filterGrade
      ? (e.id_grade?._id || e.id_grade) === filterGrade
      : true;
    return matchSearch && matchGrade;
  });

  // ── CRUD Grade ────────────────────────────────────────────
  const openCreateGrade = () => {
    setGradeEditing(null);
    setGradeForm({ nom_grade: "", ordre: "" });
    setGradeOpen(true);
  };
  const openEditGrade = (g) => {
    setGradeEditing(g._id);
    setGradeForm({ nom_grade: g.nom_grade, ordre: String(g.ordre || "") });
    setGradeOpen(true);
  };
  const handleSaveGrade = async () => {
    if (!gradeForm.nom_grade.trim()) {
      toast.error("Le nom est obligatoire");
      return;
    }

    const payload = {
      nom_grade: gradeForm.nom_grade.trim(),
      ordre: gradeForm.ordre ? Number(gradeForm.ordre) : 0,
    };

    setGradeSaving(true);
    try {
      if (gradeEditing) {
        await gradeService.update(gradeEditing, payload);
        toast.success("Grade mis à jour");
      } else {
        await gradeService.create(payload);
        toast.success("Grade créé");
      }
      setGradeOpen(false);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
    } finally {
      setGradeSaving(false);
    }
  };
  const handleDeleteGrade = async () => {
    try {
      await gradeService.remove(gradeDeleteId);
      toast.success("Grade supprimé");
      setGradeDeleteId(null);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
    }
  };

  // ── CRUD Échelon ──────────────────────────────────────────
  const openCreateEchelon = (id_grade = "") => {
    setEchelonEditing(null);
    setEchelonForm({
      id_grade: id_grade || "",
      echelon: "",
      anciennete: "",
      indice: "",
    });
    setEchelonOpen(true);
  };
  const openEditEchelon = (e) => {
    setEchelonEditing(e._id);
    setEchelonForm({
      id_grade: e.id_grade?._id || e.id_grade || "",
      echelon: e.echelon != null ? String(e.echelon) : "",
      anciennete: String(e.anciennete),
      indice: String(e.indice),
    });
    setEchelonOpen(true);
  };
  const handleSaveEchelon = async () => {
    if (!echelonForm.id_grade) {
      toast.error("Le grade est obligatoire");
      return;
    }

    const payload = {
      id_grade: echelonForm.id_grade,
      anciennete:
        echelonForm.anciennete && echelonForm.anciennete.trim() !== ""
          ? Number(echelonForm.anciennete)
          : 0,
      indice:
        echelonForm.indice && echelonForm.indice.trim() !== ""
          ? Number(echelonForm.indice)
          : 0,
    };

    if (echelonForm.echelon && echelonForm.echelon.trim() !== "") {
      payload.echelon = Number(echelonForm.echelon);
    }

    setEchelonSaving(true);
    try {
      if (echelonEditing) {
        await echelonService.update(echelonEditing, payload);
        toast.success("Échelon mis à jour");
      } else {
        await echelonService.create(payload);
        toast.success("Échelon créé");
      }
      setEchelonOpen(false);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
    } finally {
      setEchelonSaving(false);
    }
  };
  const handleDeleteEchelon = async () => {
    try {
      await echelonService.remove(echelonDeleteId);
      toast.success("Échelon supprimé");
      setEchelonDeleteId(null);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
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
            Grades
          </h2> */}
          <p className="text-sm text-gray-500 mt-0.5">
            Grille indiciaire et classification du personnel
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === "grades" && (
            <>
              <Button
                variant="outline"
                className="gap-2 h-9 text-sm"
                onClick={() => openCreateEchelon()}
              >
                <Plus size={14} /> Nouvel Échelon
              </Button>
              <Button
                onClick={openCreateGrade}
                style={{ backgroundColor: "#0f1e35" }}
                className="gap-2 text-white"
              >
                <Plus size={15} /> Nouveau Grade
              </Button>
            </>
          )}
        </div>
      </div>

      {/* ── Tabs ───────────────────────────────────────────── */}
      <div className="flex border-b border-gray-200" style={{ gap: "4px" }}>
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className="flex items-center gap-2 px-5 py-3 text-sm
                             font-semibold transition-colors border-b-2 -mb-px"
            style={
              activeTab === tab.id
                ? { borderColor: "#c8972a", color: "#0f1e35" }
                : { borderColor: "transparent", color: "#9ca3af" }
            }
          >
            <tab.icon size={15} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Tab Grades ─────────────────────────────────────── */}
      {activeTab === "grades" && (
        <>
          {/* Cards grades */}
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-36 bg-gray-100 rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {grades.map((g, index) => {
                const style = getStyle(index);
                const nbEch = echelons.filter(
                  (e) => (e.id_grade?._id || e.id_grade) === g._id,
                ).length;
                const isSelected = filterGrade === g._id;
                return (
                  <Card
                    key={g._id}
                    className="border-gray-100 hover:shadow-md transition-all
                                   duration-200 hover:-translate-y-0.5 overflow-hidden cursor-pointer"
                    style={{
                      borderColor: isSelected ? style.color : undefined,
                      backgroundColor: isSelected ? style.light : undefined,
                    }}
                    onClick={() => setFilterGrade(isSelected ? null : g._id)}
                  >
                    <div
                      className="h-1"
                      style={{ backgroundColor: style.color }}
                    />
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div
                          className="text-xs uppercase tracking-wide font-semibold"
                          style={{ color: style.color }}
                        >
                          {getGradeBadgeText(g.nom_grade)}
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditGrade(g);
                            }}
                            className="w-6 h-6 rounded flex items-center justify-center
                                             text-gray-400 hover:text-blue-600 hover:bg-blue-50"
                          >
                            <Pencil size={11} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setGradeDeleteId(g._id);
                            }}
                            className="w-6 h-6 rounded flex items-center justify-center
                                             text-gray-400 hover:text-red-500 hover:bg-red-50"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </div>
                      <p
                        className="font-bold text-gray-900 text-sm mb-2"
                        style={{ fontFamily: "Playfair Display, serif" }}
                      >
                        {g.nom_grade}
                      </p>
                      {g.nom_grade === "STO" && (
                        <span
                          className="inline-flex items-center px-2 py-0.5 rounded-full
                                         text-xs font-semibold mb-2"
                          style={{
                            backgroundColor: "#f3f4f6",
                            color: "#6b7280",
                          }}
                        >
                          Stagiaire
                        </span>
                      )}
                      <div className="flex items-center justify-between">
                        <div>
                          <p
                            className="text-lg font-bold"
                            style={{
                              color: style.color,
                              fontFamily: "Playfair Display, serif",
                            }}
                          >
                            {nbEch}
                          </p>
                          <p className="text-xs text-gray-400">échelons</p>
                        </div>
                      </div>
                      <div
                        className="mt-2 h-1 rounded-full"
                        style={{ backgroundColor: style.bg }}
                      >
                        <div
                          className="h-1 rounded-full"
                          style={{
                            width: `${Math.min((nbEch / 6) * 100, 100)}%`,
                            backgroundColor: style.color,
                          }}
                        />
                      </div>
                      {isSelected && (
                        <p
                          className="text-xs mt-1.5 font-semibold text-center"
                          style={{ color: style.color }}
                        >
                          ● Filtré
                        </p>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Tableau échelons */}
          <Card className="border-gray-100">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <p
                    className="font-semibold text-gray-900 text-sm"
                    style={{ fontFamily: "Playfair Display, serif" }}
                  >
                    Tableau des Échelons
                    {filterGrade && (
                      <span
                        className="ml-2 text-xs font-normal px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: getStyleById(filterGrade).bg,
                          color: getStyleById(filterGrade).color,
                        }}
                      >
                        {grades.find((g) => g._id === filterGrade)?.nom_grade}
                        <button
                          onClick={() => setFilterGrade(null)}
                          className="ml-1.5"
                        >
                          ✕
                        </button>
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {filteredEchelons.length} échelon
                    {filteredEchelons.length > 1 ? "s" : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="relative w-56">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2
                                                  text-gray-400 pointer-events-none"
                    />
                    <Input
                      value={search}
                      onChange={(e) => updateSearch(e.target.value)}
                      placeholder="Rechercher..."
                      className="pl-8 h-9 bg-gray-50 border-gray-200"
                    />
                  </div>
                  <Button
                    onClick={() => openCreateEchelon(filterGrade || "")}
                    variant="outline"
                    className="gap-1.5 h-9 text-xs"
                  >
                    <Plus size={13} /> Ajouter
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="h-40 animate-pulse bg-gray-50" />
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
                        "Grade",
                        "Échelon",
                        "Ancienneté",
                        "Indice",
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
                    {grades
                      .filter((g) =>
                        filterGrade ? g._id === filterGrade : true,
                      )
                      .map((g, gIdx) => {
                        const style = getStyle(gIdx);
                        const rows = filteredEchelons
                          .filter(
                            (e) => (e.id_grade?._id || e.id_grade) === g._id,
                          )
                          .sort((a, b) => {
                            const aEch =
                              a.echelon != null ? a.echelon : Number.MAX_VALUE;
                            const bEch =
                              b.echelon != null ? b.echelon : Number.MAX_VALUE;
                            return aEch - bEch;
                          });
                        if (rows.length === 0) return null;
                        return rows.map((e, idx) => (
                          <tr
                            key={e._id}
                            className="hover:bg-gray-50 transition-colors"
                            style={{ borderBottom: "1px solid #f9fafb" }}
                          >
                            <td className="px-5 py-3">
                              {idx === 0 ? (
                                <div className="flex items-center gap-2">
                                  <div
                                    className="text-xs uppercase tracking-wide font-semibold"
                                    style={{ color: style.color }}
                                  >
                                    {getGradeBadgeText(g.nom_grade)}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-gray-200 pl-9 text-xs">
                                  ↳
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-3">
                              <div
                                className="inline-flex items-center justify-center
                                              w-8 h-8 rounded-full font-bold text-sm"
                                style={{
                                  backgroundColor: style.bg,
                                  color: style.color,
                                }}
                              >
                                {e.echelon}
                              </div>
                            </td>
                            <td className="px-5 py-3">
                              <span
                                className="inline-flex items-center px-2.5 py-0.5
                                               rounded-full text-xs font-semibold"
                                style={{
                                  backgroundColor: "#f3f4f6",
                                  color: "#374151",
                                }}
                              >
                                {e.anciennete === 0
                                  ? "Dès recrutement"
                                  : `${e.anciennete} an${e.anciennete > 1 ? "s" : ""}`}
                              </span>
                            </td>
                            <td className="px-5 py-3">
                              <span
                                className="font-bold"
                                style={{
                                  color: style.color,
                                  fontFamily: "DM Mono, monospace",
                                }}
                              >
                                {e.indice}
                              </span>
                            </td>
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 hover:bg-amber-50 hover:text-amber-600"
                                  onClick={() => openEditEchelon(e)}
                                >
                                  <Pencil size={13} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 hover:bg-red-50 text-red-400 hover:text-red-600"
                                  onClick={() => setEchelonDeleteId(e._id)}
                                >
                                  <Trash2 size={13} />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ));
                      })}
                  </tbody>
                </table>
              )}
              <div
                className="px-5 py-3"
                style={{ borderTop: "1px solid #f3f4f6" }}
              >
                <p className="text-xs text-gray-400">
                  {filteredEchelons.length} échelon
                  {filteredEchelons.length > 1 ? "s" : ""} au total
                </p>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* ── Modals Grade ───────────────────────────────────── */}
      <Dialog open={gradeOpen} onOpenChange={setGradeOpen}>
        <DialogContent className="max-w-sm bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "Playfair Display, serif" }}>
              {gradeEditing ? "Modifier le Grade" : "Nouveau Grade"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>
                Nom du grade <span className="text-red-500">*</span>
              </Label>
              <Input
                value={gradeForm.nom_grade}
                onChange={(e) =>
                  setGradeForm((f) => ({ ...f, nom_grade: e.target.value }))
                }
                placeholder="Ex: Grade IV, STO..."
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Ordre de classement</Label>
              <Input
                type="number"
                min="0"
                value={gradeForm.ordre}
                onChange={(e) =>
                  setGradeForm((f) => ({ ...f, ordre: e.target.value }))
                }
                placeholder="0"
                className="h-10"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGradeOpen(false)}>
              Annuler
            </Button>
            <Button
              onClick={handleSaveGrade}
              disabled={gradeSaving}
              style={{ backgroundColor: "#0f1e35" }}
              className="text-white"
            >
              {gradeSaving ? (
                <>
                  <Loader2 size={14} className="animate-spin mr-2" />
                  ...
                </>
              ) : gradeEditing ? (
                "Mettre à jour"
              ) : (
                "Créer"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Modal Échelon ──────────────────────────────────── */}
      <Dialog open={echelonOpen} onOpenChange={setEchelonOpen}>
        <DialogContent className="max-w-sm bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "Playfair Display, serif" }}>
              {echelonEditing ? "Modifier l'Échelon" : "Nouvel Échelon"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2 space-y-1.5">
              <Label>
                Grade <span className="text-red-500">*</span>
              </Label>
              <div className="grid grid-cols-3 gap-2">
                {grades.map((g, idx) => {
                  const style = getStyle(idx);
                  const isSelected = echelonForm.id_grade === g._id;
                  return (
                    <button
                      key={g._id}
                      onClick={() =>
                        setEchelonForm((f) => ({ ...f, id_grade: g._id }))
                      }
                      className="flex items-center gap-1.5 p-2 rounded-xl border-2
                                       transition-all text-left text-xs"
                      style={{
                        borderColor: isSelected ? style.color : "#e5e7eb",
                        backgroundColor: isSelected ? style.bg : "#f9fafb",
                        color: isSelected ? style.color : "#6b7280",
                      }}
                    >
                      <span
                        className="inline-flex items-center justify-center
                                       w-6 h-6 rounded-full text-[10px] font-semibold"
                        style={{
                          backgroundColor: style.bg,
                          color: style.color,
                        }}
                      >
                        {getGradeBadgeText(g.nom_grade)}
                      </span>
                      <span className="font-medium">{g.nom_grade}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Échelon</Label>
              <Input
                type="number"
                min="1"
                max="20"
                value={echelonForm.echelon}
                onChange={(e) =>
                  setEchelonForm((f) => ({ ...f, echelon: e.target.value }))
                }
                className="h-10"
                placeholder="Laisser vide si non applicable"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Ancienneté (ans)</Label>
              <Input
                type="number"
                min="0"
                value={echelonForm.anciennete}
                onChange={(e) =>
                  setEchelonForm((f) => ({ ...f, anciennete: e.target.value }))
                }
                className="h-10"
                placeholder="0"
              />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Indice</Label>
              <Input
                type="number"
                min="0"
                value={echelonForm.indice}
                onChange={(e) =>
                  setEchelonForm((f) => ({ ...f, indice: e.target.value }))
                }
                className="h-10"
                placeholder="Ex: 350"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEchelonOpen(false)}>
              Annuler
            </Button>
            <Button
              onClick={handleSaveEchelon}
              disabled={echelonSaving}
              style={{ backgroundColor: "#0f1e35" }}
              className="text-white"
            >
              {echelonSaving ? (
                <>
                  <Loader2 size={14} className="animate-spin mr-2" />
                  ...
                </>
              ) : echelonEditing ? (
                "Mettre à jour"
              ) : (
                "Créer"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Alerts suppression ─────────────────────────────── */}
      {[
        {
          open: !!gradeDeleteId,
          onClose: () => setGradeDeleteId(null),
          onConfirm: handleDeleteGrade,
          msg: "Supprimer ce grade supprimera aussi tous ses échelons.",
        },
        {
          open: !!echelonDeleteId,
          onClose: () => setEchelonDeleteId(null),
          onConfirm: handleDeleteEchelon,
          msg: "Êtes-vous sûr de vouloir supprimer cet échelon ?",
        },
      ].map((a, i) => (
        <AlertDialog key={i} open={a.open} onOpenChange={a.onClose}>
          <AlertDialogContent className="bg-white">
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
              <AlertDialogDescription>{a.msg}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction
                onClick={a.onConfirm}
                className="bg-red-500 hover:bg-red-600 text-white"
              >
                Supprimer
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ))}
    </div>
  );
}
