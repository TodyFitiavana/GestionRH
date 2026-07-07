import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  serviceService,
  directionService,
  fonctionService,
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
  FolderOpen,
  Briefcase,
  ChevronRight,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";

const COLORS = [
  { bg: "#dbeafe", color: "#1d4ed8" },
  { bg: "#dcfce7", color: "#16a34a" },
  { bg: "#fef3c7", color: "#d97706" },
  { bg: "#fee2e2", color: "#dc2626" },
  { bg: "#ede9fe", color: "#7c3aed" },
  { bg: "#fce7f3", color: "#be185d" },
  { bg: "#e0f2fe", color: "#0284c7" },
  { bg: "#f0fdf4", color: "#15803d" },
];
const getColor = (index) => COLORS[index % COLORS.length];

export default function Services() {
  const [services, setServices] = useState([]);
  const [directions, setDirections] = useState([]);
  const [fonctions, setFonctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [filterDir, setFilterDir] = useState("");
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ nom_service: "", id_direction: "" });

  // ── Charger ───────────────────────────────────────────────
  const load = async () => {
    setLoading(true);
    try {
      const [s, d, f] = await Promise.all([
        serviceService.getAll(),
        directionService.getAll(),
        fonctionService.getAll(),
      ]);
      setServices(s.data.data);
      setDirections(d.data.data);
      setFonctions(f.data.data);
    } catch {
      toast.error("Erreur lors du chargement");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = services.filter((s) => {
    const dir = directions.find(
      (d) => d._id === (s.id_direction?._id || s.id_direction),
    );
    const matchSearch =
      s.nom_service.toLowerCase().includes(search.toLowerCase()) ||
      dir?.nom_direction.toLowerCase().includes(search.toLowerCase());
    const matchDir = filterDir
      ? (s.id_direction?._id || s.id_direction) === filterDir
      : true;
    return matchSearch && matchDir;
  });

  const getFonctions = (id) =>
    fonctions.filter((f) => (f.id_service?._id || f.id_service) === id);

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

  const openCreate = () => {
    setEditing(null);
    setForm({ nom_service: "", id_direction: "" });
    setOpen(true);
  };

  const openEdit = (s) => {
    setEditing(s._id);
    setForm({
      nom_service: s.nom_service,
      id_direction: s.id_direction?._id || s.id_direction || "",
    });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.nom_service.trim() || !form.id_direction) {
      toast.error("Nom et direction sont obligatoires");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await serviceService.update(editing, form);
        toast.success("Service mis à jour");
      } else {
        await serviceService.create(form);
        toast.success("Service créé");
      }
      setOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await serviceService.remove(deleteId);
      toast.success("Service supprimé");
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
            Services
          </h2> */}
          <p className="text-sm text-gray-500 mt-0.5">
            {services.length} services enregistrés
          </p>
        </div>
        <Button
          onClick={openCreate}
          style={{ backgroundColor: "#0f1e35" }}
          className="gap-2 text-white"
        >
          <Plus size={15} /> Nouveau Service
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: "Total Services",
            value: services.length,
            color: "#0f1e35",
            bg: "#e8edf3",
          },
          {
            label: "Directions",
            value: directions.length,
            color: "#2563eb",
            bg: "#dbeafe",
          },
          {
            label: "Total Fonctions",
            value: fonctions.length,
            color: "#16a34a",
            bg: "#dcfce7",
          },
          {
            label: "Moy. Fonctions/Svc",
            value: services.length
              ? Math.round(fonctions.length / services.length)
              : 0,
            color: "#d97706",
            bg: "#fef3c7",
          },
        ].map((stat) => (
          <Card key={stat.label} className="border-gray-100">
            <CardContent className="p-4">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center mb-3"
                style={{ backgroundColor: stat.bg }}
              >
                <FolderOpen size={15} style={{ color: stat.color }} />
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

      {/* Tableau + filtres */}
      <Card className="border-gray-100">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative w-64">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2
                                           text-gray-400 pointer-events-none"
              />
              <Input
                value={search}
                onChange={(e) => updateSearch(e.target.value)}
                placeholder="Rechercher un service..."
                className="pl-8 h-9 bg-gray-50 border-gray-200"
              />
            </div>
            <Select
              value={filterDir}
              onValueChange={(v) => setFilterDir(v === "all" ? "" : v)}
            >
              <SelectTrigger className="h-9 w-52 bg-gray-50 border-gray-200">
                <SelectValue placeholder="Toutes les directions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les directions</SelectItem>
                {directions.map((d) => (
                  <SelectItem key={d._id} value={d._id}>
                    {d.code_direction} — {d.nom_direction}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {(search || filterDir) && (
              <button
                onClick={() => {
                  setSearch("");
                  setFilterDir("");
                }}
                className="text-xs text-gray-400 hover:text-gray-600 underline"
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
            <div className="p-4 space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-10 bg-gray-100 rounded animate-pulse"
                />
              ))}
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
                    "#",
                    "Nom du Service",
                    "Direction",
                    "Fonctions",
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
                    <td
                      colSpan={5}
                      className="px-5 py-10 text-center text-gray-400 text-sm"
                    >
                      Aucun service trouvé
                    </td>
                  </tr>
                ) : (
                  filtered.map((s, index) => {
                    const color = getColor(index);
                    const direction = directions.find(
                      (d) => d._id === (s.id_direction?._id || s.id_direction),
                    );
                    const fns = getFonctions(s._id);
                    return (
                      <tr
                        key={s._id}
                        className="hover:bg-gray-50 transition-colors"
                        style={{ borderBottom: "1px solid #f9fafb" }}
                      >
                        <td
                          className="px-5 py-3 text-gray-400"
                          style={{
                            fontFamily: "DM Mono, monospace",
                            fontSize: "12px",
                          }}
                        >
                          {String(index + 1).padStart(2, "0")}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <div
                              className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                              style={{ backgroundColor: color.bg }}
                            >
                              <FolderOpen
                                size={13}
                                style={{ color: color.color }}
                              />
                            </div>
                            <span className="font-medium text-gray-900">
                              {s.nom_service}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          {direction ? (
                            <span
                              className="inline-flex items-center px-2.5 py-0.5 rounded-lg
                                             text-xs font-bold"
                              style={{
                                backgroundColor: "#fdf0d0",
                                color: "#a07020",
                              }}
                            >
                              {direction.code_direction}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-1.5">
                            <Briefcase
                              size={13}
                              style={{ color: color.color }}
                            />
                            <span
                              className="font-semibold text-sm"
                              style={{ color: color.color }}
                            >
                              {fns.length}
                            </span>
                            <span className="text-gray-400 text-xs">
                              fonction{fns.length > 1 ? "s" : ""}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 hover:bg-blue-50 hover:text-blue-600"
                              onClick={() => openEdit(s)}
                            >
                              <Pencil size={13} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 hover:bg-red-50 text-red-400 hover:text-red-600"
                              onClick={() => setDeleteId(s._id)}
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
          <div className="px-5 py-3" style={{ borderTop: "1px solid #f3f4f6" }}>
            <p className="text-xs text-gray-400">
              {filtered.length} service{filtered.length > 1 ? "s" : ""}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "Playfair Display, serif" }}>
              {editing ? "Modifier le Service" : "Nouveau Service"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>
                Nom du service <span className="text-red-500">*</span>
              </Label>
              <Input
                value={form.nom_service}
                onChange={(e) =>
                  setForm((f) => ({ ...f, nom_service: e.target.value }))
                }
                placeholder="Ex: Service Gestion du Personnel..."
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label>
                Direction <span className="text-red-500">*</span>
              </Label>
              <Select
                value={form.id_direction}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, id_direction: v }))
                }
              >
                <SelectTrigger className="h-10">
                  <SelectValue>
                    {directions.find((d) => d._id === form.id_direction)
                      ?.nom_direction || "Sélectionner une direction..."}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="w-max bg-blue-50">
                  {directions.map((d) => (
                    <SelectItem key={d._id} value={d._id}>
                      <div className="flex items-center gap-2">
                        <span
                          className="text-xs font-bold px-1.5 py-0.5 rounded"
                          style={{
                            backgroundColor: "#fdf0d0",
                            color: "#a07020",
                          }}
                        >
                          {d.code_direction}
                        </span>
                        {d.nom_direction}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
              Les fonctions rattachées perdront leur service parent.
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
