import { useState, useEffect, useRef } from "react";
import { agentService } from "../services/agentService";
import api from "../services/api";
import {
  statutService,
  gradeService,
  echelonService,
  fonctionService,
  directionService,
  serviceService,
  corpsService,
  categorieService,
} from "../services/referentielService";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  Eye,
  Pencil,
  Trash2,
  Phone,
  Calendar,
  MapPin,
  Briefcase,
  TrendingUp,
  Palmtree,
  CalendarOff,
  Plane,
  FileText,
  Upload,
  X,
  File,
  Download,
  Trash,
  User,
  Check,
  AlertCircle,
} from "lucide-react";
import * as XLSX from "xlsx";
import toast from "react-hot-toast";

// ── Helpers visuels ───────────────────────────────────────────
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

// ── Types de documents ────────────────────────────────────────
const DOC_TYPES = [
  "Arrêté de nomination",
  "Contrat de travail",
  "Diplôme",
  "Certificat",
  "Attestation des reussites",
  "Certificat médical",
  "Ordre de mission",
  "Fiche de paie",
  "CIN / Pièce d'identité",
  "Autre",
];

const DOC_ICON_STYLE = {
  pdf: { bg: "#fee2e2", color: "#dc2626", icon: "📄" },
  doc: { bg: "#dbeafe", color: "#1d4ed8", icon: "📝" },
  docx: { bg: "#dbeafe", color: "#1d4ed8", icon: "📝" },
  xls: { bg: "#f3f4f6", color: "#c8972a", icon: "📊" },
  xlsx: { bg: "#f3f4f6", color: "#c8972a", icon: "📊" },
  jpg: { bg: "#fef3c7", color: "#d97706", icon: "🖼️" },
  jpeg: { bg: "#fef3c7", color: "#d97706", icon: "🖼️" },
  png: { bg: "#fef3c7", color: "#d97706", icon: "🖼️" },
};

const getDocStyle = (nom) => {
  const ext = nom?.split(".").pop()?.toLowerCase() || "";
  return DOC_ICON_STYLE[ext] || { bg: "#f3f4f6", color: "#6b7280", icon: "📎" };
};

const getInitials = (nom = "", prenoms = "") =>
  `${nom[0] || ""}${prenoms[0] || ""}`.toUpperCase();

const formatDate = (dateString) => {
  if (!dateString) return "—";
  const date = new Date(dateString);
  return date.toLocaleDateString("fr-FR");
};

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

const getSelectedLabel = (id, items, labelField = "libelle") => {
  if (!id) return null;
  const item = items.find(
    (i) => String(i._id) === String(id) || String(i.id) === String(id),
  );
  return item ? item[labelField] : null;
};

const getLeaveDurationDays = (conge) => {
  if (!conge?.date_deb || !conge?.date_fin) return 0;
  const start = new Date(conge.date_deb);
  const end = new Date(conge.date_fin);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const diffDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
  return diffDays > 0 ? diffDays : 0;
};

const getLeavesTaken = (conges) => {
  if (!Array.isArray(conges)) return 0;
  return conges
    .filter((c) => c.statut !== "refuse")
    .reduce((sum, c) => sum + getLeaveDurationDays(c), 0);
};

const _getTotalAccorde = (agent) => {
  const available = agent?.solde_conge ?? 30;
  const taken = agent?.conge_pris ?? 0;
  return available + taken;
};

const ANNUAL_ABSENCE_ALLOWANCE = 20;

const getAbsenceDaysInYear = (absence, year) => {
  if (!absence?.date_deb && !absence?.date) return 0;
  const start = new Date(absence.date_deb || absence.date);
  if (Number.isNaN(start.getTime())) return 0;
  const days = Number(absence.nombre_jours || 1);
  if (days <= 0) return 0;

  const end = new Date(start);
  end.setDate(end.getDate() + days - 1);
  const yearStart = new Date(year, 0, 1);
  const yearEnd = new Date(year, 11, 31, 23, 59, 59, 999);
  const from = start > yearStart ? start : yearStart;
  const to = end < yearEnd ? end : yearEnd;

  if (from > to) return 0;
  return Math.round((to - from) / (1000 * 60 * 60 * 24)) + 1;
};

const getAbsencesTakenThisYear = (absences) => {
  if (!Array.isArray(absences)) return 0;
  const currentYear = new Date().getFullYear();
  return absences.reduce(
    (sum, absence) => sum + getAbsenceDaysInYear(absence, currentYear),
    0,
  );
};

const getAbsenceBalance = (absences) =>
  Math.max(0, ANNUAL_ABSENCE_ALLOWANCE - getAbsencesTakenThisYear(absences));

const getEffectiveSituation = (agent) => {
  if (!agent) return "actif";
  const now = new Date();
  const conges = agent.conges || [];
  const activeLeave = conges.find((c) => {
    if (!c.date_deb || !c.date_fin) return false;
    if (c.statut !== "en_cours") return false;
    const start = new Date(c.date_deb);
    const end = new Date(c.date_fin);
    return start <= now && now <= end;
  });
  if (activeLeave) return "conge";
  return agent.situation || "actif";
};

const emptyForm = {
  matricule: "",
  nom: "",
  prenoms: "",
  sexe: "",
  date_naissance: "",
  cin: "",
  adresse: "",
  tel: "",
  date_recrutement: "",
  date_nomination: "",
  date_echelon: "",
  id_statut: "",
  id_grade: "",
  id_echelon: "",
  id_corps: "",
  id_categorie: "",
  id_fonction: "",
  id_service: "",
  id_direction: "",
  affectation: "",
};

// ── Composant Timeline ────────────────────────────────────────
const formatHistoryValue = (value, field) => {
  if (value === undefined || value === null || value === "") {
    return "—";
  }

  if (
    ["date_naissance", "date_nomination", "date_recrutement"].includes(field)
  ) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleDateString("fr-FR");
  }
  return String(value);
};

const getHistoryFieldLabel = (field) => {
  switch (field) {
    case "nom":
      return "Nom";
    case "prenoms":
      return "Prénom(s)";
    case "date_naissance":
      return "Date de naissance";
    case "cin":
      return "CIN";
    case "adresse":
      return "Adresse";
    case "tel":
      return "Téléphone";
    case "date_nomination":
      return "Date de nomination";
    case "date_echelon":
      return "Date d'échelon";
    case "date_recrutement":
      return "Date de recrutement";
    case "id_grade":
      return "Grade";
    case "id_statut":
      return "Statut";
    case "id_service":
      return "Service";
    case "id_direction":
      return "Direction";
    default:
      return field;
  }
};

const TimelineItem = ({
  date,
  titre,
  desc,
  color = "#ef4444",
  onDelete,
  showDelete = false,
  details,
}) => (
  <div className="relative pl-6 pb-5 last:pb-0">
    <div
      className="absolute left-1.5 top-3 bottom-0 w-px last:hidden"
      style={{ backgroundColor: "#f3f4f6" }}
    />
    <div
      className="absolute left-0 top-1.5 w-3 h-3 rounded-full
                 border-2 border-white shadow-sm"
      style={{ backgroundColor: color }}
    />
    <p
      className="text-xs text-gray-400 mb-0.5"
      style={{ fontFamily: "DM Mono, monospace" }}
    >
      {date}
    </p>
    <div className="flex items-start justify-between gap-2">
      <div className="flex-1">
        <p className="text-sm font-semibold text-gray-900">{titre}</p>
        {desc && (
          <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{desc}</p>
        )}
        {details && (
          <div className="text-xs text-gray-500 mt-2 space-y-1">
            {details.champ && (
              <p className="font-medium text-gray-600">
                {getHistoryFieldLabel(details.champ)}
              </p>
            )}
            {(details.ancien !== undefined ||
              details.nouveau !== undefined) && (
              <p className="leading-relaxed">
                <span className="font-semibold text-gray-700">
                  {formatHistoryValue(details.ancien, details.champ)}
                </span>
                <span className="mx-1">→</span>
                <span className="font-semibold text-gray-900">
                  {formatHistoryValue(details.nouveau, details.champ)}
                </span>
              </p>
            )}
          </div>
        )}
      </div>
      {showDelete && onDelete && (
        <button
          onClick={onDelete}
          className="text-[11px] text-red-500 hover:text-red-700 transition-colors"
        >
          Supprimer
        </button>
      )}
    </div>
  </div>
);

