import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  directionService,
  serviceService,
} from "../services/referentielService";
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
  Search,
  Plus,
  Pencil,
  Trash2,
  Building2,
  FolderOpen,
  ChevronRight,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";

const DIR_COLORS = [
  { bg: "#dbeafe", color: "#1d4ed8" },
  { bg: "#dcfce7", color: "#16a34a" },
  { bg: "#fef3c7", color: "#d97706" },
  { bg: "#fee2e2", color: "#dc2626" },
  { bg: "#ede9fe", color: "#7c3aed" },
  { bg: "#fce7f3", color: "#be185d" },
];
const getColor = (index) => DIR_COLORS[index % DIR_COLORS.length];

export default function Directions() {
  const [directions, setDirections] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") || "");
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
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ nom_direction: "", code_direction: "" });

  // ── Charger ───────────────────────────────────────────────
  const load = async () => {
    setLoading(true);
    try {
      const [d, s] = await Promise.all([
        directionService.getAll(),
        serviceService.getAll(),
      ]);
      setDirections(d.data.data);
      setServices(s.data.data);
    } catch {
      toast.error("Erreur lors du chargement");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = directions.filter(
    (d) =>
      d.nom_direction.toLowerCase().includes(search.toLowerCase()) ||
      d.code_direction.toLowerCase().includes(search.toLowerCase()),
  );

  const getServices = (id) =>
    services.filter((s) => (s.id_direction?._id || s.id_direction) === id);

  // ── Ouvrir création ───────────────────────────────────────
  const openCreate = () => {
    setEditing(null);
    setForm({ nom_direction: "", code_direction: "" });
    setOpen(true);
  };

  // ── Ouvrir édition ────────────────────────────────────────
  const openEdit = (d) => {
    setEditing(d._id);
    setForm({
      nom_direction: d.nom_direction,
      code_direction: d.code_direction,
    });
    setOpen(true);
  };

  // ── Sauvegarder ───────────────────────────────────────────
  const handleSave = async () => {
    if (!form.nom_direction.trim() || !form.code_direction.trim()) {
      toast.error("Nom et code sont obligatoires");
      return;
    }
    setSaving(true);
    try {
      const data = {
        ...form,
        code_direction: form.code_direction.toUpperCase(),
      };
      if (editing) {
        await directionService.update(editing, data);
        toast.success("Direction mise à jour");
      } else {
        await directionService.create(data);
        toast.success("Direction créée");
      }
      setOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
    } finally {
      setSaving(false);
    }
  };

  // ── Supprimer ─────────────────────────────────────────────
  const handleDelete = async () => {
    try {
      await directionService.remove(deleteId);
      toast.success("Direction supprimée");
      setDeleteId(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          {/* <h2
            className="text-xl font-bold text-gray-900"
            style={{ fontFamily: "Playfair Display, serif" }}
          >
            Directions
          </h2> */}
          <p className="text-sm text-gray-500 mt-0.5">
            {directions.length} directions enregistrées
          </p>
        </div>
        <Button
          onClick={openCreate}
          style={{ backgroundColor: "#0f1e35" }}
          className="gap-2 text-white"
        >
          <Plus size={15} /> Nouvelle Direction
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: "Total Directions",
            value: directions.length,
            color: "#0f1e35",
            bg: "#e8edf3",
          },
          {
            label: "Total Services",
            value: services.length,
            color: "#2563eb",
            bg: "#dbeafe",
          },
          {
            label: "Moy. Svc/Dir.",
            value: directions.length
              ? Math.round(services.length / directions.length)
              : 0,
            color: "#d97706",
            bg: "#fef3c7",
          },
          {
            label: "Sans services",
            value: directions.filter((d) => getServices(d._id).length === 0)
              .length,
            color: "#dc2626",
            bg: "#fee2e2",
          },
        ].map((stat) => (
          <Card key={stat.label} className="border-gray-100">
            <CardContent className="p-4">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center mb-3"
                style={{ backgroundColor: stat.bg }}
              >
                <Building2 size={15} style={{ color: stat.color }} />
              </div>
              <p
                className="text-2xl font-bold text-gray-900"
                style={{ fontFamily: "Playfair Display, serif" }}
              >
                {stat.value}
              </p>
              <p className="text-xs text-gray-500 uppercase tracking-wide mt-1">
                {stat.label}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Cards directions */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-48 bg-gray-100 rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {directions.map((d, index) => {
            const color = getColor(index);
            const svcs = getServices(d._id);
            return (
              <Card
                key={d._id}
                className="border-gray-100 hover:shadow-md transition-all
                                           duration-200 hover:-translate-y-0.5 overflow-hidden"
              >
                <div className="h-1" style={{ backgroundColor: color.color }} />
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center
                                      font-bold text-sm shrink-0"
                        style={{
                          backgroundColor: color.bg,
                          color: color.color,
                        }}
                      >
                        {d.code_direction}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 text-sm leading-tight">
                          {d.nom_direction}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        onClick={() => openEdit(d)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center
                                         text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        onClick={() => setDeleteId(d._id)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center
                                         text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                  <div
                    className="h-px mb-3"
                    style={{ backgroundColor: "#f3f4f6" }}
                  />
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                    Services ({svcs.length})
                  </p>
                  {svcs.length === 0 ? (
                    <p className="text-xs text-gray-400 italic">
                      Aucun service rattaché
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {svcs.map((sv) => (
                        <div
                          key={sv._id}
                          className="flex items-center gap-2 p-2 rounded-lg"
                          style={{ backgroundColor: "#f9fafb" }}
                        >
                          <ChevronRight
                            size={11}
                            className="text-gray-400 shrink-0"
                          />
                          <FolderOpen
                            size={11}
                            className="shrink-0"
                            style={{ color: color.color }}
                          />
                          <span className="text-xs text-gray-600 truncate">
                            {sv.nom_service}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div
                    className="mt-3 pt-2.5 flex items-center gap-1"
                    style={{ borderTop: "1px solid #f3f4f6" }}
                  >
                    <span
                      className="text-lg font-bold"
                      style={{
                        color: color.color,
                        fontFamily: "Playfair Display, serif",
                      }}
                    >
                      {svcs.length}
                    </span>
                    <span className="text-xs text-gray-400 ml-1">
                      service{svcs.length > 1 ? "s" : ""}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Tableau */}
      <Card className="border-gray-100">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <p
              className="font-semibold text-gray-900 text-sm"
              style={{ fontFamily: "Playfair Display, serif" }}
            >
              Liste des Directions
            </p>
            <div className="relative w-64">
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
                {["Code", "Nom de la Direction", "Services", "Actions"].map(
                  (h) => (
                    <th
                      key={h}
                      className="text-left px-5 py-3 font-semibold
                                         text-gray-500 uppercase tracking-wide"
                      style={{ fontSize: "11px" }}
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-10 text-center text-gray-400 text-sm"
                  >
                    Aucune direction trouvée
                  </td>
                </tr>
              ) : (
                filtered.map((d, index) => {
                  const color = getColor(index);
                  const svcs = getServices(d._id);
                  return (
                    <tr
                      key={d._id}
                      className="hover:bg-gray-50 transition-colors"
                      style={{ borderBottom: "1px solid #f9fafb" }}
                    >
                      <td className="px-5 py-3">
                        <span
                          className="inline-flex items-center px-2.5 py-1 rounded-lg
                                         text-xs font-bold"
                          style={{
                            backgroundColor: color.bg,
                            color: color.color,
                          }}
                        >
                          {d.code_direction}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-medium text-gray-900">
                        {d.nom_direction}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1.5">
                          <FolderOpen
                            size={13}
                            style={{ color: color.color }}
                          />
                          <span
                            className="font-semibold"
                            style={{ color: color.color }}
                          >
                            {svcs.length}
                          </span>
                          <span className="text-gray-400 text-xs">
                            service{svcs.length > 1 ? "s" : ""}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 hover:bg-blue-50 hover:text-blue-600"
                            onClick={() => openEdit(d)}
                          >
                            <Pencil size={13} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 hover:bg-red-50 text-red-400 hover:text-red-600"
                            onClick={() => setDeleteId(d._id)}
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
          <div className="px-5 py-3" style={{ borderTop: "1px solid #f3f4f6" }}>
            <p className="text-xs text-gray-400">
              {filtered.length} direction{filtered.length > 1 ? "s" : ""}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[95vw] max-w-2xl bg-white overflow-hidden">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "Playfair Display, serif" }}>
              {editing ? "Modifier la Direction" : "Nouvelle Direction"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>
                Nom de la direction <span className="text-red-500">*</span>
              </Label>
              <Input
                value={form.nom_direction}
                onChange={(e) =>
                  setForm((f) => ({ ...f, nom_direction: e.target.value }))
                }
                placeholder="Ex: Direction des Ressources Humaines"
                className="h-10 w-full min-w-0"
              />
            </div>
            <div className="space-y-1.5">
              <Label>
                Code <span className="text-red-500">*</span>
              </Label>
              <Input
                value={form.code_direction}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    code_direction: e.target.value.toUpperCase(),
                  }))
                }
                placeholder="Ex: DRHF"
                className="h-10 w-full min-w-0 font-mono tracking-widest"
                maxLength={10}
              />
              <p className="text-xs text-gray-400">
                Automatiquement en majuscules
              </p>
            </div>
            {form.code_direction && (
              <div
                className="flex items-center gap-3 p-3 rounded-lg"
                style={{ backgroundColor: "#f9fafb" }}
              >
                <span className="text-xs text-gray-500">Aperçu :</span>
                <span
                  className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold"
                  style={{ backgroundColor: "#dbeafe", color: "#1d4ed8" }}
                >
                  {form.code_direction}
                </span>
                {form.nom_direction && (
                  <span className="text-xs text-gray-600 break-all">
                    {form.nom_direction}
                  </span>
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              style={{ backgroundColor: "#0f1e35" }}
              className="text-white"
            >
              {saving ? (
                <>
                  <Loader2 size={14} className="animate-spin mr-2" />
                  Enregistrement...
                </>
              ) : editing ? (
                "Mettre à jour"
              ) : (
                "Créer"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Alert */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              Les services rattachés perdront leur direction parente.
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
