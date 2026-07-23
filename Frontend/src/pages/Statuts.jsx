import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { statutService } from "../services/referentielService";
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
import { Search, Plus, Pencil, Trash2, Tag, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

// ── Config visuelle par statut ────────────────────────────────
const STATUT_STYLE = {
  ELD: {
    bg: "#dbeafe",
    color: "#1d4ed8",
    bgCard: "#eff6ff",
    border: "#bfdbfe",
    desc: "Employé Lié Définitivement — Titulaire, contrat à durée indéterminée",
  },
  EFA: {
    bg: "#f3f4f6",
    color: "#c8972a",
    bgCard: "#f9fafb",
    border: "#bbf7d0",
    desc: "Employé Fonctionnaire Admis — Fonctionnaire en période probatoire",
  },
  EFD: {
    bg: "#fef3c7",
    color: "#d97706",
    bgCard: "#fffbeb",
    border: "#fde68a",
    desc: "Employé Fonctionnaire Détaché — Mis à disposition d'un autre organisme",
  },
  ELT: {
    bg: "#ede9fe",
    color: "#7c3aed",
    bgCard: "#f5f3ff",
    border: "#ddd6fe",
    desc: "Employé Lié Temporairement — Contrat à durée déterminée",
  },
};
const DEFAULT_STYLE = {
  bg: "#f3f4f6",
  color: "#6b7280",
  bgCard: "#f9fafb",
  border: "#e5e7eb",
  desc: "Statut personnalisé",
};

// ── Skeleton ──────────────────────────────────────────────────
const Skeleton = () => (
  <div className="space-y-3 p-4">
    {[1, 2, 3].map((i) => (
      <div key={i} className="h-12 bg-gray-100 rounded-xl animate-pulse" />
    ))}
  </div>
);

export default function Statuts() {
  const [statuts, setStatuts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ libelle: "", description: "" });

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
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSearch(q);
    }
  }, [searchParams, search]);

  // ── Charger ───────────────────────────────────────────────
  const load = async () => {
    setLoading(true);
    try {
      const res = await statutService.getAll();
      setStatuts(res.data.data);
    } catch {
      toast.error("Erreur lors du chargement des statuts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, []);

  // ── Filtrage ──────────────────────────────────────────────
  const filtered = statuts.filter((s) =>
    s.libelle.toLowerCase().includes(search.toLowerCase()),
  );

  // ── Ouvrir création ───────────────────────────────────────
  const openCreate = () => {
    setEditing(null);
    setForm({ libelle: "", description: "" });
    setOpen(true);
  };

  // ── Ouvrir édition ────────────────────────────────────────
  const openEdit = (s) => {
    setEditing(s._id);
    setForm({ libelle: s.libelle, description: s.description || "" });
    setOpen(true);
  };

  // ── Sauvegarder ───────────────────────────────────────────
  const handleSave = async () => {
    if (!form.libelle.trim()) {
      toast.error("Le libellé est obligatoire");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await statutService.update(editing, form);
        toast.success("Statut mis à jour");
      } else {
        await statutService.create({
          ...form,
          libelle: form.libelle.toUpperCase(),
        });
        toast.success("Statut créé");
      }
      setOpen(false);
      load();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Erreur lors de la sauvegarde",
      );
    } finally {
      setSaving(false);
    }
  };

  // ── Supprimer ─────────────────────────────────────────────
  const handleDelete = async () => {
    try {
      await statutService.remove(deleteId);
      toast.success("Statut supprimé");
      setDeleteId(null);
      load();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Erreur lors de la suppression",
      );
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
            Statuts du Personnel
          </h2> */}
          <p className="text-sm text-gray-500 mt-0.5">
            {statuts.length} statuts définis
          </p>
        </div>
        <Button
          onClick={openCreate}
          style={{ backgroundColor: "#080c11f1" }}
          className="gap-2 text-white"
        >
          <Plus size={15} /> Nouveau Statut
        </Button>
      </div>

      {/* ── Cards statuts ──────────────────────────────────── */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-40 bg-gray-100 rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statuts.map((s) => {
            const style = STATUT_STYLE[s.libelle] || DEFAULT_STYLE;
            return (
              <Card
                key={s._id}
                className="hover:shadow-md transition-all duration-200
                           hover:-translate-y-0.5 overflow-hidden"
                style={{
                  backgroundColor: style.bgCard,
                  borderColor: style.border,
                }}
              >
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <span
                      className="inline-flex items-center px-3 py-1
                                 rounded-full text-sm font-bold"
                      style={{ backgroundColor: style.bg, color: style.color }}
                    >
                      {s.libelle}
                    </span>
                    <div className="flex gap-1">
                      <button
                        onClick={() => openEdit(s)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center
                                   text-gray-400 hover:text-blue-600 hover:bg-blue-50
                                   transition-colors"
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        onClick={() => setDeleteId(s._id)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center
                                   text-gray-400 hover:text-red-500 hover:bg-red-50
                                   transition-colors"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    {s.description || style.desc}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* ── Tableau ────────────────────────────────────────── */}
      <Card className="border-gray-100">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <p
              className="font-semibold text-gray-900 text-sm"
              style={{ fontFamily: "Playfair Display, serif" }}
            >
              Liste des Statuts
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
          {loading ? (
            <Skeleton />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr
                  style={{
                    backgroundColor: "#f9fafb",
                    borderBottom: "1px solid #f3f4f6",
                  }}
                >
                  {["Code", "Libellé Complet", "Description", "Actions"].map(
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
                      Aucun statut trouvé
                    </td>
                  </tr>
                ) : (
                  filtered.map((s) => {
                    const style = STATUT_STYLE[s.libelle] || DEFAULT_STYLE;
                    return (
                      <tr
                        key={s._id}
                        className="hover:bg-gray-50 transition-colors"
                        style={{ borderBottom: "1px solid #f9fafb" }}
                      >
                        <td className="px-5 py-3">
                          <span
                            className="inline-flex items-center px-2.5 py-1
                                           rounded-full text-xs font-bold"
                            style={{
                              backgroundColor: style.bg,
                              color: style.color,
                            }}
                          >
                            <Tag size={10} className="mr-1.5" />
                            {s.libelle}
                          </span>
                        </td>
                        <td className="px-5 py-3 font-medium text-gray-900">
                          {style.desc.split("—")[0].trim()}
                        </td>
                        <td className="px-5 py-3 text-gray-500 text-xs">
                          {s.description ||
                            style.desc.split("—")[1]?.trim() ||
                            "—"}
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
              {filtered.length} statut{filtered.length > 1 ? "s" : ""}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* ── Modal ──────────────────────────────────────────── */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "Playfair Display, serif" }}>
              {editing ? "Modifier le Statut" : "Nouveau Statut"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>
                Code du statut <span className="text-red-500">*</span>
              </Label>
              <Input
                value={form.libelle}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    libelle: e.target.value.toUpperCase(),
                  }))
                }
                placeholder="Ex: ELD, EFA..."
                className="h-10 font-mono tracking-widest"
                maxLength={10}
              />
              <p className="text-xs text-gray-400">
                Automatiquement en majuscules
              </p>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                placeholder="Description du statut..."
                className="h-10"
              />
            </div>
            {form.libelle && (
              <div
                className="flex items-center gap-3 p-3 rounded-lg"
                style={{ backgroundColor: "#f9fafb" }}
              >
                <span className="text-xs text-gray-500">Aperçu :</span>
                <span
                  className="inline-flex items-center px-2.5 py-1 rounded-full
                                 text-xs font-bold"
                  style={{
                    backgroundColor: (
                      STATUT_STYLE[form.libelle] || DEFAULT_STYLE
                    ).bg,
                    color: (STATUT_STYLE[form.libelle] || DEFAULT_STYLE).color,
                  }}
                >
                  <Tag size={10} className="mr-1.5" />
                  {form.libelle}
                </span>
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
              style={{ backgroundColor: "#080c11f1" }}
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

      {/* ── Alert Suppression ──────────────────────────────── */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              Les agents rattachés à ce statut ne seront pas supprimés mais
              n'auront plus de statut défini.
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