// ── Modal Carrière ────────────────────────────────────────────
const CarriereModal = ({
  agent,
  open,
  onClose,
  onRetirementConfirmed,
  onAgentUpdated,
  grades,
  statuts,
  services,
  directions,
}) => {
  const [activeTab, setActiveTab] = useState("profil");
  const [documents, setDocuments] = useState([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    type: "",
    fichier: null,
    commentaire: "",
  });
  const [deleteDocId, setDeleteDocId] = useState(null);
  const [selectedHistoryEntry, setSelectedHistoryEntry] = useState(null);
  const [retirementConfirmOpen, setRetirementConfirmOpen] = useState(false);
  const [confirmingRetirement, setConfirmingRetirement] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (agent) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDocuments(agent.documents || []);
    }
  }, [agent]);

  if (!agent) return null;

  // ── Helper: Vérifier si agent peut être retraité ──────────────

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

  const isEligibleForRetirement = () => {
    if (!agent.date_naissance) return false;
    if (agent.est_retire || agent.situation === "retraite") return false;
    const age = calculateAge(agent.date_naissance);
    return age >= 60;
  };

  // ── Confirmer la retraite ─────────────────────────────────────
  const handleConfirmRetirement = async () => {
    setConfirmingRetirement(true);
    try {
      const res = await agentService.confirmRetirement(agent._id);
      toast.success("Retraite de l'agent confirmée - Situation: Retraité");
      setRetirementConfirmOpen(false);
      if (onRetirementConfirmed) {
        onRetirementConfirmed(res.data.data);
      }
      // Fermer la modal après un court délai pour voir le message toast
      setTimeout(() => {
        onClose();
      }, 800);
    } catch (error) {
      console.error(error);
      toast.error(
        error.response?.data?.message || "Erreur lors de la confirmation",
      );
    } finally {
      setConfirmingRetirement(false);
    }
  };

  const avancements = agent.avancements || [];
  const conges = agent.conges || [];
  const absences = agent.absences || [];
  const missions = agent.missions || [];
  const profileDocumentComments = (documents || []).filter(
    (doc) =>
      ["Diplôme", "Certificat", "Attestation des reussites"].includes(
        doc.type,
      ) && doc.commentaire?.trim(),
  );
  const absenceDaysThisYear = getAbsencesTakenThisYear(absences);
  const absenceBalance = getAbsenceBalance(absences);

  const resolveHistoryReferenceValue = (field, value) => {
    if (!value) return value;
    const refs = { grades, statuts, services, directions };
    const fieldMap = {
      id_grade: { items: refs.grades, labelField: "nom_grade" },
      id_statut: { items: refs.statuts, labelField: "libelle" },
      id_service: { items: refs.services, labelField: "nom_service" },
      id_direction: { items: refs.directions, labelField: "nom_direction" },
    };
    const config = fieldMap[field];
    if (!config) return value;
    return getSelectedLabel(value, config.items, config.labelField) || value;
  };

  // Ouvre la confirmation de suppression (AlertDialog)
  const handleDeleteHistoryEntry = (entry) => {
    setSelectedHistoryEntry(entry);
  };

  // Confirme et supprime l'entrée d'historique
  const confirmDeleteHistoryEntry = async () => {
    if (!selectedHistoryEntry) return;
    try {
      const id = selectedHistoryEntry._id || selectedHistoryEntry.id;
      const res = await agentService.removeHistoryEntry(agent._id, id);
      toast.success("Entrée d’historique supprimée");
      setSelectedHistoryEntry(null);
      if (onAgentUpdated) {
        onAgentUpdated(res.data.data);
      }
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de la suppression de l’historique");
    }
  };

  const parcoursHistory = [
    ...(Array.isArray(agent.historique_parcours)
      ? agent.historique_parcours
      : []),
    ...(Array.isArray(agent.historique_statut) ? agent.historique_statut : []),
    ...(Array.isArray(agent.historique_affectation)
      ? agent.historique_affectation
      : []),
    ...(avancements || []).map((av) => ({
      type: "grade",
      date: av.date_avancement || av.date,
      title: `Avancement — ${av.id_grade?.nom_grade || av.grade?.nom_grade || "Grade"}`,
      description:
        av.decision ||
        `Changement de grade enregistré${av.id_grade?.nom_grade ? ` vers ${av.id_grade.nom_grade}` : ""}`,
      color: "#ef4444",
    })),
  ]
    .filter((entry) => entry?.date)
    .map((entry) => {
      const resolvedDetails = entry.details
        ? {
            ...entry.details,
            ancien:
              entry.details.champ &&
              ["id_grade", "id_statut", "id_service", "id_direction"].includes(
                entry.details.champ,
              )
                ? resolveHistoryReferenceValue(
                    entry.details.champ,
                    entry.details.ancien,
                  )
                : entry.details.ancien,
            nouveau:
              entry.details.champ &&
              ["id_grade", "id_statut", "id_service", "id_direction"].includes(
                entry.details.champ,
              )
                ? resolveHistoryReferenceValue(
                    entry.details.champ,
                    entry.details.nouveau,
                  )
                : entry.details.nouveau,
          }
        : entry.details;

      return {
        ...entry,
        details: resolvedDetails,
        title: entry.title || "Évolution du parcours",
        description: entry.description || "Évolution enregistrée",
        color:
          entry.type === "statut"
            ? "#c8972a"
            : entry.type === "affectation"
              ? "#3b82f6"
              : "#ef4444",
      };
    });

  if (agent.date_recrutement) {
    parcoursHistory.unshift({
      type: "statut",
      date: agent.date_recrutement,
      title: `Statut initial — ${agent.id_statut?.libelle || "—"}`,
      description: "Statut au moment de l’intégration",
      color: "#c8972a",
    });
  }

  if (agent.date_nomination || agent.date_recrutement) {
    parcoursHistory.unshift({
      type: "affectation",
      date: agent.date_nomination || agent.date_recrutement,
      title: `Affectation — ${agent.id_service?.nom_service || "Service non défini"}`,
      description: `Fonction : ${agent.id_fonction?.nom_fonction || "—"} • Direction : ${agent.id_direction?.nom_direction || agent.id_service?.id_direction?.nom_direction || "—"}`,
      color: "#3b82f6",
    });
  }

  if (
    agent.id_grade?.nom_grade &&
    !parcoursHistory.some((entry) => entry.title?.includes("Grade actuel"))
  ) {
    parcoursHistory.unshift({
      type: "grade",
      date: agent.date_nomination || agent.date_recrutement,
      title: `Grade actuel — ${agent.id_grade.nom_grade}`,
      description: "Grade actuellement affecté à l’agent",
      color: "#ef4444",
    });
  }

  parcoursHistory.sort((a, b) => {
    const dateA = new Date(a.date || 0).getTime();
    const dateB = new Date(b.date || 0).getTime();
    return dateB - dateA;
  });

  const currentLeaveBalance =
    agent.solde_conge !== undefined ? agent.solde_conge : 30;
  const totalLeaveTaken = getLeavesTaken(conges);
  const totalLeaveAllowed = currentLeaveBalance + (agent.conge_pris || 0);
  const _leaveBalance = Math.max(0, totalLeaveAllowed - totalLeaveTaken);

  const effectiveSituation = getEffectiveSituation(agent);
  const sit = SITUATION_STYLE[effectiveSituation] || SITUATION_STYLE.actif;
  const statut = STATUT_STYLE[agent.id_statut?.libelle] || {};

  const TABS = [
    { id: "profil", label: "Profil", icon: User },
    { id: "carriere", label: "Carrière", icon: TrendingUp },
    {
      id: "absences",
      label: "Absences",
      icon: CalendarOff,
      count: absences.length,
    },
    { id: "conges", label: "Congés", icon: Palmtree, count: conges.length },
    { id: "missions", label: "Missions", icon: Plane, count: missions.length },

    {
      id: "documents",
      label: "Documents",
      icon: FileText,
      count: documents.length,
    },
  ];

  // ── Upload document ───────────────────────────────────────
  const handleUpload = async () => {
    if (!uploadForm.type || !uploadForm.fichier) {
      toast.error("Veuillez sélectionner un type et un fichier");
      return;
    }
    const formData = new FormData();
    formData.append("fichier", uploadForm.fichier);
    formData.append("type", uploadForm.type);
    formData.append("commentaire", uploadForm.commentaire || "");
    formData.append("id_agent", agent._id);

    try {
      const res = await api.post("/documents", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setDocuments((prev) => [...prev, res.data.data]);
      toast.success("Document importé avec succès");
      setUploadOpen(false);
      setUploadForm({ type: "", fichier: null, commentaire: "" });
      setActiveTab("documents");
    } catch (err) {
      console.error(err);
      toast.error(
        err.response?.data?.message || "Erreur lors de l'importation",
      );
    }
  };

  const handleDeleteDoc = async () => {
    try {
      await api.delete(`/documents/${deleteDocId}`);
      setDocuments((prev) =>
        prev.filter((d) => (d._id || d.id) !== deleteDocId),
      );
      toast.success("Document supprimé");
      setDeleteDocId(null);
    } catch (err) {
      console.error(err);
      toast.error("Erreur lors de la suppression");
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent
          className="p-0 gap-0 overflow-hidden"
          style={{
            width: "800px",
            maxWidth: "95vw",
            height: "85vh", // ← hauteur FIXE
            maxHeight: "85vh",
            display: "flex",
            flexDirection: "column", // ← layout vertical fixe
          }}
        >
          {/* ── Header agent — hauteur fixe ─────────────────── */}
          <div
            className="shrink-0 p-6 relative"
            style={{ backgroundColor: "#080c11f1" }}
          >
            {/* Bouton fermer — géré par shadcn */}

            <div className="flex items-center gap-4">
              {/* Avatar */}
              <div
                className="w-16 h-16 rounded-full flex items-center
                   justify-center text-white text-xl font-bold
                   shrink-0 border-2"
                style={{
                  backgroundColor: "#ef4444",
                  borderColor: "rgba(255,255,255,0.2)",
                }}
              >
                {getInitials(agent.nom, agent.prenoms)}
              </div>

              {/* Infos */}
              <div className="flex-1 min-w-0">
                <h2
                  className="text-white font-bold text-lg leading-tight"
                  style={{ fontFamily: "Playfair Display, serif" }}
                >
                  {agent.nom} {agent.prenoms}
                </h2>
                <p
                  className="text-white/50 text-xs mt-0.5"
                  style={{ fontFamily: "DM Mono, monospace" }}
                >
                  {agent.matricule}{" "}
                  {agent.date_naissance &&
                    `• ${calculateAge(agent.date_naissance)} ans`}
                </p>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <span
                    className="inline-flex items-center px-2 py-0.5
                       rounded-full text-xs font-bold"
                    style={{ backgroundColor: statut.bg, color: statut.color }}
                  >
                    {agent.id_statut?.libelle}
                  </span>
                  <span
                    className="inline-flex items-center px-2 py-0.5
                       rounded-full text-xs font-semibold"
                    style={{ backgroundColor: sit.bg, color: sit.color }}
                  >
                    {sit.label}
                  </span>
                  {isEligibleForRetirement() && (
                    <Button
                      size="sm"
                      onClick={() => setRetirementConfirmOpen(true)}
                      className="ml-auto text-white"
                      style={{ backgroundColor: "#fbbf24" }}
                    >
                      <Check size={14} className="mr-1" />
                      Confirmer retraite
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Meta infos */}
            <div className="grid grid-cols-4 gap-2 mt-4">
              {[
                {
                  icon: Briefcase,
                  label: agent.id_fonction?.nom_fonction || "—",
                  sub: "Fonction",
                },
                {
                  icon: MapPin,
                  label:
                    agent.id_direction?.nom_direction ||
                    agent.id_service?.id_direction?.nom_direction ||
                    "—",
                  sub: "Direction",
                },
                {
                  icon: Calendar,
                  label: formatDate(agent.date_recrutement),
                  sub: "Recruté le",
                },
                { icon: Phone, label: agent.tel || "—", sub: "Téléphone" },
              ].map((info, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 p-2.5 rounded-xl"
                  style={{ backgroundColor: "rgba(255,255,255,0.06)" }}
                >
                  <info.icon
                    size={13}
                    style={{ color: "#ef4444" }}
                    className="shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-white text-xs font-medium truncate">
                      {info.label}
                    </p>
                    <p className="text-white/40" style={{ fontSize: "10px" }}>
                      {info.sub}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Tabs — hauteur fixe ──────────────────────────── */}
          <div className="shrink-0 flex border-b border-gray-200 bg-white">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="flex items-center gap-1.5 py-3 text-xs
                   font-semibold whitespace-nowrap
                   transition-colors border-b-2 -mb-px flex-1
                   justify-center"
                style={
                  activeTab === tab.id
                    ? { borderColor: "#ef4444", color: "#080c11f1" }
                    : { borderColor: "transparent", color: "#9ca3af" }
                }
              >
                <tab.icon size={13} />
                {tab.label}
                {tab.count > 0 && (
                  <span
                    className="text-[10px] font-bold px-1.5 py-0.5
                       rounded-full ml-0.5"
                    style={{
                      backgroundColor:
                        tab.id === "absences"
                          ? "#fee2e2"
                          : tab.id === "documents"
                            ? "#e8edf3"
                            : "#f3f4f6",
                      color:
                        tab.id === "absences"
                          ? "#dc2626"
                          : tab.id === "documents"
                            ? "#080c11f1"
                            : "#6b7280",
                    }}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* ── Contenu — prend tout l'espace restant + scroll ── */}
          <div
            className="flex-1 overflow-y-auto bg-gray-50 p-5"
            style={{ overflowX: "hidden" }}
          >
            {/* ... tout le contenu des tabs reste identique ... */}

            {/* ── Profil ───────────────────────────────────────── */}
            {activeTab === "profil" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Card 1: Informations Personnelles */}
                  <div className="p-4 rounded-xl border border-gray-100 bg-white">
                    <div className="flex items-center gap-2 border-b border-gray-100 pb-2.5 mb-3">
                      <User size={15} style={{ color: "#ef4444" }} />
                      <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wide">
                        Informations Personnelles
                      </h3>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: "Matricule", value: agent.matricule },
                        { label: "Nom", value: agent.nom },
                        { label: "Prénom(s)", value: agent.prenoms },
                        {
                          label: "Sexe",
                          value:
                            agent.sexe === "M"
                              ? "Masculin"
                              : agent.sexe === "F"
                                ? "Féminin"
                                : "—",
                        },
                        {
                          label: "Date de naissance",
                          value: agent.date_naissance
                            ? `${formatDate(agent.date_naissance)} (${calculateAge(agent.date_naissance)} ans)`
                            : "—",
                        },
                        { label: "N° CIN", value: agent.cin },
                        { label: "Téléphone", value: agent.tel },
                        {
                          label: "Adresse",
                          value: agent.adresse,
                          fullWidth: true,
                        },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className={item.fullWidth ? "col-span-2" : ""}
                        >
                          <p className="text-xs text-gray-400 mb-0.5">
                            {item.label}
                          </p>
                          <p className="text-sm font-medium text-gray-900">
                            {item.value || "—"}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Card 2: Recrutement */}
                  <div className="p-4 rounded-xl border border-gray-100 bg-white">
                    <div className="flex items-center gap-2 border-b border-gray-100 pb-2.5 mb-3">
                      <Briefcase size={15} style={{ color: "#ef4444" }} />
                      <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wide">
                        Recrutement & Statut
                      </h3>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        {
                          label: "Date recrutement",
                          value: formatDate(agent.date_recrutement),
                        },
                        {
                          label: "Date de nomination",
                          value: formatDate(agent.date_nomination),
                        },
                      ].map((item) => (
                        <div key={item.label}>
                          <p className="text-xs text-gray-400 mb-0.5">
                            {item.label}
                          </p>
                          <p className="text-sm font-medium text-gray-900">
                            {item.value || "—"}
                          </p>
                        </div>
                      ))}
                      <div>
                        <p className="text-xs text-gray-400 mb-0.5">Statut</p>
                        <span
                          className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold mt-1"
                          style={{
                            backgroundColor: statut.bg,
                            color: statut.color,
                          }}
                        >
                          {agent.id_statut?.libelle || "—"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-gray-100 bg-white">
                    <div className="flex items-center gap-2 border-b border-gray-100 pb-2.5 mb-3">
                      <CalendarOff size={15} style={{ color: "#dc2626" }} />
                      <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wide">
                        Absences annuelles
                      </h3>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <p className="text-[10px] text-gray-400 uppercase font-semibold">
                          Total Accordé
                        </p>
                        <p className="text-xs font-bold text-gray-700 mt-0.5">
                          {ANNUAL_ABSENCE_ALLOWANCE} j
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-400 uppercase font-semibold">
                          Absence Pris
                        </p>
                        <p className="text-xs font-bold text-red-600 mt-0.5">
                          {absenceDaysThisYear} j
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-400 uppercase font-semibold">
                          Solde Restant
                        </p>
                        <p className="text-xs font-bold text-green-600 mt-0.5">
                          {absenceBalance} j
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-3">
                      Renouvellement chaque année civile.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl border border-gray-100 bg-white md:col-span-2">
                    <div className="flex items-center gap-2 border-b border-gray-100 pb-2.5 mb-3">
                      <Calendar size={15} style={{ color: "#2563eb" }} />
                      <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wide">
                        Soldes de congés annuels
                      </h3>
                    </div>
                    {agent.solde_conge_par_annee &&
                    agent.solde_conge_par_annee.length > 0 ? (
                      (() => {
                        const YEARS = agent.solde_conge_par_annee
                          .slice()
                          .sort((a, b) => Number(b.annee) - Number(a.annee));
                        // display fixed solde = 30 per year, compute pris and restant
                        const DISPLAYED = YEARS.filter(
                          (entry) => 30 - (entry.pris || 0) > 0,
                        );
                        const totalSolde = DISPLAYED.length * 30;
                        const totalPris = DISPLAYED.reduce(
                          (sum, entry) => sum + (entry.pris || 0),
                          0,
                        );
                        const totalRestant = Math.max(
                          0,
                          totalSolde - totalPris,
                        );

                        if (DISPLAYED.length === 0) {
                          return (
                            <p className="text-sm text-gray-500">
                              Aucun solde annuel restant à afficher
                            </p>
                          );
                        }

                        return (
                          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
                            <table className="w-full text-sm">
                              <thead className="bg-gray-50">
                                <tr>
                                  <th className="px-4 py-3 text-left text-xs uppercase text-gray-500">
                                    Année
                                  </th>
                                  <th className="px-4 py-3 text-left text-xs uppercase text-gray-500">
                                    Solde
                                  </th>
                                  <th className="px-4 py-3 text-left text-xs uppercase text-gray-500">
                                    Pris
                                  </th>
                                  <th className="px-4 py-3 text-left text-xs uppercase text-gray-500">
                                    Restant
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {DISPLAYED.map((entry) => (
                                  <tr
                                    key={entry.annee}
                                    className="border-t border-gray-100"
                                  >
                                    <td className="px-4 py-3 text-gray-700">
                                      {entry.annee}
                                    </td>
                                    <td className="px-4 py-3 text-gray-700">
                                      30 j
                                    </td>
                                    <td className="px-4 py-3 text-gray-700">
                                      {entry.pris || 0} j
                                    </td>
                                    <td className="px-4 py-3 text-gray-700">
                                      {Math.max(0, 30 - (entry.pris || 0))} j
                                    </td>
                                  </tr>
                                ))}
                                <tr className="border-t border-gray-100 bg-gray-50">
                                  <td className="px-4 py-3 font-semibold text-gray-900">
                                    Total
                                  </td>
                                  <td className="px-4 py-3 font-semibold text-gray-900">
                                    {totalSolde} j
                                  </td>
                                  <td className="px-4 py-3 font-semibold text-gray-900">
                                    {totalPris} j
                                  </td>
                                  <td className="px-4 py-3 font-semibold text-gray-900">
                                    {totalRestant} j
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        );
                      })()
                    ) : (
                      <p className="text-sm text-gray-500">
                        Aucun solde annuel défini pour cet agent.
                      </p>
                    )}
                  </div>

                  {/* Card 3: Classification */}
                  <div className="p-4 rounded-xl border border-gray-100 bg-white md:col-span-2">
                    <div className="flex items-center gap-2 border-b border-gray-100 pb-2.5 mb-3">
                      <TrendingUp size={15} style={{ color: "#ef4444" }} />
                      <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wide">
                        Classification Professionnelle
                      </h3>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {[
                        { label: "Grade", value: agent.id_grade?.nom_grade },
                        {
                          label: "Échelon",
                          value: agent.id_echelon
                            ? `Échelon ${agent.id_echelon.echelon}`
                            : null,
                        },
                        { label: "Corps", value: agent.id_corps?.nom_corps },
                        {
                          label: "Catégorie",
                          value: agent.id_categorie?.libelle,
                        },
                      ].map((item) => (
                        <div key={item.label}>
                          <p className="text-xs text-gray-400 mb-0.5">
                            {item.label}
                          </p>
                          <p className="text-sm font-medium text-gray-900">
                            {item.value || "—"}
                          </p>
                        </div>
                      ))}
                      {agent.id_echelon?.indice && (
                        <div>
                          <p className="text-xs text-gray-400 mb-0.5">Indice</p>
                          <p className="text-sm font-mono font-medium text-gray-900">
                            {agent.id_echelon.indice}
                          </p>
                        </div>
                      )}
                      {agent.id_echelon?.anciennete && (
                        <div>
                          <p className="text-xs text-gray-400 mb-0.5">
                            Ancienneté requise
                          </p>
                          <p className="text-sm font-medium text-gray-900">
                            {agent.id_echelon.anciennete} mois
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card 4: Documents officiels */}
                  <div className="p-4 rounded-xl border border-gray-100 bg-white md:col-span-2">
                    <div className="flex items-center gap-2 border-b border-gray-100 pb-2.5 mb-3">
                      <FileText size={15} style={{ color: "#ef4444" }} />
                      <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wide">
                        Documents officiels
                      </h3>
                    </div>
                    {profileDocumentComments.length > 0 ? (
                      <div className="space-y-3">
                        {profileDocumentComments.map((doc) => (
                          <div
                            key={doc._id || doc.id}
                            className="rounded-xl border border-gray-100 bg-gray-50 p-3"
                          >
                            <p className="text-[10px] uppercase tracking-wide text-gray-500 mb-1">
                              {doc.type}
                            </p>
                            <p className="text-sm text-gray-900">
                              {doc.commentaire}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">
                        Aucun commentaire de diplôme, certificat ou attestation
                        disponible.
                      </p>
                    )}
                  </div>

                  {/* Card 5: Affectation */}
                  <div className="p-4 rounded-xl border border-gray-100 bg-white md:col-span-2">
                    <div className="flex items-center gap-2 border-b border-gray-100 pb-2.5 mb-3">
                      <MapPin size={15} style={{ color: "#ef4444" }} />
                      <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wide">
                        Affectation
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <p className="text-xs text-gray-400 mb-0.5">
                          Direction
                        </p>
                        <p className="text-sm font-medium text-gray-900">
                          {agent.id_direction?.nom_direction || "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 mb-0.5">Service</p>
                        <p className="text-sm font-medium text-gray-900">
                          {agent.id_service?.nom_service || "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 mb-0.5">Fonction</p>
                        <p className="text-sm font-medium text-gray-900">
                          {agent.id_fonction?.nom_fonction || "—"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── Carrière ─────────────────────────────────────── */}
            {activeTab === "carriere" && (
              <div className="space-y-4">
                {/* Poste actuel */}
                <div
                  className="p-4 rounded-xl border border-gray-100"
                  style={{ backgroundColor: "#fff" }}
                >
                  <p
                    className="text-xs font-semibold text-gray-400
                        uppercase tracking-wide mb-3"
                  >
                    Poste Actuel
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      {
                        label: "Fonction",
                        value: agent.id_fonction?.nom_fonction,
                      },
                      {
                        label: "Service",
                        value: agent.id_service?.nom_service,
                      },
                      {
                        label: "Direction",
                        value:
                          agent.id_direction?.nom_direction ||
                          agent.id_service?.id_direction?.nom_direction,
                      },
                      {
                        label: "Date Nomination",
                        value: formatDate(agent.date_nomination),
                      },
                    ].map((item) => (
                      <div key={item.label}>
                        <p className="text-xs text-gray-400 mb-0.5">
                          {item.label}
                        </p>
                        <p className="text-sm font-medium text-gray-900">
                          {item.value || "—"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Timeline */}
                <div
                  className="p-4 rounded-xl border border-gray-100"
                  style={{ backgroundColor: "#fff" }}
                >
                  <p
                    className="text-xs font-semibold text-gray-400
                        uppercase tracking-wide mb-4"
                  >
                    Historique du parcours
                  </p>
                  {parcoursHistory.length === 0 ? (
                    <p className="text-xs text-gray-400 italic">
                      Aucun historique de parcours enregistré
                    </p>
                  ) : (
                    parcoursHistory.map((entry, i) => (
                      <TimelineItem
                        key={`${entry.type}-${entry.date}-${i}`}
                        date={formatDate(entry.date)}
                        titre={entry.title}
                        desc={entry.description}
                        details={entry.details}
                        color={entry.color}
                        showDelete={true}
                        onDelete={() => handleDeleteHistoryEntry(entry)}
                      />
                    ))
                  )}
                </div>
              </div>
            )}

            {/* ── Absences ─────────────────────────────────────── */}
            {activeTab === "absences" && (
              <div
                className="rounded-xl overflow-hidden border border-gray-100"
                style={{ backgroundColor: "#fff" }}
              >
                {absences.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16">
                    <CalendarOff size={32} className="text-gray-300 mb-2" />
                    <p className="text-sm text-gray-400">
                      Aucune absence enregistrée
                    </p>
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
                        {["Date", "Cause", "Jours", "Type"].map((h) => (
                          <th
                            key={h}
                            className="text-left px-4 py-2.5 text-xs font-semibold
                                 text-gray-500 uppercase tracking-wide"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {absences.map((a) => (
                        <tr
                          key={a.id_absence}
                          className="hover:bg-gray-50"
                          style={{ borderBottom: "1px solid #f9fafb" }}
                        >
                          <td
                            className="px-4 py-2.5 text-gray-500"
                            style={{
                              fontFamily: "DM Mono, monospace",
                              fontSize: "11px",
                            }}
                          >
                            {formatDate(a.date_deb || a.date)}
                          </td>
                          <td className="px-4 py-2.5 text-gray-700 text-xs">
                            {a.cause}
                          </td>
                          <td className="px-4 py-2.5 text-gray-700 text-xs">
                            {a.nombre_jours} j
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className="inline-flex items-center px-2 py-0.5
                                 rounded-full text-xs font-semibold"
                              style={
                                a.cause === "Non justifiée"
                                  ? {
                                      backgroundColor: "#fee2e2",
                                      color: "#dc2626",
                                    }
                                  : {
                                      backgroundColor: "#f3f4f6",
                                      color: "#c8972a",
                                    }
                              }
                            >
                              {a.cause === "Non justifiée"
                                ? "Non justifiée"
                                : "Justifiée"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* ── Congés ───────────────────────────────────────── */}
            {activeTab === "conges" && (
              <div
                className="rounded-xl overflow-hidden border border-gray-100"
                style={{ backgroundColor: "#fff" }}
              >
                {conges.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16">
                    <Palmtree size={32} className="text-gray-300 mb-2" />
                    <p className="text-sm text-gray-400">
                      Aucun congé enregistré
                    </p>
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
                        {["Type", "Année", "Du", "Au", "Statut"].map((h) => (
                          <th
                            key={h}
                            className="text-left px-4 py-2.5 text-xs font-semibold
                                 text-gray-500 uppercase tracking-wide"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {conges.map((c) => {
                        const isFinished =
                          c.date_fin && new Date(c.date_fin) < new Date();
                        const status =
                          c.statut === "en_cours" && isFinished
                            ? "termine"
                            : c.statut;
                        return (
                          <tr
                            key={c.id_conge}
                            className="hover:bg-gray-50"
                            style={{ borderBottom: "1px solid #f9fafb" }}
                          >
                            <td className="px-4 py-2.5 font-medium text-gray-900 text-xs">
                              {c.type_conge}
                            </td>
                            <td className="px-4 py-2.5 font-medium text-gray-900 text-xs">
                              {c.annee_conge || "—"}
                            </td>
                            <td
                              className="px-4 py-2.5 text-gray-500"
                              style={{
                                fontFamily: "DM Mono, monospace",
                                fontSize: "11px",
                              }}
                            >
                              {formatDate(c.date_deb)}
                            </td>
                            <td
                              className="px-4 py-2.5 text-gray-500"
                              style={{
                                fontFamily: "DM Mono, monospace",
                                fontSize: "11px",
                              }}
                            >
                              {formatDate(c.date_fin)}
                            </td>
                            <td className="px-4 py-2.5">
                              <span
                                className="inline-flex items-center px-2 py-0.5
                                   rounded-full text-xs font-semibold"
                                style={
                                  status === "en_cours"
                                    ? {
                                        backgroundColor: "#dbeafe",
                                        color: "#1d4ed8",
                                      }
                                    : status === "en_attente"
                                      ? {
                                          backgroundColor: "#fef3c7",
                                          color: "#d97706",
                                        }
                                      : {
                                          backgroundColor: "#f3f4f6",
                                          color: "#6b7280",
                                        }
                                }
                              >
                                {status === "en_cours"
                                  ? "En cours"
                                  : status === "en_attente"
                                    ? "En attente"
                                    : "Terminé"}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* ── Missions ─────────────────────────────────────── */}
            {activeTab === "missions" && (
              <div
                className="rounded-xl overflow-hidden border border-gray-100"
                style={{ backgroundColor: "#fff" }}
              >
                {missions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16">
                    <Plane size={32} className="text-gray-300 mb-2" />
                    <p className="text-sm text-gray-400">
                      Aucune mission enregistrée
                    </p>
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
                        {["Destination", "Objet", "Du", "Au", "Type"].map(
                          (h) => (
                            <th
                              key={h}
                              className="text-left px-4 py-2.5 text-xs font-semibold
                                 text-gray-500 uppercase tracking-wide"
                            >
                              {h}
                            </th>
                          ),
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {missions.map((m) => (
                        <tr
                          key={m.id_mission}
                          className="hover:bg-gray-50"
                          style={{ borderBottom: "1px solid #f9fafb" }}
                        >
                          <td className="px-4 py-2.5 font-medium text-gray-900 text-xs">
                            {m.localisation}
                          </td>
                          <td className="px-4 py-2.5 text-gray-500 text-xs">
                            {m.objet}
                          </td>
                          <td
                            className="px-4 py-2.5 text-gray-500"
                            style={{
                              fontFamily: "DM Mono, monospace",
                              fontSize: "11px",
                            }}
                          >
                            {formatDate(m.date_deb)}
                          </td>
                          <td
                            className="px-4 py-2.5 text-gray-500"
                            style={{
                              fontFamily: "DM Mono, monospace",
                              fontSize: "11px",
                            }}
                          >
                            {formatDate(m.date_fin)}
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className="inline-flex items-center px-2 py-0.5
                                 rounded-full text-xs font-semibold"
                              style={
                                m.type === "Internationale"
                                  ? {
                                      backgroundColor: "#ede9fe",
                                      color: "#7c3aed",
                                    }
                                  : {
                                      backgroundColor: "#f3f4f6",
                                      color: "#6b7280",
                                    }
                              }
                            >
                              {m.type}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* ── Documents ────────────────────────────────────── */}
            {activeTab === "documents" && (
              <div className="space-y-3">
                <div className="flex justify-end text-white">
                  <Button
                    onClick={() => setUploadOpen(true)}
                    style={{ backgroundColor: "#080c11f1" }}
                    className="gap-2 h-9 text-xs"
                  >
                    <Upload size={13} />
                    Importer un document
                  </Button>
                </div>

                {documents.length === 0 ? (
                  <div
                    className="flex flex-col items-center justify-center py-16
                       rounded-xl border border-dashed border-gray-200"
                    style={{ backgroundColor: "#fff" }}
                  >
                    <FileText size={32} className="text-gray-300 mb-2" />
                    <p className="text-sm text-gray-400">
                      Aucun document importé
                    </p>
                    <button
                      onClick={() => setUploadOpen(true)}
                      className="mt-2 text-xs underline"
                      style={{ color: "#ef4444" }}
                    >
                      Importer le premier document
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {documents.map((doc) => {
                      const style = getDocStyle(doc.nom);
                      return (
                        <div
                          key={doc._id || doc.id}
                          className="flex items-center gap-3 p-3.5 rounded-xl
                             border border-gray-100 hover:border-gray-200
                             transition-colors"
                          style={{ backgroundColor: "#fff" }}
                        >
                          <div
                            className="w-10 h-10 rounded-xl flex items-center
                               justify-center text-xl shrink-0"
                            style={{ backgroundColor: style.bg }}
                          >
                            {style.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 text-sm truncate">
                              {doc.nom}
                            </p>
                            {doc.commentaire ? (
                              <p className="text-xs text-gray-500 truncate mt-1">
                                {doc.commentaire}
                              </p>
                            ) : null}
                            <div className="flex flex-wrap items-center gap-2 mt-0.5">
                              <span
                                className="text-xs px-1.5 py-0.5 rounded"
                                style={{
                                  backgroundColor: style.bg,
                                  color: style.color,
                                  fontSize: "10px",
                                }}
                              >
                                {doc.type}
                              </span>
                              <span
                                className="text-gray-400"
                                style={{ fontSize: "10px" }}
                              >
                                {doc.taille}
                              </span>
                              <span
                                className="text-gray-300"
                                style={{
                                  fontSize: "10px",
                                  fontFamily: "DM Mono, monospace",
                                }}
                              >
                                {formatDate(doc.date)}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <a
                              href={`http://localhost:3000/${doc.chemin}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-7 h-7 rounded-lg flex items-center justify-center
                                 text-gray-400 hover:text-blue-600 hover:bg-blue-50
                                 transition-colors"
                            >
                              <Download size={13} />
                            </a>
                            <button
                              onClick={() => setDeleteDocId(doc._id || doc.id)}
                              className="w-7 h-7 rounded-lg flex items-center justify-center
                                 text-gray-400 hover:text-red-500 hover:bg-red-50
                                 transition-colors"
                            >
                              <Trash size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Modal Upload Document ─────────────────────────── */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-sm bg-gray-50">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "Playfair Display, serif" }}>
              Importer un Document
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Type document */}
            <div className="space-y-1.5">
              <Label>
                Type de document <span className="text-red-500">*</span>
              </Label>
              <Select
                value={uploadForm.type}
                onValueChange={(v) => setUploadForm((f) => ({ ...f, type: v }))}
              >
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Choisir un type..." />
                </SelectTrigger>
                <SelectContent className="bg-white w-max">
                  {DOC_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Commentaire */}
            <div className="space-y-1.5">
              <Label>Commentaire</Label>
              <Textarea
                value={uploadForm.commentaire}
                onChange={(e) =>
                  setUploadForm((f) => ({ ...f, commentaire: e.target.value }))
                }
                placeholder="Ajouter une note ou un commentaire pour ce document"
                className="h-24"
              />
            </div>

            {/* Zone upload */}
            <div className="space-y-1.5 w-85">
              <Label>
                Fichier <span className="text-red-500">*</span>
              </Label>
              <div
                className="border-2 border-dashed border-gray-200
                           rounded-xl p-6 text-center cursor-pointer
                           hover:border-gray-300 transition-colors"
                style={{ backgroundColor: "#f9fafb" }}
                onClick={() => fileRef.current?.click()}
              >
                {uploadForm.fichier ? (
                  <div className="flex items-center justify-center gap-2">
                    <File size={18} className="text-gray-500" />
                    <div className="text-left">
                      <p className="text-sm font-medium text-gray-900">
                        {uploadForm.fichier.name}
                      </p>
                      <p className="text-xs text-gray-400">
                        {(uploadForm.fichier.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setUploadForm((f) => ({ ...f, fichier: null }));
                      }}
                      className="ml-2 text-gray-400 hover:text-red-500"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload size={24} className="text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">
                      Cliquez pour sélectionner un fichier
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      PDF, Word, Excel, Image — max 10 MB
                    </p>
                  </>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  className="hidden"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                  onChange={(e) =>
                    setUploadForm((f) => ({
                      ...f,
                      fichier: e.target.files?.[0] || null,
                    }))
                  }
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadOpen(false)}>
              Annuler
            </Button>
            <Button
              onClick={handleUpload}
              style={{ backgroundColor: "#080c11f1" }}
              className="gap-2 text-white"
            >
              <Upload size={14} />
              Importer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Alert suppression document ────────────────────── */}
      <AlertDialog
        open={!!deleteDocId}
        onOpenChange={() => setDeleteDocId(null)}
      >
        <AlertDialogContent className="bg-gray-50">
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer le document</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteDoc}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Alert suppression historique ────────────────────── */}
      <AlertDialog
        open={!!selectedHistoryEntry}
        onOpenChange={() => setSelectedHistoryEntry(null)}
      >
        <AlertDialogContent className="bg-gray-50">
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer l'entrée d'historique</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action supprimera définitivement l'entrée sélectionnée.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {selectedHistoryEntry && (
            <div className="p-4 bg-white rounded-md border border-gray-100 my-2">
              <p className="text-sm font-semibold text-gray-900">
                {selectedHistoryEntry.title || "Entrée de parcours"}
              </p>
              <p className="text-xs text-gray-500">
                {formatDate(selectedHistoryEntry.date)}
              </p>
              {selectedHistoryEntry.description && (
                <p className="text-xs text-gray-600 mt-2">
                  {selectedHistoryEntry.description}
                </p>
              )}
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setSelectedHistoryEntry(null)}>
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteHistoryEntry}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Confirmation retraite dialog ────────────────────── */}
      <Dialog
        open={retirementConfirmOpen}
        onOpenChange={setRetirementConfirmOpen}
      >
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle>Confirmer la retraite</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex items-center gap-4 p-4 rounded-lg border border-gray-100 bg-gray-50">
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold shrink-0"
                style={{ backgroundColor: "#ef4444" }}
              >
                {getInitials(agent.nom, agent.prenoms)}
              </div>
              <div>
                <p className="font-semibold text-gray-900">
                  {agent.nom} {agent.prenoms}
                </p>
                <p className="text-sm text-gray-500">
                  {agent.matricule} • {calculateAge(agent.date_naissance)} ans
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 p-4 rounded-lg bg-blue-50">
              <div>
                <p className="text-xs text-blue-600 font-semibold">
                  DATE NAISSANCE
                </p>
                <p className="text-sm font-semibold text-gray-900 mt-1">
                  {formatDate(agent.date_naissance)}
                </p>
              </div>
              <div>
                <p className="text-xs text-blue-600 font-semibold">
                  DATE RETRAITE
                </p>
                <p className="text-sm font-semibold text-amber-600 mt-1">
                  {getRetirementDate(agent.date_naissance)}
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

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setRetirementConfirmOpen(false)}
              disabled={confirmingRetirement}
            >
              Annuler
            </Button>
            <Button
              onClick={handleConfirmRetirement}
              disabled={confirmingRetirement}
              style={{ backgroundColor: "#ef4444" }}
              className="text-white"
            >
              {confirmingRetirement
                ? "Confirmation en cours..."
                : "Confirmer la retraite"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

// ── Page principale Agents ────────────────────────────────────
export default function Agents() {
  const [agents, setAgents] = useState([]);
  const [statuts, setStatuts] = useState([]);
  const [grades, setGrades] = useState([]);
  const [echelons, setEchelons] = useState([]);
  const [fonctions, setFonctions] = useState([]);
  const [directions, setDirections] = useState([]);
  const [services, setServices] = useState([]);
  const [corps, setCorps] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [statutFilter, setStatutFilter] = useState("");
  const [directionFilter, setDirectionFilter] = useState("");
  const [situationFilter, setSituationFilter] = useState("");
  const [corpsFilter, setCorpsFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [gradeFilter, setGradeFilter] = useState("");
  const [fonctionFilter, setFonctionFilter] = useState("");
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [carriereAgent, setCarriereAgent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [
        agentsRes,
        statutsRes,
        gradesRes,
        echelonsRes,
        fonctionsRes,
        directionsRes,
        servicesRes,
        corpsRes,
        categoriesRes,
      ] = await Promise.all([
        agentService.getAll({ limit: 1000 }),
        statutService.getAll(),
        gradeService.getAll(),
        echelonService.getAll(),
        fonctionService.getAll(),
        directionService.getAll(),
        serviceService.getAll(),
        corpsService.getAll(),
        categorieService.getAll(),
      ]);
      setAgents(agentsRes.data.data || []);
      setStatuts(statutsRes.data.data || []);
      setGrades(gradesRes.data.data || []);
      setEchelons(echelonsRes.data.data || []);
      setFonctions(fonctionsRes.data.data || []);
      setDirections(directionsRes.data.data || []);
      setServices(servicesRes.data.data || []);
      setCorps(corpsRes.data.data || []);
      setCategories(categoriesRes.data.data || []);
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors du chargement des données");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, []);

  const filtered = agents.filter((a) => {
    const searchText = `${a.nom} ${a.prenoms} ${a.matricule}`.toLowerCase();
    const matchesSearch = searchText.includes(search.toLowerCase());
    const agentStatutLabel = a.id_statut?.libelle || "";
    const matchesStatut = !statutFilter || agentStatutLabel === statutFilter;

    const agentDirectionLabel =
      a.id_direction?.nom_direction ||
      a.id_direction?.libelle ||
      a.id_service?.id_direction?.nom_direction ||
      a.id_service?.id_direction?.libelle ||
      "";
    const matchesDirection =
      !directionFilter || agentDirectionLabel === directionFilter;

    const agentCorpsLabel = a.id_corps?.nom_corps || "";
    const matchesCorps = !corpsFilter || agentCorpsLabel === corpsFilter;

    const agentServiceLabel = a.id_service?.nom_service || "";
    const matchesService =
      !serviceFilter || agentServiceLabel === serviceFilter;

    const agentSituation = getEffectiveSituation(a);
    const matchesSituation =
      !situationFilter || agentSituation === situationFilter;

    const agentGradeLabel = a.id_grade?.nom_grade || "";
    const matchesGrade = !gradeFilter || agentGradeLabel === gradeFilter;

    const agentFonctionLabel = a.id_fonction?.nom_fonction || "";
    const matchesFonction =
      !fonctionFilter || agentFonctionLabel === fonctionFilter;

    return (
      matchesSearch &&
      matchesStatut &&
      matchesDirection &&
      matchesSituation &&
      matchesCorps &&
      matchesService &&
      matchesGrade &&
      matchesFonction
    );
  });

  const exportAgentsToExcel = () => {
    if (!filtered.length) {
      toast.error("Aucun agent à exporter.");
      return;
    }

    const rows = filtered.map((agent) => ({
      Nom: agent.nom || "",
      Prenoms: agent.prenoms || "",
      Matricule: agent.matricule || "",
      Sexe:
        agent.sexe === "M" ? "Masculin" : agent.sexe === "F" ? "Féminin" : "",
      Statut: agent.id_statut?.libelle || "",
      Fonction: agent.id_fonction?.nom_fonction || "",
      Direction:
        agent.id_direction?.nom_direction ||
        agent.id_direction?.libelle ||
        agent.id_service?.id_direction?.nom_direction ||
        agent.id_service?.id_direction?.libelle ||
        "",
      Situation: getEffectiveSituation(agent),
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows, {
      header: [
        "Nom",
        "Prenoms",
        "Matricule",
        "Sexe",
        "Statut",
        "Fonction",
        "Direction",
        "Situation",
      ],
    });

    worksheet["!cols"] = [
      { wpx: 150 },
      { wpx: 180 },
      { wpx: 120 },
      { wpx: 100 },
      { wpx: 140 },
      { wpx: 170 },
      { wpx: 180 },
      { wpx: 130 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Agents");

    const workbookArray = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });
    const blob = new Blob([workbookArray], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `agents-${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const availableEchelons = echelons.filter(
    (e) =>
      String(e.id_grade?._id || e.id_grade || "") ===
      String(form.id_grade || ""),
  );

  if (loading) {
    return (
      <div className="p-8 text-sm text-gray-500">Chargement des agents...</div>
    );
  }

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  };

  const openCarriere = async (agent) => {
    try {
      const id = agent._id;
      const res = await agentService.getOne(id);
      setCarriereAgent(res.data.data);
    } catch (err) {
      console.error(err);
      toast.error("Impossible de charger la carrière de l'agent");
    }
  };

  const openEdit = (agent) => {
    // Fonction pour formater les dates au format YYYY-MM-DD
    const formatDateForInput = (dateString) => {
      if (!dateString) return "";
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "";
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    setEditing(agent._id);
    setForm({
      matricule: agent.matricule || "",
      nom: agent.nom,
      prenoms: agent.prenoms,
      sexe: agent.sexe || "",
      date_naissance: formatDateForInput(agent.date_naissance),
      tel: agent.tel || "",
      cin: agent.cin || "",
      adresse: agent.adresse || "",
      id_corps: String(agent.id_corps?._id || agent.id_corps || ""),
      id_categorie: String(agent.id_categorie?._id || agent.id_categorie || ""),
      date_recrutement: formatDateForInput(agent.date_recrutement),
      date_nomination: formatDateForInput(agent.date_nomination),
      date_echelon: formatDateForInput(agent.date_echelon),
      id_statut: String(agent.id_statut?._id || agent.id_statut || ""),
      id_grade: String(agent.id_grade?._id || agent.id_grade || ""),
      id_echelon: String(agent.id_echelon?._id || agent.id_echelon || ""),
      id_fonction: String(agent.id_fonction?._id || agent.id_fonction || ""),
      id_service: String(agent.id_service?._id || agent.id_service || ""),
      id_direction: String(agent.id_direction?._id || agent.id_direction || ""),
      affectation: agent.affectation || "regional",
    });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.matricule.trim()) {
      toast.error("Le matricule est obligatoire");
      return;
    }
    if (!form.nom || !form.prenoms) {
      toast.error("Nom et prénom sont obligatoires");
      return;
    }

    const payload = {
      ...form,
      id_statut: form.id_statut || undefined,
      id_grade: form.id_grade || undefined,
      id_echelon: form.id_echelon || undefined,
      id_fonction: form.id_fonction || undefined,
      id_service: form.id_service || undefined,
      id_direction: form.id_direction || undefined,
      situation: "actif",
      affectation: form.affectation || undefined,
    };

    setSaving(true);
    try {
      if (editing) {
        const res = await agentService.update(editing, payload);
        setAgents((prev) =>
          prev.map((a) => (a._id === editing ? res.data.data : a)),
        );
        toast.success("Agent mis à jour");
      } else {
        const res = await agentService.create(payload);
        setAgents((prev) => [...prev, res.data.data]);
        toast.success("Agent créé");
      }
      setOpen(false);
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Erreur lors de l'enregistrement",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await agentService.remove(deleteId);
      setAgents((prev) => prev.filter((a) => a._id !== deleteId));
      toast.success("Agent supprimé");
      setDeleteId(null);
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Erreur lors de la suppression",
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm text-gray-500 mt-0.5">
            {agents.length} agents enregistrés
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={exportAgentsToExcel}
            className="gap-2"
          >
            <Download size={15} />
            Exporter
          </Button>
          <Button
            onClick={openCreate}
            style={{ backgroundColor: "#080c11f1" }}
            className="text-white gap-2"
          >
            <Plus size={15} />
            Nouvel Agent
          </Button>
        </div>
      </div>

      <Card className="border-gray-100">
        <CardHeader className="pb-3">
          <div className="grid gap-3">
            <div className="grid gap-1 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-5">
              <div className="relative w-full space-y-1 mt-4.5">
                <Search
                  size={14}
                  className="absolute left-3 top-4.5 -translate-y-1/2
                           text-gray-400 pointer-events-none"
                />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher un agent..."
                  className="pl-8 h-9 bg-gray-50 border-gray-200"
                />
              </div>
              <div className="space-y-1 w-full">
                <Label className="text-xs text-gray-500">Statut</Label>
                <Select
                  value={statutFilter}
                  onValueChange={(value) => setStatutFilter(value)}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="Tous les statuts" />
                  </SelectTrigger>
                  <SelectContent className="bg-white w-full">
                    <SelectItem value="">Tous les statuts</SelectItem>
                    {statuts.map((statut) => (
                      <SelectItem
                        key={statut._id || statut.id}
                        value={statut.libelle || ""}
                      >
                        {statut.libelle}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1 w-full">
                <Label className="text-xs text-gray-500">Direction</Label>
                <Select
                  value={directionFilter}
                  onValueChange={(value) => setDirectionFilter(value)}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="Toutes les directions" />
                  </SelectTrigger>
                  <SelectContent className="bg-white w-full">
                    <SelectItem value="">Toutes les directions</SelectItem>
                    {directions.map((direction) => (
                      <SelectItem
                        key={direction._id || direction.id}
                        value={
                          direction.nom_direction || direction.libelle || ""
                        }
                      >
                        {direction.nom_direction || direction.libelle || "—"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-gray-500">Situation</Label>
                <Select
                  value={situationFilter}
                  onValueChange={(value) => setSituationFilter(value)}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="Toutes les situations" />
                  </SelectTrigger>
                  <SelectContent className="bg-white w-full">
                    <SelectItem value="">Toutes les situations</SelectItem>
                    {Object.entries(SITUATION_STYLE).map(([key, value]) => (
                      <SelectItem key={key} value={key}>
                        {value.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1 w-full">
                <Label className="text-xs text-gray-500">Service</Label>
                <Select
                  value={serviceFilter}
                  onValueChange={(value) => setServiceFilter(value)}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="Tous les services" />
                  </SelectTrigger>
                  <SelectContent className="bg-white w-full">
                    <SelectItem value="">Tous les services</SelectItem>
                    {services.map((service) => (
                      <SelectItem
                        key={service._id || service.id}
                        value={service.nom_service || ""}
                      >
                        {service.nom_service}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1 w-full">
                <Label className="text-xs text-gray-500">Corps</Label>
                <Select
                  value={corpsFilter}
                  onValueChange={(value) => setCorpsFilter(value)}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="Tous les corps" />
                  </SelectTrigger>
                  <SelectContent className="bg-white w-full">
                    <SelectItem value="">Tous les corps</SelectItem>
                    {corps.map((corp) => (
                      <SelectItem
                        key={corp._id || corp.id}
                        value={corp.nom_corps || ""}
                      >
                        {corp.nom_corps}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1 w-full">
                <Label className="text-xs text-gray-500">Grade</Label>
                <Select
                  value={gradeFilter}
                  onValueChange={(value) => setGradeFilter(value)}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="Tous les grades" />
                  </SelectTrigger>
                  <SelectContent className="bg-white w-full">
                    <SelectItem value="">Tous les grades</SelectItem>
                    {grades.map((grade) => (
                      <SelectItem
                        key={grade._id || grade.id}
                        value={grade.nom_grade || ""}
                      >
                        {grade.nom_grade}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1 w-full">
                <Label className="text-xs text-gray-500">Fonction</Label>
                <Select
                  value={fonctionFilter}
                  onValueChange={(value) => setFonctionFilter(value)}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="Toutes les fonctions" />
                  </SelectTrigger>
                  <SelectContent className="bg-white w-full">
                    <SelectItem value="">Toutes les fonctions</SelectItem>
                    {fonctions.map((fonction) => (
                      <SelectItem
                        key={fonction._id || fonction.id}
                        value={fonction.nom_fonction || ""}
                      >
                        {fonction.nom_fonction}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0 ">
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
                  "Sexe",
                  "Statut",
                  "Fonction",
                  "Direction",
                  "Situation",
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
                    colSpan={7}
                    className="px-5 py-10 text-center
                                 text-gray-400 text-sm"
                  >
                    Aucun agent trouvé
                  </td>
                </tr>
              ) : (
                filtered.map((agent) => {
                  const effectiveSituation = getEffectiveSituation(agent);
                  const sit =
                    SITUATION_STYLE[effectiveSituation] ||
                    SITUATION_STYLE.actif;
                  const statut = STATUT_STYLE[agent.id_statut?.libelle] || {};
                  return (
                    <tr
                      key={agent._id}
                      className="hover:bg-gray-50 transition-colors"
                      style={{ borderBottom: "1px solid #f9fafb" }}
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-8 h-8 rounded-full flex items-center
                                       justify-center text-white text-xs
                                       font-bold shrink-0"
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
                        {agent.sexe === "M" ? (
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5
                                      rounded-full text-xs font-semibold"
                            style={{
                              // backgroundColor: "#dbeafe",
                              color: "#1d4ed8",
                            }}
                          >
                            Masculin
                          </span>
                        ) : agent.sexe === "F" ? (
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5
                                      rounded-full text-xs font-semibold"
                            style={{
                              // backgroundColor: "#fce7f3",
                              color: "#be185d",
                            }}
                          >
                            Féminin
                          </span>
                        ) : (
                          <span className="text-xs text-gray-300">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className="inline-flex items-center px-2.5 py-0.5
                                     rounded-full text-xs font-bold"
                          style={{
                            backgroundColor: statut.bg,
                            color: statut.color || "#1f2937",
                          }}
                        >
                          {agent.id_statut?.libelle}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-gray-600 text-xs">
                        {agent.id_fonction?.nom_fonction}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className="inline-flex items-center px-2.5 py-0.5
                                     rounded-lg text-xs font-bold"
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
                          className="inline-flex items-center px-2.5 py-0.5
                                     rounded-full text-xs font-semibold"
                          style={{ backgroundColor: sit.bg, color: sit.color }}
                        >
                          {sit.label}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 hover:bg-blue-50
                                       hover:text-blue-600"
                            title="Détails de l'agent"
                            onClick={() => openCarriere(agent)}
                          >
                            <Eye size={13} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 hover:bg-amber-50
                                       hover:text-amber-600"
                            title="Modifier"
                            onClick={() => openEdit(agent)}
                          >
                            <Pencil size={13} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 hover:bg-red-50
                                       text-red-400 hover:text-red-600"
                            title="Supprimer"
                            onClick={() => setDeleteId(agent._id)}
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
              {filtered.length} agent{filtered.length > 1 ? "s" : ""}
              {search && ` pour "${search}"`}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Carrière Modal */}
      <CarriereModal
        agent={carriereAgent}
        open={!!carriereAgent}
        onClose={() => setCarriereAgent(null)}
        grades={grades}
        statuts={statuts}
        services={services}
        directions={directions}
        onRetirementConfirmed={(updatedAgent) => {
          setAgents((prev) =>
            prev.map((a) => (a._id === updatedAgent._id ? updatedAgent : a)),
          );
          setCarriereAgent(updatedAgent);
        }}
        onAgentUpdated={(updatedAgent) => {
          setAgents((prev) =>
            prev.map((a) => (a._id === updatedAgent._id ? updatedAgent : a)),
          );
          setCarriereAgent(updatedAgent);
        }}
      />

      {/* Modal Création / Édition */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="p-0 gap-0 overflow-hidden bg-gray-50"
          style={{ width: "860px", maxWidth: "95vw", maxHeight: "90vh" }}
        >
          <DialogHeader className="px-6 py-4 border-b border-gray-100">
            <DialogTitle style={{ fontFamily: "Playfair Display, serif" }}>
              {editing ? "Modifier l'Agent" : "Nouvel Agent"}
            </DialogTitle>
          </DialogHeader>

          {/* ── Contenu scrollable ──────────────────────────── */}
          <div
            className="overflow-y-auto "
            style={{ maxHeight: "calc(90vh - 130px)" }}
          >
            <div className="p-6">
              {/* ══ SECTION 1 — Identité ═══════════════════════ */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-4">
                  <div
                    className="w-6 h-6 rounded-full flex items-center
                         justify-center text-white text-xs font-bold
                         shrink-0"
                    style={{ backgroundColor: "#080c11f1" }}
                  >
                    1
                  </div>
                  <p
                    className="font-semibold text-gray-900 text-sm"
                    style={{ fontFamily: "Playfair Display, serif" }}
                  >
                    Identité
                  </p>
                  <div
                    className="flex-1 h-px"
                    style={{ backgroundColor: "#f3f4f6" }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  {/* Matricule */}
                  <div className="space-y-1.5">
                    <Label htmlFor="matricule">
                      Matricule <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="matricule"
                      value={form.matricule}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          matricule: e.target.value.toUpperCase(),
                        }))
                      }
                      placeholder="MAT-2026-XXXX"
                      className="h-10 font-mono tracking-widest"
                    />
                  </div>

                  {/* Nom */}
                  <div className="space-y-1.5">
                    <Label htmlFor="nom">
                      Nom <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="nom"
                      value={form.nom}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, nom: e.target.value }))
                      }
                      placeholder="Nom de famille"
                      className="h-10"
                    />
                  </div>

                  {/* Prénom */}
                  <div className="space-y-1.5">
                    <Label htmlFor="prenoms">
                      Prénom(s) <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="prenoms"
                      value={form.prenoms}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, prenoms: e.target.value }))
                      }
                      placeholder="Prénom(s)"
                      className="h-10"
                    />
                  </div>

                  {/* Sexe */}
                  <div className="space-y-1.5">
                    <Label>
                      Sexe <span className="text-red-500">*</span>
                    </Label>
                    <div className="flex gap-2">
                      {[
                        {
                          value: "M",
                          label: "Masculin",
                          bg: "#dbeafe",
                          color: "#1d4ed8",
                        },
                        {
                          value: "F",
                          label: "Féminin",
                          bg: "#fce7f3",
                          color: "#be185d",
                        },
                      ].map((s) => (
                        <button
                          key={s.value}
                          type="button"
                          onClick={() =>
                            setForm((f) => ({ ...f, sexe: s.value }))
                          }
                          className="flex-1 flex items-center justify-center gap-1.5
                               py-2 rounded-xl border-2 text-xs font-medium
                               transition-all duration-150"
                          style={{
                            borderColor:
                              form.sexe === s.value ? s.color : "#e5e7eb",
                            backgroundColor:
                              form.sexe === s.value ? s.bg : "#f9fafb",
                            color: form.sexe === s.value ? s.color : "#9ca3af",
                          }}
                        >
                          <span>{s.icon}</span>
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Date naissance */}
                  <div className="space-y-1.5">
                    <Label htmlFor="date_naissance">Date de naissance</Label>
                    <Input
                      id="date_naissance"
                      type="date"
                      value={form.date_naissance}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          date_naissance: e.target.value,
                        }))
                      }
                      className="h-10"
                    />
                  </div>

                  {/* CIN */}
                  <div className="space-y-1.5">
                    <Label htmlFor="cin">
                      N° CIN <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="cin"
                      type="text"
                      inputMode="numeric"
                      value={form.cin}
                      onChange={(e) => {
                        let val = e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 12);
                        setForm((f) => ({ ...f, cin: val }));
                      }}
                      placeholder="123456789012"
                      maxLength="12"
                      className="h-10 font-mono tracking-widest"
                    />
                    {form.cin && form.cin.length < 12 && (
                      <p className="text-xs text-amber-600">
                        {form.cin.length}/12 caractères
                      </p>
                    )}
                  </div>

                  {/* Téléphone */}
                  <div className="space-y-1.5">
                    <Label htmlFor="tel">Téléphone</Label>
                    <Input
                      id="tel"
                      type="text"
                      inputMode="numeric"
                      value={form.tel}
                      onChange={(e) => {
                        let val = e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 10);
                        setForm((f) => ({ ...f, tel: val }));
                      }}
                      placeholder="0341234567"
                      maxLength="10"
                      className="h-10 font-mono"
                    />
                  </div>

                  {/* Adresse */}
                  <div className="col-span-2 space-y-1.5">
                    <Label htmlFor="adresse">Adresse</Label>
                    <Input
                      id="adresse"
                      value={form.adresse}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, adresse: e.target.value }))
                      }
                      placeholder="Adresse complète..."
                      className="h-10"
                    />
                  </div>
                </div>
              </div>

              {/* ══ SECTION 2 — Recrutement ════════════════════ */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-4">
                  <div
                    className="w-6 h-6 rounded-full flex items-center
                         justify-center text-white text-xs font-bold
                         shrink-0"
                    style={{ backgroundColor: "#080c11f1" }}
                  >
                    2
                  </div>
                  <p
                    className="font-semibold text-gray-900 text-sm"
                    style={{ fontFamily: "Playfair Display, serif" }}
                  >
                    Recrutement
                  </p>
                  <div
                    className="flex-1 h-px"
                    style={{ backgroundColor: "#f3f4f6" }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Date recrutement */}
                  <div className="space-y-1.5">
                    <Label htmlFor="date_recrutement">
                      Date recrutement <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="date_recrutement"
                      type="date"
                      value={form.date_recrutement}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          date_recrutement: e.target.value,
                        }))
                      }
                      className="h-10"
                    />
                  </div>

                  {/* Date nomination */}
                  <div className="space-y-1.5">
                    <Label htmlFor="date_nomination">Date de nomination</Label>
                    <Input
                      id="date_nomination"
                      type="date"
                      value={form.date_nomination}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          date_nomination: e.target.value,
                        }))
                      }
                      className="h-10"
                    />
                  </div>

                  {/* Date d'echelon */}
                  <div className="space-y-1.5">
                    <Label htmlFor="date_echelon">Date d'echelon</Label>
                    <Input
                      id="date_echelon"
                      type="date"
                      value={form.date_echelon}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          date_echelon: e.target.value,
                        }))
                      }
                      className="h-10"
                    />
                  </div>

                  {/* Statut */}
                  <div className="space-y-1.5">
                    <Label>
                      Statut <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={form.id_statut}
                      onValueChange={(v) =>
                        setForm((f) => ({ ...f, id_statut: v }))
                      }
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue>
                          {getSelectedLabel(form.id_statut, statuts) ||
                            "Choisir un statut..."}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="bg-white w-max">
                        {statuts.map((s) => (
                          <SelectItem key={s._id} value={String(s._id)}>
                            {s.libelle}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* ══ SECTION 3 — Classification ═════════════════ */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-4">
                  <div
                    className="w-6 h-6 rounded-full flex items-center
                         justify-center text-white text-xs font-bold
                         shrink-0"
                    style={{ backgroundColor: "#080c11f1" }}
                  >
                    3
                  </div>
                  <p
                    className="font-semibold text-gray-900 text-sm"
                    style={{ fontFamily: "Playfair Display, serif" }}
                  >
                    Classification
                  </p>
                  <div
                    className="flex-1 h-px"
                    style={{ backgroundColor: "#f3f4f6" }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  {/* Grade */}
                  <div className="space-y-1.5">
                    <Label>
                      Grade <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={form.id_grade}
                      onValueChange={(v) =>
                        setForm((f) => ({
                          ...f,
                          id_grade: v,
                          id_echelon: "",
                        }))
                      }
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue>
                          {getSelectedLabel(
                            form.id_grade,
                            grades,
                            "nom_grade",
                          ) || "Choisir un grade..."}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="bg-white w-max">
                        {grades.map((g) => (
                          <SelectItem key={g._id} value={String(g._id)}>
                            {g.nom_grade}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Échelon */}
                  <div className="space-y-1.5 ">
                    <Label>
                      Échelon <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={form.id_echelon}
                      onValueChange={(v) =>
                        setForm((f) => ({ ...f, id_echelon: v }))
                      }
                      disabled={!form.id_grade}
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue>
                          {form.id_grade
                            ? getSelectedLabel(
                                form.id_echelon,
                                availableEchelons,
                                "echelon",
                              ) || "Choisir un échelon..."
                            : "Sélectionnez d'abord un grade"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="bg-white w-max">
                        {availableEchelons.map((e) => (
                          <SelectItem key={e._id} value={String(e._id)}>
                            Échelon {e.echelon}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {form.id_grade && availableEchelons.length === 0 && (
                      <p className="text-xs text-amber-600">
                        ⚠️ Aucun échelon dans ce grade
                      </p>
                    )}
                  </div>

                  {/* Corps */}
                  <div className="space-y-1.5">
                    <Label>Corps</Label>
                    <Select
                      value={form.id_corps}
                      onValueChange={(v) => {
                        // Récupérer la catégorie automatiquement
                        const selectedCorps = corps.find((c) => c._id === v);
                        setForm((f) => ({
                          ...f,
                          id_corps: v,
                          id_categorie: String(
                            selectedCorps?.id_categorie?._id ||
                              selectedCorps?.id_categorie ||
                              "",
                          ),
                        }));
                      }}
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue>
                          {getSelectedLabel(
                            form.id_corps,
                            corps,
                            "nom_corps",
                          ) || "Choisir un corps..."}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="bg-white w-max">
                        {corps.map((c) => {
                          const cat = categories.find(
                            (x) =>
                              x._id === (c.id_categorie?._id || c.id_categorie),
                          );
                          return (
                            <SelectItem key={c._id} value={String(c._id)}>
                              <div className="flex items-center gap-2">
                                <span
                                  className="text-xs font-bold px-1.5 py-0.5 rounded"
                                  style={{
                                    backgroundColor: "#e8edf3",
                                    color: "#080c11f1",
                                  }}
                                >
                                  {cat?.libelle}
                                </span>
                                {c.nom_corps}
                              </div>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Catégorie — déduite automatiquement du corps */}
                  <div className="space-y-1.5">
                    <Label>Catégorie</Label>
                    <div
                      className="h-10 px-3 flex items-center rounded-lg border
               border-gray-200 text-sm"
                      style={{ backgroundColor: "#f9fafb" }}
                    >
                      {form.id_categorie ? (
                        <span
                          className="inline-flex items-center px-2.5 py-0.5
                   rounded-full text-xs font-bold"
                          style={{
                            backgroundColor: "#080c11f1",
                            color: "#fff",
                          }}
                        >
                          {
                            categories.find(
                              (c) =>
                                String(c._id) === String(form.id_categorie),
                            )?.libelle
                          }
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">
                          Automatique selon le corps
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Fonction */}
                  <div className="space-y-1.5">
                    <Label>
                      Fonction <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={form.id_fonction}
                      onValueChange={(v) =>
                        setForm((f) => ({ ...f, id_fonction: v }))
                      }
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue>
                          {getSelectedLabel(
                            form.id_fonction,
                            fonctions,
                            "nom_fonction",
                          ) || "Choisir une fonction..."}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="bg-white w-max">
                        {fonctions.map((f) => (
                          <SelectItem key={f._id} value={String(f._id)}>
                            {f.nom_fonction}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Affectation (Régional / Centrale) */}
                  <div className="space-y-1.5">
                    <Label>Affectation</Label>
                    <Select
                      value={form.affectation}
                      onValueChange={(v) =>
                        setForm((f) => ({ ...f, affectation: v }))
                      }
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue>
                          {form.affectation
                            ? form.affectation === "regional"
                              ? "Régional"
                              : "Centrale"
                            : "Choisir..."}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="bg-white w-max">
                        <SelectItem value={"regional"}>Régional</SelectItem>
                        <SelectItem value={"centrale"}>Centrale</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* ══ SECTION 4 — Affectation ════════════════════ */}
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-4">
                  <div
                    className="w-6 h-6 rounded-full flex items-center
                         justify-center text-white text-xs font-bold
                         shrink-0"
                    style={{ backgroundColor: "#080c11f1" }}
                  >
                    4
                  </div>
                  <p
                    className="font-semibold text-gray-900 text-sm"
                    style={{ fontFamily: "Playfair Display, serif" }}
                  >
                    Affectation
                  </p>
                  <div
                    className="flex-1 h-px"
                    style={{ backgroundColor: "#f3f4f6" }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Direction */}
                  <div className="space-y-1.5">
                    <Label>Direction</Label>
                    <Select
                      value={form.id_direction}
                      onValueChange={(v) =>
                        setForm((f) => ({
                          ...f,
                          id_direction: v,
                          id_service: "",
                        }))
                      }
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue>
                          {getSelectedLabel(
                            form.id_direction,
                            directions,
                            "nom_direction",
                          ) || "Choisir une direction..."}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="bg-white w-max">
                        {directions.map((d) => (
                          <SelectItem key={d._id} value={String(d._id)}>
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

                  {/* Service — filtré par direction */}
                  <div className="space-y-1.5">
                    <Label>Service</Label>
                    <Select
                      value={form.id_service}
                      onValueChange={(v) =>
                        setForm((f) => ({ ...f, id_service: v }))
                      }
                      disabled={!form.id_direction}
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue>
                          {form.id_direction
                            ? getSelectedLabel(
                                form.id_service,
                                services.filter(
                                  (s) =>
                                    String(
                                      s.id_direction?._id ||
                                        s.id_direction ||
                                        "",
                                    ) === String(form.id_direction || ""),
                                ),
                                "nom_service",
                              ) || "Choisir un service..."
                            : "Sélectionnez d'abord une direction"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="bg-white w-max">
                        {services
                          .filter(
                            (s) =>
                              String(
                                s.id_direction?._id || s.id_direction || "",
                              ) === String(form.id_direction || ""),
                          )
                          .map((s) => (
                            <SelectItem key={s._id} value={String(s._id)}>
                              {s.nom_service}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    {form.id_direction &&
                      services.filter(
                        (s) =>
                          String(
                            s.id_direction?._id || s.id_direction || "",
                          ) === String(form.id_direction || ""),
                      ).length === 0 && (
                        <p className="text-xs text-amber-600">
                          ⚠️ Aucun service dans cette direction
                        </p>
                      )}
                  </div>

                  {/* Récap direction/service */}
                  {form.id_direction && (
                    <div
                      className="col-span-2 flex items-center gap-4 p-3
                           rounded-xl"
                      style={{ backgroundColor: "#f0f4f9" }}
                    >
                      <div>
                        <p className="text-xs text-gray-400 mb-0.5">
                          Direction
                        </p>
                        <div className="flex items-center gap-2">
                          <span
                            className="text-xs font-bold px-2 py-0.5 rounded-lg"
                            style={{
                              backgroundColor: "#fdf0d0",
                              color: "#a07020",
                            }}
                          >
                            {
                              directions.find(
                                (d) =>
                                  String(d._id) === String(form.id_direction),
                              )?.code_direction
                            }
                          </span>
                          <span className="text-sm font-medium text-gray-800">
                            {
                              directions.find(
                                (d) =>
                                  String(d._id) === String(form.id_direction),
                              )?.nom_direction
                            }
                          </span>
                        </div>
                      </div>

                      {form.id_service && (
                        <>
                          <div
                            className="w-px h-8"
                            style={{ backgroundColor: "#e5e7eb" }}
                          />
                          <div>
                            <p className="text-xs text-gray-400 mb-0.5">
                              Service
                            </p>
                            <p className="text-sm font-medium text-gray-800">
                              {
                                services.find(
                                  (s) =>
                                    String(s._id) === String(form.id_service),
                                )?.nom_service
                              }
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ── Footer fixe ─────────────────────────────────── */}
          <div
            className="px-6 py-4 flex justify-end gap-3"
            style={{ borderTop: "1px solid #f3f4f6" }}
          >
            <Button variant="outline" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button
              className="text-white"
              onClick={handleSave}
              style={{ backgroundColor: "#080c11f1" }}
              disabled={saving}
            >
              {saving
                ? editing
                  ? "Mise à jour..."
                  : "Création..."
                : editing
                  ? "Mettre à jour"
                  : "Créer l'agent"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      {/* Alert suppression agent */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent className="bg-gray-50">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer cet agent ? Toutes ses données
              seront perdues.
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
