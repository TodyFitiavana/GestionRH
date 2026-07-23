import { useState, useEffect } from "react";
import { missionService } from "../services/referentielService";
import { agentService } from "../services/agentService";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Loader2, Edit, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

const STATUT_MISSION = {
  planifiee: { label: "Planifiée", variant: "secondary" },
  en_cours: { label: "En cours", variant: "default" },
  termine: { label: "Terminée", variant: "outline" },
};

const emptyForm = {
  id_agent: "",
  localisation: "",
  objet: "",
  date_deb: "",
  date_fin: "",
  type: "",
};

export default function Missions() {
  const [missions, setMissions] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [agentSearch, setAgentSearch] = useState("");
  const [editingId, setEditingId] = useState(null);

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
      const [mRes, aRes] = await Promise.all([
        missionService.getAll(),
        agentService.getAll({ limit: 1000 }),
      ]);
      setMissions(mRes.data.data);
      setAgents(aRes.data.data);
    } catch {
      toast.error("Erreur lors du chargement des missions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, []);

  const openCreate = () => {
    setForm(emptyForm);
    setAgentSearch("");
    setEditingId(null);
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.localisation || !form.objet || !form.date_deb || !form.date_fin) {
      toast.error(
        "Tous les champs marqués d'une astérisque (*) sont obligatoires",
      );
      return;
    }

    try {
      const payload = {
        localisation: form.localisation,
        objet: form.objet,
        date_deb: form.date_deb,
        date_fin: form.date_fin,
        type: form.type || "Nationale",
        agents: form.id_agent ? [form.id_agent] : [],
        statut: "planifiee",
      };

      if (editingId) {
        await missionService.update(editingId, payload);
        toast.success("Mission modifiée");
      } else {
        await missionService.create(payload);
        toast.success("Mission créée");
      }

      setOpen(false);
      setForm(emptyForm);
      setAgentSearch("");
      setEditingId(null);
      loadData();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          (editingId
            ? "Erreur lors de la modification"
            : "Erreur lors de la création"),
      );
    }
  };

  const handleEdit = (m) => {
    const agentId =
      m.agents && m.agents.length > 0
        ? String(m.agents[0]._id || m.agents[0])
        : "";
    const agentName =
      m.agents && m.agents.length > 0
        ? `${m.agents[0].nom} ${m.agents[0].prenoms}`
        : "";
    setForm({
      id_agent: agentId,
      localisation: m.localisation || "",
      objet: m.objet || "",
      date_deb: m.date_deb ? m.date_deb.substring(0, 10) : "",
      date_fin: m.date_fin ? m.date_fin.substring(0, 10) : "",
      type: m.type || "",
    });
    setAgentSearch(agentName);
    setEditingId(m._id);
    setOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Confirmer la suppression de cette mission ?")) return;
    try {
      await missionService.remove(id);
      toast.success("Mission supprimée");
      loadData();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Erreur lors de la suppression",
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500 mt-0.5">
            {missions.length} missions enregistrées
          </p>
        </div>
        <Button
          onClick={openCreate}
          style={{ backgroundColor: "#080c11f1" }}
          className="text-white animate-fade-in"
        >
          <Plus size={16} className="mr-2" /> Nouvelle Mission
        </Button>
      </div>

      <Card>
        <CardContent className="p-0 ">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="animate-spin text-gray-400" size={28} />
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  {[
                    "Destination",
                    "Objet",
                    "Du",
                    "Au",
                    "Type",
                    "Agents",
                    "Statut",
                    "Actions",
                  ].map((h) => (
                    <th
                      key={h}
                      className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {missions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-12 text-center text-gray-400"
                    >
                      Aucune mission enregistrée
                    </td>
                  </tr>
                ) : (
                  missions.map((m) => {
                    const s = STATUT_MISSION[m.statut] || {
                      label: m.statut,
                      variant: "outline",
                    };
                    return (
                      <tr
                        key={m._id}
                        className="border-b border-gray-50 hover:bg-gray-50"
                      >
                        <td className="px-4 py-3 font-medium text-gray-900">
                          {m.localisation}
                        </td>
                        <td className="px-4 py-3 text-gray-700 break-words whitespace-normal max-w-[280px]">
                          {m.objet}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-500">
                          {m.date_deb ? m.date_deb.substring(0, 10) : ""}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-500">
                          {m.date_fin ? m.date_fin.substring(0, 10) : ""}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              m.type === "Internationale"
                                ? "default"
                                : "secondary"
                            }
                          >
                            {m.type}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-600">
                          {m.agents && m.agents.length > 0 ? (
                            m.agents
                              .map((a) => `${a.nom} ${a.prenoms}`)
                              .join(", ")
                          ) : (
                            <span className="text-gray-400 italic">Aucun</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={s.variant}>{s.label}</Badge>
                        </td>
                        <td className="px-4 py-3 flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEdit(m)}
                            title="Modifier"
                          >
                            <Edit size={14} />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(m._id)}
                            title="Supprimer"
                          >
                            <Trash2 size={14} className="text-red-500" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg bg-gray-50">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Modifier Mission" : "Nouvelle Mission"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2 space-y-1.5 mb-15">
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
            </div>
            <div className="space-y-1.5">
              <Label>Destination *</Label>
              <Input
                value={form.localisation}
                onChange={(e) =>
                  setForm((f) => ({ ...f, localisation: e.target.value }))
                }
                placeholder="Ville / Pays"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select
                value={form.type}
                onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Type..." />
                </SelectTrigger>
                <SelectContent className="bg-white w-max">
                  <SelectItem value="Nationale">Nationale</SelectItem>
                  <SelectItem value="Internationale">Internationale</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Objet *</Label>
              <Input
                value={form.objet}
                onChange={(e) =>
                  setForm((f) => ({ ...f, objet: e.target.value }))
                }
                placeholder="Objet de la mission"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Date départ *</Label>
              <Input
                type="date"
                value={form.date_deb}
                onChange={(e) =>
                  setForm((f) => ({ ...f, date_deb: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Date retour *</Label>
              <Input
                type="date"
                value={form.date_fin}
                onChange={(e) =>
                  setForm((f) => ({ ...f, date_fin: e.target.value }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setOpen(false);
                setAgentSearch("");
                setEditingId(null);
              }}
            >
              Annuler
            </Button>
            <Button
              onClick={handleSave}
              style={{ backgroundColor: "#080c11f1" }}
              className="text-white"
            >
              {editingId ? "Enregistrer" : "Créer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
