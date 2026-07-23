import { useState, useEffect } from "react";
import { agentService } from "../services/agentService";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Eye } from "lucide-react";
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
import toast from "react-hot-toast";

const SITUATION_STYLE = {
  actif: { label: "Actif", bg: "#dcfce7", color: "#16a34a" },
  absent: { label: "Absent", bg: "#fee2e2", color: "#dc2626" },
  conge: { label: "Congé", bg: "#fef3c7", color: "#d97706" },
  mission: { label: "Mission", bg: "#dbeafe", color: "#1d4ed8" },
  retraite: { label: "Retraité", bg: "#e5e7eb", color: "#4b5563" },
  retraité: { label: "Retraité", bg: "#e5e7eb", color: "#4b5563" },
};

const STATUT_STYLE = {
  ELD: { bg: "#dbeafe", color: "#1d4ed8" },
  EFA: { bg: "#f3f4f6", color: "#c8972a" },
  EFD: { bg: "#fef3c7", color: "#d97706" },
  ELT: { bg: "#ede9fe", color: "#7c3aed" },
};

const getInitials = (nom = "", prenoms = "") =>
  `${nom[0] || ""}${prenoms[0] || ""}`.toUpperCase();

export default function AgentsArchives() {
  const [agents, setAgents] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState(null);
  // const [] = useState(null);
  const [working, setWorking] = useState(false);
  const [viewAgent, setViewAgent] = useState(null);

  const loadArchived = async () => {
    setLoading(true);
    try {
      const res = await agentService.getArchived({ limit: 1000 });
      setAgents(res.data.data || []);
    } catch (err) {
      console.error(err);
      toast.error("Impossible de charger les agents archivés");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadArchived();
  }, []);

  const filtered = agents.filter((a) =>
    `${a.nom} ${a.prenoms} ${a.matricule}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  const handleRestore = async (id) => {
    setWorking(true);
    try {
      await agentService.restore(id);
      setAgents((prev) => prev.filter((agent) => agent._id !== id));
      toast.success("Agent restauré");
    } catch (err) {
      console.error(err);
      toast.error("Impossible de restaurer l'agent");
    } finally {
      setWorking(false);
    }
  };

  const handleDeletePermanent = async () => {
    if (!deleteId) return;
    setWorking(true);
    try {
      await agentService.deletePermanent(deleteId);
      setAgents((prev) => prev.filter((agent) => agent._id !== deleteId));
      toast.success("Agent supprimé définitivement");
      setDeleteId(null);
    } catch (err) {
      console.error(err);
      toast.error("Impossible de supprimer définitivement l'agent");
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            Agents supprimés / Archives
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {agents.length} agent{agents.length > 1 ? "s" : ""} archivés
          </p>
        </div>
      </div>

      <Card className="border-gray-100">
        <CardHeader className="pb-3">
          <div className="relative w-full max-w-sm">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un agent archivé..."
              className="pl-8 h-9 bg-gray-50 border-gray-200"
            />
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
                  "Agent",
                  "Matricule",
                  "Statut",
                  "Fonction",
                  "Direction",
                  "Situation",
                  "Actions",
                ].map((h) => (
                  <th
                    key={h}
                    className="text-left px-5 py-3 font-semibold text-gray-500 uppercase tracking-wide"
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
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-gray-400"
                  >
                    Chargement des agents archivés...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-gray-400"
                  >
                    Aucun agent archivé trouvé
                  </td>
                </tr>
              ) : (
                filtered.map((agent) => {
                  const statut = STATUT_STYLE[agent.id_statut?.libelle] || {};
                  const situation = SITUATION_STYLE[agent.situation] || {
                    label: agent.situation || "—",
                    bg: "#f3f4f6",
                    color: "#6b7280",
                  };
                  return (
                    <tr
                      key={agent._id}
                      className="hover:bg-gray-50 transition-colors"
                      style={{ borderBottom: "1px solid #f9fafb" }}
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                            style={{ backgroundColor: "#080c11f1" }}
                          >
                            {getInitials(agent.nom, agent.prenoms)}
                          </div>
                          <p className="font-medium text-gray-900">
                            {agent.nom} {agent.prenoms}
                          </p>
                        </div>
                      </td>
                      <td
                        className="px-5 py-3 text-gray-400"
                        style={{
                          fontFamily: "DM Mono, monospace",
                          fontSize: "12px",
                        }}
                      >
                        {agent.matricule}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold"
                          style={{
                            backgroundColor: statut.bg,
                            color: statut.color || "#1f2937",
                          }}
                        >
                          {agent.id_statut?.libelle || "—"}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-gray-600 text-xs">
                        {agent.id_fonction?.nom_fonction || "—"}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold"
                          style={{
                            backgroundColor: "#fdf0d0",
                            color: "#a07020",
                          }}
                        >
                          {agent.id_direction?.nom_direction ||
                            agent.id_service?.id_direction?.code_direction ||
                            "—"}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold"
                          style={{
                            backgroundColor: situation.bg,
                            color: situation.color,
                          }}
                        >
                          {situation.label}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:bg-emerald-50 hover:text-emerald-600"
                            title="Restaurer"
                            onClick={() => handleRestore(agent._id)}
                            disabled={working}
                          >
                            <span className="text-emerald-600 font-bold">
                              ↩
                            </span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:bg-sky-50 hover:text-sky-600"
                            title="Voir"
                            onClick={() => setViewAgent(agent)}
                          >
                            <Eye size={14} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:bg-red-50 text-red-400 hover:text-red-600"
                            title="Supprimer définitivement"
                            onClick={() => setDeleteId(agent._id)}
                          >
                            <span className="text-red-600 font-bold">×</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={!!viewAgent} onOpenChange={() => setViewAgent(null)}>
        <DialogContent className="max-w-lg bg-white">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-[#c8972a]">
              Informations agent
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm text-gray-700">
            <p className="font-medium text-gray-900">
              {viewAgent?.nom} {viewAgent?.prenoms}
            </p>
            <p>
              <strong>Matricule:</strong> {viewAgent?.matricule || "—"}
            </p>
            <p>
              <strong>Statut:</strong> {viewAgent?.id_statut?.libelle || "—"}
            </p>
            <p>
              <strong>Fonction:</strong>{" "}
              {viewAgent?.id_fonction?.nom_fonction || "—"}
            </p>
            <p>
              <strong>Direction / Service:</strong>{" "}
              {viewAgent?.id_direction?.nom_direction ||
                viewAgent?.id_service?.id_direction?.code_direction ||
                "—"}
            </p>
            <p>
              <strong>Situation:</strong> {viewAgent?.situation || "—"}
            </p>
            <p>
              <strong>Date archivage:</strong>{" "}
              {viewAgent?.archivedAt
                ? String(viewAgent.archivedAt).substring(0, 10)
                : "—"}
            </p>
          </div>
          <DialogFooter>
            <Button onClick={() => setViewAgent(null)}>Fermer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer définitivement</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action supprimera l'agent de manière permanente. Voulez-vous
              continuer ?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteId(null)}>
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeletePermanent}
              className="bg-red-500"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
