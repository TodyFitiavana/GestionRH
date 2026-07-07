import { useState, useEffect } from "react";
import { agentService } from "../services/agentService";
import {
  Calendar,
  Plus,
  Check,
  AlertCircle,
  Download,
  Search,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import toast from "react-hot-toast";

const calculateAge = (dateString) => {
  if (!dateString) return null;
  const today = new Date();
  const birthDate = new Date(dateString);
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
};

const getRetirementDate = (dateString) => {
  if (!dateString) return null;
  const birthDate = new Date(dateString);
  const retirementDate = new Date(
    birthDate.getFullYear() + 60,
    birthDate.getMonth(),
    birthDate.getDate(),
  );
  return retirementDate.toLocaleDateString("fr-FR");
};

const formatDate = (dateString) => {
  if (!dateString) return "—";
  const date = new Date(dateString);
  return date.toLocaleDateString("fr-FR");
};

const getInitials = (nom = "", prenoms = "") =>
  `${nom[0] || ""}${prenoms[0] || ""}`.toUpperCase();

export default function Retraites() {
  const [agents, setAgents] = useState([]);
  const [retirementYear, setRetirementYear] = useState(
    new Date().getFullYear(),
  );
  const [retirementAgents, setRetirementAgents] = useState([]);
  const [retiredAgents, setRetiredAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("pending");
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [confirming, setConfirming] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await agentService.getAll({ limit: 1000 });
      setAgents(res.data.data || []);
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors du chargement des agents");
      setAgents([]);
    } finally {
      setLoading(false);
    }
  };

  const loadRetirementPlanning = (year = retirementYear) => {
    try {
      const plannedAgents = agents
        .filter((agent) => agent.date_naissance)
        .filter((agent) => !agent.est_retire && agent.situation !== "retraite")
        .map((agent) => {
          const birthDate = new Date(agent.date_naissance);
          const birthYear = birthDate.getFullYear();
          const ageInSelectedYear = year - birthYear;
          return {
            ...agent,
            age: calculateAge(agent.date_naissance),
            ageInSelectedYear,
            retirementDate: getRetirementDate(agent.date_naissance),
          };
        })
        // Filtre: agents qui auront EXACTEMENT 60 ans l'année sélectionnée
        .filter((agent) => agent.ageInSelectedYear === 60)
        .sort((a, b) => a.age - b.age);

      console.log(
        "Agents filtrés pour retraite en",
        year,
        ":",
        plannedAgents.length,
      );
      setRetirementAgents(plannedAgents);
    } catch (error) {
      console.error(error);
      setRetirementAgents([]);
    }
  };

  const loadRetiredAgents = () => {
    try {
      const retired = agents
        .filter((agent) => agent.est_retire || agent.situation === "retraite")
        .map((agent) => ({
          ...agent,
          age: calculateAge(agent.date_naissance),
          retirementDate: formatDate(agent.date_retraite),
        }))
        .sort((a, b) => a.nom.localeCompare(b.nom));

      console.log("Agents retraités:", retired.length);
      setRetiredAgents(retired);
    } catch (error) {
      console.error(error);
      setRetiredAgents([]);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (agents.length > 0) {
      loadRetirementPlanning(retirementYear);
      loadRetiredAgents();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agents, retirementYear]);

  const handleConfirmRetirement = async () => {
    if (!selectedAgent) return;

    setConfirming(true);
    try {
      const res = await agentService.confirmRetirement(selectedAgent._id);
      toast.success("Retraite confirmée avec succès");
      setAgents((prev) =>
        prev.map((a) => (a._id === selectedAgent._id ? res.data.data : a)),
      );
      setConfirmDialogOpen(false);
      setSelectedAgent(null);
    } catch (error) {
      console.error(error);
      toast.error(
        error.response?.data?.message || "Erreur lors de la confirmation",
      );
    } finally {
      setConfirming(false);
    }
  };

  const openConfirmDialog = (agent) => {
    setSelectedAgent(agent);
    setConfirmDialogOpen(true);
  };

  const filteredAgents = retirementAgents.filter(
    (agent) =>
      !search ||
      agent.nom.toLowerCase().includes(search.toLowerCase()) ||
      agent.prenoms.toLowerCase().includes(search.toLowerCase()) ||
      agent.matricule.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="p-6 space-y-6">
      {/* ── Header ───────────────────────────────────────────────── */}
      <div>
        <h1
          className="text-3xl font-bold text-gray-900"
          style={{ fontFamily: "Playfair Display, serif" }}
        >
          Planification des Retraites
        </h1>
        <p className="text-gray-500 mt-1">
          Consultez et confirmez les retraites des agents
        </p>
      </div>

      {/* ── Filtres ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label className="text-sm font-semibold text-gray-700">
            Année de retraite
          </Label>
          <select
            value={retirementYear}
            onChange={(e) => setRetirementYear(Number(e.target.value))}
            className="mt-2 h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium"
          >
            {Array.from({ length: 8 }, (_, i) => retirementYear + i).map(
              (year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ),
            )}
          </select>
        </div>

        <div>
          <Label className="text-sm font-semibold text-gray-700">
            Rechercher
          </Label>
          <div className="mt-2 relative">
            <Search size={16} className="absolute left-3 top-3 text-gray-400" />
            <Input
              placeholder="Nom, prénom ou matricule..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
      </div>

      {/* ── Stats ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-gray-100">
          <CardContent className="pt-6">
            <p className="text-xs text-gray-500 uppercase tracking-wide">
              Total agents
            </p>
            <p className="text-2xl font-bold text-gray-900 mt-2">
              {agents.length}
            </p>
          </CardContent>
        </Card>

        <Card className="border-gray-100">
          <CardContent className="pt-6">
            <p className="text-xs text-gray-500 uppercase tracking-wide">
              À confirmer en {retirementYear}
            </p>
            <p className="text-2xl font-bold text-gray-900 mt-2">
              {retirementAgents.length}
            </p>
          </CardContent>
        </Card>

        <Card className="border-gray-100">
          <CardContent className="pt-6">
            <p className="text-xs text-gray-500 uppercase tracking-wide">
              Déjà retraités
            </p>
            <p className="text-2xl font-bold text-gray-900 mt-2">
              {retiredAgents.length}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* ── Onglets ────────────────────────────────────────────── */}
      <Card className="border-gray-100">
        <CardHeader className="border-b border-gray-100">
          <div className="flex gap-4">
            <button
              onClick={() => setActiveTab("pending")}
              className="px-4 py-2 font-semibold text-sm rounded-lg transition"
              style={{
                backgroundColor:
                  activeTab === "pending" ? "#c8972a" : "#f3f4f6",
                color: activeTab === "pending" ? "#fff" : "#6b7280",
              }}
            >
              À Confirmer ({retirementAgents.length})
            </button>
            <button
              onClick={() => setActiveTab("retired")}
              className="px-4 py-2 font-semibold text-sm rounded-lg transition"
              style={{
                backgroundColor:
                  activeTab === "retired" ? "#c8972a" : "#f3f4f6",
                color: activeTab === "retired" ? "#fff" : "#6b7280",
              }}
            >
              Retraités ({retiredAgents.length})
            </button>
          </div>
        </CardHeader>

        <CardContent className="pt-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-gray-400">Chargement...</div>
            </div>
          ) : activeTab === "pending" ? (
            filteredAgents.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Calendar size={32} className="text-gray-300 mb-2" />
                <p className="text-gray-400">
                  Aucun agent à confirmer pour la retraite en {retirementYear}.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAgents.map((agent) => (
                  <div
                    key={agent._id}
                    className="flex items-center justify-between p-4 rounded-lg border border-gray-100 bg-gray-50 hover:bg-gray-100 transition"
                  >
                    <div className="flex items-center gap-4 flex-1">
                      {/* Avatar */}
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0"
                        style={{ backgroundColor: "#c8972a" }}
                      >
                        {getInitials(agent.nom, agent.prenoms)}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900">
                          {agent.nom} {agent.prenoms}
                        </p>
                        <p className="text-xs text-gray-500">
                          {agent.matricule} • {agent.age} ans •{" "}
                          {agent.id_fonction?.nom_fonction || "—"}
                        </p>
                      </div>

                      {/* Dates */}
                      <div className="text-right hidden md:block">
                        <p className="text-xs text-gray-500">
                          Naissance:{" "}
                          <span className="font-semibold text-gray-900">
                            {formatDate(agent.date_naissance)}
                          </span>
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          Retraite:{" "}
                          <span className="font-semibold text-amber-600">
                            {agent.retirementDate}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    {agent.est_retire || agent.situation === "retraite" ? (
                      <div className="flex items-center gap-2 text-green-600 ml-4">
                        <Check size={18} />
                        <span className="text-xs font-semibold">Retraité</span>
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => openConfirmDialog(agent)}
                        className="ml-4"
                        style={{ backgroundColor: "#c8972a" }}
                      >
                        <Check size={16} className="mr-1" />
                        Confirmer
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )
          ) : retiredAgents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Calendar size={32} className="text-gray-300 mb-2" />
              <p className="text-gray-400">Aucun agent retraité enregistré.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {retiredAgents.map((agent) => (
                <div
                  key={agent._id}
                  className="flex items-center justify-between p-4 rounded-lg border border-gray-100 bg-gray-50 hover:bg-gray-100 transition"
                >
                  <div className="flex items-center gap-4 flex-1">
                    {/* Avatar */}
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0"
                      style={{ backgroundColor: "#4b5563" }}
                    >
                      {getInitials(agent.nom, agent.prenoms)}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900">
                        {agent.nom} {agent.prenoms}
                      </p>
                      <p className="text-xs text-gray-500">
                        {agent.matricule} • {agent.age} ans •{" "}
                        {agent.id_fonction?.nom_fonction || "—"}
                      </p>
                    </div>

                    {/* Dates */}
                    <div className="text-right hidden md:block">
                      <p className="text-xs text-gray-500">
                        Naissance:{" "}
                        <span className="font-semibold text-gray-900">
                          {formatDate(agent.date_naissance)}
                        </span>
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Retraite:{" "}
                        <span className="font-semibold text-green-600">
                          {agent.retirementDate}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Status badge */}
                  <div className="flex items-center gap-2 text-green-600 ml-4">
                    <Check size={18} />
                    <span className="text-xs font-semibold">Retraité</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Confirm Dialog ────────────────────────────────────── */}
      <Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmer la retraite</DialogTitle>
          </DialogHeader>

          {selectedAgent && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-4 rounded-lg border border-gray-100 bg-gray-50">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold shrink-0"
                  style={{ backgroundColor: "#c8972a" }}
                >
                  {getInitials(selectedAgent.nom, selectedAgent.prenoms)}
                </div>
                <div>
                  <p className="font-semibold text-gray-900">
                    {selectedAgent.nom} {selectedAgent.prenoms}
                  </p>
                  <p className="text-sm text-gray-500">
                    {selectedAgent.matricule} • {selectedAgent.age} ans
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 p-4 rounded-lg bg-blue-50">
                <div>
                  <p className="text-xs text-blue-600 font-semibold">
                    DATE NAISSANCE
                  </p>
                  <p className="text-sm font-semibold text-gray-900 mt-1">
                    {formatDate(selectedAgent.date_naissance)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-blue-600 font-semibold">
                    DATE RETRAITE
                  </p>
                  <p className="text-sm font-semibold text-amber-600 mt-1">
                    {selectedAgent.retirementDate}
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex gap-3">
                <AlertCircle size={18} className="text-amber-600 shrink-0" />
                <p className="text-sm text-amber-700">
                  Cette action changera la situation de l'agent à "retraité".
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setConfirmDialogOpen(false)}
              disabled={confirming}
            >
              Annuler
            </Button>
            <Button
              onClick={handleConfirmRetirement}
              disabled={confirming}
              style={{ backgroundColor: "#c8972a" }}
            >
              {confirming
                ? "Confirmation en cours..."
                : "Confirmer la retraite"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
