import { useState, useEffect } from "react";
import { corpsService, categorieService } from "../services/referentielService";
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
import { Plus, Pencil, Trash2, Users, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

const getCatStyle = (niveau) => {
  if (niveau >= 8) return { bg: "#dbeafe", color: "#1d4ed8" };
  if (niveau >= 6) return { bg: "#dcfce7", color: "#16a34a" };
  if (niveau >= 5) return { bg: "#fef3c7", color: "#d97706" };
  if (niveau >= 4) return { bg: "#fef3c7", color: "#ca8a04" };
  if (niveau >= 3) return { bg: "#fee2e2", color: "#dc2626" };
  if (niveau >= 2) return { bg: "#ede9fe", color: "#7c3aed" };
  return { bg: "#f3f4f6", color: "#6b7280" };
};

export default function Corps() {
  const [corps, setCorps] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ nom_corps: "", id_categorie: "" });

  // ── Charger ───────────────────────────────────────────────
  const load = async () => {
    setLoading(true);
    try {
      const [c, cat] = await Promise.all([
        corpsService.getAll(),
        categorieService.getAll(),
      ]);
      setCorps(c.data.data);
      setCategories(cat.data.data);
    } catch {
      toast.error("Erreur lors du chargement");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const getCategorie = (id) =>
    categories.find((c) => c._id === (id?._id || id));

  const openCreate = () => {
    setEditing(null);
    setForm({ nom_corps: "", id_categorie: "" });
    setOpen(true);
  };

  const openEdit = (c) => {
    setEditing(c._id);
    setForm({
      nom_corps: c.nom_corps,
      id_categorie: c.id_categorie?._id || c.id_categorie || "",
    });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.nom_corps.trim() || !form.id_categorie) {
      toast.error("Nom et catégorie sont obligatoires");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await corpsService.update(editing, form);
        toast.success("Corps mis à jour");
      } else {
        await corpsService.create(form);
        toast.success("Corps créé");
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
      await corpsService.remove(deleteId);
      toast.success("Corps supprimé");
      setDeleteId(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
    }
  };

  const sorted = [...corps].sort((a, b) => {
    const catA = getCategorie(a.id_categorie);
    const catB = getCategorie(b.id_categorie);
    return (catB?.niveau || 0) - (catA?.niveau || 0);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          {/* <h2
            className="text-xl font-bold text-gray-900"
            style={{ fontFamily: "Playfair Display, serif" }}
          >
            Corps & Catégories
          </h2> */}
          <p className="text-sm text-gray-500 mt-0.5">
            {corps.length} corps définis
          </p>
        </div>
        <Button
          onClick={openCreate}
          style={{ backgroundColor: "#0f1e35" }}
          className="gap-2 text-white"
        >
          <Plus size={15} /> Nouveau Corps
        </Button>
      </div>

      {/* Vue hiérarchique */}
      <Card className="border-gray-100">
        <CardHeader className="pb-2">
          <p
            className="font-semibold text-gray-900 text-sm"
            style={{ fontFamily: "Playfair Display, serif" }}
          >
            Hiérarchie Corps & Catégories
          </p>
          <p className="text-xs text-gray-400">
            Classés du niveau le plus élevé au plus bas
          </p>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div
                  key={i}
                  className="h-10 bg-gray-100 rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {sorted.map((c) => {
                const cat = getCategorie(c.id_categorie);
                const style = getCatStyle(cat?.niveau || 0);
                const width = `${((cat?.niveau || 1) / 8) * 100}%`;
                return (
                  <div key={c._id} className="flex items-center gap-3">
                    <div
                      className="w-16 shrink-0 flex items-center justify-center
                                    py-2 rounded-lg text-xs font-bold"
                      style={{ backgroundColor: style.bg, color: style.color }}
                    >
                      {cat?.libelle || "—"}
                    </div>
                    <div className="flex-1">
                      <div
                        className="flex items-center gap-3 px-4 py-2.5 rounded-xl"
                        style={{
                          backgroundColor: style.bg,
                          width,
                          minWidth: "160px",
                        }}
                      >
                        <span
                          className="font-semibold text-sm whitespace-nowrap"
                          style={{ color: style.color }}
                        >
                          {c.nom_corps}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => openEdit(c)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center
                                         text-gray-400 hover:text-blue-600 hover:bg-blue-50
                                         transition-colors"
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        onClick={() => setDeleteId(c._id)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center
                                         text-gray-400 hover:text-red-500 hover:bg-red-50
                                         transition-colors"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tableau */}
      <Card className="border-gray-100">
        <CardHeader className="pb-3">
          <p
            className="font-semibold text-gray-900 text-sm"
            style={{ fontFamily: "Playfair Display, serif" }}
          >
            Liste des Corps
          </p>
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
                {["#", "Corps", "Catégorie", "Niveau", "Actions"].map((h) => (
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
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-4">
                    <div className="space-y-2">
                      {[1, 2, 3].map((i) => (
                        <div
                          key={i}
                          className="h-10 bg-gray-100 rounded animate-pulse"
                        />
                      ))}
                    </div>
                  </td>
                </tr>
              ) : sorted.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-gray-400 text-sm"
                  >
                    Aucun corps trouvé
                  </td>
                </tr>
              ) : (
                sorted.map((c, i) => {
                  const cat = getCategorie(c.id_categorie);
                  const style = getCatStyle(cat?.niveau || 0);
                  return (
                    <tr
                      key={c._id}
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
                        {String(i + 1).padStart(2, "0")}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center
                                          text-sm font-bold"
                            style={{
                              backgroundColor: style.bg,
                              color: style.color,
                            }}
                          >
                            {c.nom_corps[0]}
                          </div>
                          <span className="font-medium text-gray-900">
                            {c.nom_corps}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className="inline-flex items-center px-3 py-1 rounded-full
                                         text-xs font-bold"
                          style={{
                            backgroundColor: style.bg,
                            color: style.color,
                          }}
                        >
                          {cat?.libelle || "—"}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex gap-0.5">
                            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                              <div
                                key={n}
                                className="w-3 h-3 rounded-sm"
                                style={{
                                  backgroundColor:
                                    n <= (cat?.niveau || 0)
                                      ? style.color
                                      : "#f3f4f6",
                                }}
                              />
                            ))}
                          </div>
                          <span
                            className="text-xs font-semibold"
                            style={{ color: style.color }}
                          >
                            {cat?.niveau}/8
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 hover:bg-amber-50 hover:text-amber-600"
                            onClick={() => openEdit(c)}
                          >
                            <Pencil size={13} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 hover:bg-red-50 text-red-400 hover:text-red-600"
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

          {/* Footer catégories */}
          <div
            className="px-5 py-4 flex items-center gap-3 flex-wrap"
            style={{
              borderTop: "1px solid #f3f4f6",
              backgroundColor: "#f9fafb",
            }}
          >
            <p className="text-xs text-gray-400 mr-2">Catégories :</p>
            {categories.map((cat) => {
              const style = getCatStyle(cat.niveau);
              const nbCorps = corps.filter(
                (c) => (c.id_categorie?._id || c.id_categorie) === cat._id,
              ).length;
              return (
                <div
                  key={cat._id}
                  className="flex items-center gap-1.5 px-2.5 py-1
                                               rounded-full text-xs font-semibold"
                  style={{ backgroundColor: style.bg, color: style.color }}
                >
                  {cat.libelle}
                  {nbCorps > 0 && (
                    <span
                      className="w-4 h-4 rounded-full flex items-center justify-center
                                     text-white text-[10px] font-bold"
                      style={{ backgroundColor: style.color }}
                    >
                      {nbCorps}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "Playfair Display, serif" }}>
              {editing ? "Modifier le Corps" : "Nouveau Corps"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>
                Nom du corps <span className="text-red-500">*</span>
              </Label>
              <Input
                value={form.nom_corps}
                onChange={(e) =>
                  setForm((f) => ({ ...f, nom_corps: e.target.value }))
                }
                placeholder="Ex: Réalisateur, Technicien..."
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label>
                Catégorie correspondante <span className="text-red-500">*</span>
              </Label>
              <div className="grid grid-cols-4 gap-2">
                {categories.map((cat) => {
                  const style = getCatStyle(cat.niveau);
                  const isSelected = form.id_categorie === cat._id;
                  return (
                    <button
                      key={cat._id}
                      onClick={() =>
                        setForm((f) => ({ ...f, id_categorie: cat._id }))
                      }
                      className="flex flex-col items-center gap-1 p-2.5 rounded-xl
                                       border-2 transition-all"
                      style={{
                        borderColor: isSelected ? style.color : "#e5e7eb",
                        backgroundColor: isSelected ? style.bg : "#f9fafb",
                        color: isSelected ? style.color : "#9ca3af",
                      }}
                    >
                      <span className="font-bold text-sm">{cat.libelle}</span>
                      <span style={{ fontSize: "10px" }}>
                        Niv. {cat.niveau}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-gray-400">
                CAT 8 = niveau le plus élevé
              </p>
            </div>
            {form.nom_corps && form.id_categorie && (
              <div
                className="p-3 rounded-xl flex items-center gap-3"
                style={{ backgroundColor: "#f0f4f9" }}
              >
                <span className="text-xs text-gray-500">Aperçu :</span>
                <span className="font-semibold text-sm text-gray-900">
                  {form.nom_corps}
                </span>
                <span
                  className="ml-auto inline-flex items-center px-2.5 py-1
                                 rounded-full text-xs font-bold"
                  style={{
                    backgroundColor: getCatStyle(
                      getCategorie(form.id_categorie)?.niveau || 0,
                    ).bg,
                    color: getCatStyle(
                      getCategorie(form.id_categorie)?.niveau || 0,
                    ).color,
                  }}
                >
                  {getCategorie(form.id_categorie)?.libelle}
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
              style={{ backgroundColor: "#0f1e35" }}
              className=" text-white"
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
              Êtes-vous sûr de vouloir supprimer ce corps ?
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
