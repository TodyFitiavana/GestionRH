import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from "chart.js";
import {
  fonctionService,
  serviceService,
  directionService,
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
import { Search, Plus, Pencil, Trash2, Briefcase, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function Fonctions() {
  const [fonctions, setFonctions] = useState([]);
  const [services, setServices] = useState([]);
  const [directions, setDirections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ nom_fonction: "", id_service: "" });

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

  // ── Charger ───────────────────────────────────────────────
  const load = async () => {
    setLoading(true);
    try {
      const [f, s, d] = await Promise.all([
        fonctionService.getAll(),
        serviceService.getAll(),
        directionService.getAll(),
      ]);
      setFonctions(f.data.data);
      setServices(s.data.data);
      setDirections(d.data.data);
    } catch {
      toast.error("Erreur lors du chargement");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = fonctions.filter(
    (f) =>
      f.nom_fonction.toLowerCase().includes(search.toLowerCase()) ||
      (f.id_service?.nom_service || "")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );

  const getDirection = (id_service) => {
    const svc = services.find((s) => s._id === (id_service?._id || id_service));
    return directions.find(
      (d) => d._id === (svc?.id_direction?._id || svc?.id_direction),
    );
  };

  const functionsByDirection = directions
    .map((direction) => {
      const count = fonctions.reduce((acc, f) => {
        const svc = services.find(
          (s) => s._id === (f.id_service?._id || f.id_service),
        );
        const directionId = svc?.id_direction?._id || svc?.id_direction;
        return directionId === direction._id ? acc + 1 : acc;
      }, 0);
      return {
        direction: direction.code_direction || direction.nom_direction || "—",
        count,
      };
    })
    .filter((item) => item.count > 0);

  const activeDirectionCount = functionsByDirection.length;

  const directionChartData = {
    labels: functionsByDirection.map((item) => item.direction),
    datasets: [
      {
        label: "Fonctions",
        data: functionsByDirection.map((item) => item.count),
        backgroundColor: "#0f1e35",
        borderRadius: 8,
        borderSkipped: false,
      },
    ],
  };

  const directionChartOptions = {
    responsive: true,
    plugins: {
      legend: { display: false },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          precision: 0,
        },
      },
    },
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ nom_fonction: "", id_service: "" });
    setOpen(true);
  };

  const openEdit = (f) => {
    setEditing(f._id);
    setForm({
      nom_fonction: f.nom_fonction,
      id_service: f.id_service?._id || f.id_service || "",
    });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.nom_fonction.trim() || !form.id_service) {
      toast.error("Nom et service sont obligatoires");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await fonctionService.update(editing, form);
        toast.success("Fonction mise à jour");
      } else {
        await fonctionService.create(form);
        toast.success("Fonction créée");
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
      await fonctionService.remove(deleteId);
      toast.success("Fonction supprimée");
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
          <p className="text-sm text-gray-500 mt-0.5">
            {fonctions.length} fonctions définies
          </p>
        </div>
        <Button
          onClick={openCreate}
          style={{ backgroundColor: "#0f1e35" }}
          className="gap-2 text-white"
        >
          <Plus size={15} /> Nouvelle Fonction
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
        {[
          {
            label: "Total Fonctions",
            value: fonctions.length,
            color: "#0f1e35",
            bg: "#e8edf3",
          },
          {
            label: "Directions actives",
            value: activeDirectionCount,
            color: "#7c3aed",
            bg: "#ede9fe",
          },
        ].map((stat) => (
          <Card key={stat.label} className="border-gray-100">
            <CardContent className="p-4">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center mb-3"
                style={{ backgroundColor: stat.bg }}
              >
                <Briefcase size={15} style={{ color: stat.color }} />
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

        {/* Graphique des fonctions par direction */}
        <Card className="border-gray-100">
          <CardHeader>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900">
                Fonctions par direction
              </h3>
              <span className="text-xs text-gray-500">
                {activeDirectionCount} direction
                {activeDirectionCount > 1 ? "s" : ""}
              </span>
            </div>
          </CardHeader>
          <CardContent>
            {functionsByDirection.length > 0 ? (
              <div className="h-full">
                <Bar
                  data={directionChartData}
                  options={directionChartOptions}
                />
              </div>
            ) : (
              <p className="text-sm text-gray-500">
                Aucune fonction rattachée à une direction pour l’instant.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tableau */}
      <Card className="border-gray-100">
        <CardHeader className="pb-3">
          <div className="relative w-72">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2
                                         text-gray-400 pointer-events-none"
            />
            <Input
              value={search}
              onChange={(e) => updateSearch(e.target.value)}
              placeholder="Rechercher une fonction..."
              className="pl-8 h-9 bg-gray-50 border-gray-200"
            />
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
                    "Nom de la Fonction",
                    "Service",
                    "Direction",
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
                      Aucune fonction trouvée
                    </td>
                  </tr>
                ) : (
                  filtered.map((f, index) => {
                    const direction = getDirection(f.id_service);
                    return (
                      <tr
                        key={f._id}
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
                              style={{ backgroundColor: "#e8edf3" }}
                            >
                              <Briefcase
                                size={13}
                                style={{ color: "#0f1e35" }}
                              />
                            </div>
                            <span className="font-medium text-gray-900">
                              {f.nom_fonction}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-gray-500 text-xs">
                          {f.id_service?.nom_service || "—"}
                        </td>
                        <td className="px-5 py-3">
                          {direction ? (
                            <span
                              className="inline-flex items-center px-2.5 py-0.5 rounded-full
                                             text-xs font-semibold"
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
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 hover:bg-blue-50 hover:text-blue-600"
                              onClick={() => openEdit(f)}
                            >
                              <Pencil size={13} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 hover:bg-red-50 text-red-400 hover:text-red-600"
                              onClick={() => setDeleteId(f._id)}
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
              {filtered.length} fonction{filtered.length > 1 ? "s" : ""}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "Playfair Display, serif" }}>
              {editing ? "Modifier la Fonction" : "Nouvelle Fonction"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>
                Nom de la fonction <span className="text-red-500">*</span>
              </Label>
              <Input
                value={form.nom_fonction}
                onChange={(e) =>
                  setForm((f) => ({ ...f, nom_fonction: e.target.value }))
                }
                placeholder="Ex: Chef de Bureau, Technicien..."
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label>
                Service <span className="text-red-500">*</span>
              </Label>
              <Select
                value={form.id_service}
                onValueChange={(v) => setForm((f) => ({ ...f, id_service: v }))}
              >
                <SelectTrigger className="h-10">
                  <div className="flex items-center">
                    <span className="truncate text-sm">
                      {services.find((s) => s._id === form.id_service)
                        ?.nom_service || "Sélectionner un service..."}
                    </span>
                  </div>
                </SelectTrigger>
                <SelectContent className="bg-blue-50 w-max">
                  {services.map((s) => {
                    const dir = directions.find(
                      (d) => d._id === (s.id_direction?._id || s.id_direction),
                    );
                    return (
                      <SelectItem key={s._id} value={s._id}>
                        <div className="flex items-center gap-2">
                          <span
                            className="text-xs font-bold px-1.5 py-0.5 rounded"
                            style={{
                              backgroundColor: "#fdf0d0",
                              color: "#a07020",
                            }}
                          >
                            {dir?.code_direction}
                          </span>
                          {s.nom_service}
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {form.id_service && (
                <div
                  className="flex items-center gap-2 p-2.5 rounded-lg mt-1"
                  style={{ backgroundColor: "#f0f4f9" }}
                >
                  <span className="text-xs text-gray-500">Direction :</span>
                  <span className="text-xs font-semibold text-gray-700">
                    {getDirection(form.id_service)?.nom_direction || "—"}
                  </span>
                </div>
              )}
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
              Êtes-vous sûr de vouloir supprimer cette fonction ?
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
