import { useState, useEffect } from "react";
import api from "../services/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bar, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";
import {
  Users,
  CheckCircle2,
  Palmtree,
  Plane,
  AlertTriangle,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
);

// ── Badges activités ──────────────────────────────────────────
const STATUT_CONFIG = {
  valide: { label: "✓ Validé", cls: "bg-green-100 text-green-800" },
  en_cours: { label: "En cours", cls: "bg-blue-100  text-blue-800" },
  mission: { label: "Mission", cls: "bg-yellow-100 text-yellow-800" },
  absent: { label: "⚠️ Absent", cls: "bg-red-100   text-red-700" },
};

const ALERTE_STYLE = {
  danger: { bar: "#dc2626", bg: "#fff5f5", text: "#991b1b", icon: "⚠️" },
  warning: { bar: "#d97706", bg: "#fffbeb", text: "#92400e", icon: "🎖️" },
  info: { bar: "#2563eb", bg: "#eff6ff", text: "#1e40af", icon: "📅" },
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      setLoading(true);
      try {
        const res = await api.get("/dashboard");
        setData(res.data);
      } catch {
        toast.error("Erreur lors du chargement du tableau de bord");
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex flex-col justify-center items-center h-[60vh] gap-4">
        <Loader2 className="animate-spin text-[#0f1e35]" size={36} />
        <p className="text-sm text-gray-500 font-medium animate-pulse">
          Chargement des données en temps réel...
        </p>
      </div>
    );
  }

  const total = data.stats?.totalAgents || 0;
  const actifs = data.stats?.actifs || 0;
  const congesVal = data.stats?.conges || 0;
  const missionVal = data.stats?.mission || 0;
  const absencesVal = data.stats?.absences || 0;

  const nbHommes = data.sexe?.hommes || 0;
  const nbFemmes = data.sexe?.femmes || 0;
  const totalSexe = nbHommes + nbFemmes;
  const pctHommes = totalSexe ? Math.round((nbHommes / totalSexe) * 100) : 0;
  const pctFemmes = totalSexe ? Math.round((nbFemmes / totalSexe) * 100) : 0;

  const agentsParDirection = data.agentsParDirection || [];
  const agentsParStatut = data.agentsParStatut || [];
  const activites = data.activites || [];
  const affectation = data.affectation || { regional: 0, centrale: 0 };

  const STAT_CARDS = [
    {
      label: "Total Agents",
      value: total,
      delta: "Effectif global",
      deltaUp: true,
      icon: Users,
      color: "#0f1e35",
      bg: "#e8edf3",
    },
    {
      label: "Actifs",
      value: actifs,
      delta: `${total ? Math.round((actifs / total) * 100) : 0}% du total`,
      deltaUp: true,
      icon: CheckCircle2,
      color: "#16a34a",
      bg: "#dcfce7",
    },
    {
      label: "En Congé",
      value: congesVal,
      delta: "Absences autorisées",
      deltaUp: false,
      icon: Palmtree,
      color: "#d97706",
      bg: "#fef3c7",
    },
    {
      label: "En Mission",
      value: missionVal,
      delta: "Déplacements officiels",
      deltaUp: true,
      icon: Plane,
      color: "#2563eb",
      bg: "#dbeafe",
    },
    {
      label: "Absences N.J.",
      value: absencesVal,
      delta: "À régulariser",
      deltaUp: false,
      icon: AlertTriangle,
      color: "#dc2626",
      bg: "#fee2e2",
    },
  ];

  const AFFECTATION_CARD = {
    label: "Répartition Affectation",
    regional: affectation.regional || 0,
    centrale: affectation.centrale || 0,
  };

  const ALERTES = [];
  if (absencesVal > 0) {
    ALERTES.push({
      type: "danger",
      msg: `${absencesVal} absences non justifiées nécessitent une action immédiate.`,
    });
  }
  if (congesVal > 0) {
    ALERTES.push({
      type: "warning",
      msg: `${congesVal} agents sont en congé actuellement.`,
    });
  }
  if (missionVal > 0) {
    ALERTES.push({
      type: "info",
      msg: `${missionVal} agents sont en déplacement de service.`,
    });
  }
  if (ALERTES.length === 0) {
    ALERTES.push({
      type: "info",
      msg: "Aucune alerte RH à signaler aujourd'hui. Tout est en règle !",
    });
  }

  // ── Bar chart ───────────────────────────────────────────────
  const barData = {
    labels: agentsParDirection.map((d) => d.direction),
    datasets: [
      {
        label: "Agents",
        data: agentsParDirection.map((d) => d.total),
        backgroundColor: [
          "#0f1e35",
          "#2563eb",
          "#16a34a",
          "#dc2626",
          "#7c3aed",
          "#d97706",
        ],
        borderRadius: 6,
        borderSkipped: false,
      },
    ],
  };

  const barOptions = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: {
      y: {
        grid: { color: "#f3f4f6" },
        ticks: { font: { size: 12 }, color: "#6b7280" },
        border: { display: false },
      },
      x: {
        grid: { display: false },
        ticks: { font: { size: 12, weight: "600" }, color: "#374151" },
        border: { display: false },
      },
    },
  };

  // ── Doughnut chart ──────────────────────────────────────────
  const doughnutData = {
    labels: agentsParStatut.map((s) => s.statut),
    datasets: [
      {
        data: agentsParStatut.map((s) => s.total),
        backgroundColor: ["#0f1e35", "#c8972a", "#16a34a", "#7c3aed"],
        borderWidth: 3,
        borderColor: "#ffffff",
        hoverBorderColor: "#ffffff",
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    cutout: "72%",
    plugins: {
      legend: {
        position: "bottom",
        labels: {
          font: { size: 12 },
          padding: 16,
          color: "#374151",
          usePointStyle: true,
          pointStyleWidth: 8,
        },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => ` ${ctx.label} : ${ctx.parsed} agents`,
        },
      },
    },
  };

  const firstStatCard = { ...STAT_CARDS[0], label: "Total Agent" };
  const otherStatCards = STAT_CARDS.slice(1);

  const renderStatCard = (stat) => (
    <Card
      key={stat.label}
      className="hover:shadow-md transition-all duration-200
                 hover:-translate-y-0.5 cursor-pointer
                 border-gray-100 overflow-hidden relative"
    >
      <div
        className="absolute bottom-0 left-0 right-0 h-0.5"
        style={{ backgroundColor: stat.color }}
      />
      <CardContent className="p-4">
        <div
          className="w-9 h-9 rounded-lg flex items-center
                     justify-center mb-3 shrink-0"
          style={{ backgroundColor: stat.bg }}
        >
          <stat.icon size={18} style={{ color: stat.color }} />
        </div>
        <p
          className="text-2xl font-bold text-gray-900 leading-none"
          style={{ fontFamily: "Playfair Display, serif" }}
        >
          {stat.value}
        </p>
        <p className="text-xs text-gray-500 uppercase tracking-wide mt-1">
          {stat.label}
        </p>
        <p
          className={`text-xs mt-1.5 font-medium ${
            stat.deltaUp ? "text-green-600" : "text-red-500"
          }`}
        >
          {stat.delta}
        </p>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {/* ── Stat Cards ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {renderStatCard(firstStatCard)}

        {/* ── Répartition par Sexe ─────────────────────────── */}
        <Card className="border-gray-100">
          <CardHeader className="pb-2">
            <CardTitle
              className="text-base font-semibold text-gray-900"
              style={{ fontFamily: "Playfair Display, serif" }}
            >
              Répartition par Sexe
            </CardTitle>
            <p className="text-xs text-gray-400">{total} agents au total</p>
          </CardHeader>
          <CardContent>
            <div className="flex rounded-full overflow-hidden h-4 mb-4">
              <div
                className="flex items-center justify-center text-white
                   text-xs font-bold transition-all"
                style={{
                  width: `${pctHommes}%`,
                  backgroundColor: "#1d4ed8",
                  minWidth: pctHommes > 0 ? "40px" : "0",
                }}
              >
                {pctHommes > 0 ? `${pctHommes}%` : ""}
              </div>
              <div
                className="flex items-center justify-center text-white
                   text-xs font-bold transition-all"
                style={{
                  width: `${pctFemmes}%`,
                  backgroundColor: "#be185d",
                  minWidth: pctFemmes > 0 ? "40px" : "0",
                }}
              >
                {pctFemmes > 0 ? `${pctFemmes}%` : ""}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div
                className="flex items-center gap-3 p-3 rounded-xl"
                style={{ backgroundColor: "#eff6ff" }}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center
                     justify-center text-xl shrink-0"
                  style={{ backgroundColor: "#dbeafe" }}
                >
                  👨
                </div>
                <div>
                  <p
                    className="text-2xl font-bold"
                    style={{
                      color: "#1d4ed8",
                      fontFamily: "Playfair Display, serif",
                    }}
                  >
                    {nbHommes}
                  </p>
                  <p className="text-xs text-gray-500">
                    Masculin — {pctHommes}%
                  </p>
                </div>
              </div>

              <div
                className="flex items-center gap-3 p-3 rounded-xl"
                style={{ backgroundColor: "#fdf2f8" }}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center
                     justify-center text-xl shrink-0"
                  style={{ backgroundColor: "#fce7f3" }}
                >
                  👩
                </div>
                <div>
                  <p
                    className="text-2xl font-bold"
                    style={{
                      color: "#be185d",
                      fontFamily: "Playfair Display, serif",
                    }}
                  >
                    {nbFemmes}
                  </p>
                  <p className="text-xs text-gray-500">
                    Féminin — {pctFemmes}%
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Affectation card */}
        <Card className="border-gray-100">
          <CardHeader className="pb-2">
            <CardTitle
              className="text-base font-semibold text-gray-900"
              style={{ fontFamily: "Playfair Display, serif" }}
            >
              {AFFECTATION_CARD.label}
            </CardTitle>
            <p className="text-xs text-gray-400">
              Total: {AFFECTATION_CARD.regional + AFFECTATION_CARD.centrale}
            </p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div
                className="p-3 rounded-xl"
                style={{ backgroundColor: "#eff6ff" }}
              >
                <p className="text-sm text-gray-600">Régional</p>
                <p className="text-2xl font-bold text-blue-800">
                  {AFFECTATION_CARD.regional}
                </p>
              </div>
              <div
                className="p-3 rounded-xl"
                style={{ backgroundColor: "#fdf2f8" }}
              >
                <p className="text-sm text-gray-600">Centrale</p>
                <p className="text-2xl font-bold text-pink-700">
                  {AFFECTATION_CARD.centrale}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        {otherStatCards.map(renderStatCard)}
      </div>

      {/* ── Charts Row ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bar chart */}
        <Card className="lg:col-span-2 border-gray-100">
          <CardHeader className="pb-1">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle
                  className="text-base font-semibold text-gray-900"
                  style={{ fontFamily: "Playfair Display, serif" }}
                >
                  Agents par Direction
                </CardTitle>
                <p className="text-xs text-gray-400 mt-0.5">
                  Répartition du personnel — exercice en cours
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            {agentsParDirection.length > 0 ? (
              <Bar data={barData} options={barOptions} height={90} />
            ) : (
              <p className="text-sm text-gray-400 py-12 text-center">
                Aucune donnée géographique à représenter
              </p>
            )}
          </CardContent>
        </Card>

        {/* Doughnut chart */}
        <Card className="border-gray-100">
          <CardHeader className="pb-1">
            <CardTitle
              className="text-base font-semibold text-gray-900"
              style={{ fontFamily: "Playfair Display, serif" }}
            >
              Par Statut
            </CardTitle>
            <p className="text-xs text-gray-400 mt-0.5">Tous les agents</p>
          </CardHeader>
          <CardContent className="flex flex-col items-center pt-2">
            <div className="relative w-44 h-44">
              <Doughnut data={doughnutData} options={doughnutOptions} />
              {/* Valeur centre */}
              <div
                className="absolute inset-0 flex flex-col items-center
                              justify-center pointer-events-none "
              >
                <div className="mb-16">
                  <p
                    className="text-2xl font-bold text-gray-900"
                    style={{ fontFamily: "Playfair Display, serif" }}
                  >
                    {total}
                  </p>
                  <p className="text-xs text-gray-400">Agents</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Activités + Alertes ─────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tableau activités récentes */}
        <Card className="lg:col-span-2 border-gray-100">
          <CardHeader className="pb-0">
            <div className="flex items-center justify-between">
              <CardTitle
                className="text-base font-semibold text-gray-900"
                style={{ fontFamily: "Playfair Display, serif" }}
              >
                Dernières Activités RH
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-gray-400 hover:text-gray-600 gap-1"
                onClick={() => navigate("/agents")}
              >
                Voir tous <ArrowRight size={12} />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0 mt-3">
            <table className="w-full text-sm">
              <thead>
                <tr
                  style={{
                    backgroundColor: "#f9fafb",
                    borderBottom: "1px solid #f3f4f6",
                  }}
                >
                  {["Agent", "Action", "Date", "Par", "Statut"].map((h) => (
                    <th
                      key={h}
                      className="text-left px-5 py-2.5 font-semibold
                                 text-gray-500 uppercase tracking-wide"
                      style={{ fontSize: "11px" }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {activites.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-8 text-center text-gray-400"
                    >
                      Aucune activité enregistrée
                    </td>
                  </tr>
                ) : (
                  activites.map((a) => {
                    const s = STATUT_CONFIG[a.statut] || {
                      label: a.statut,
                      cls: "bg-gray-100 text-gray-600",
                    };
                    return (
                      <tr
                        key={a.id}
                        className="hover:bg-gray-50 transition-colors"
                        style={{ borderBottom: "1px solid #f9fafb" }}
                      >
                        <td className="px-5 py-3 font-medium text-gray-900 text-sm">
                          {a.agent}
                        </td>
                        <td className="px-5 py-3 text-gray-600 text-xs">
                          {a.action}
                        </td>
                        <td
                          className="px-5 py-3 text-gray-400"
                          style={{
                            fontFamily: "DM Mono, monospace",
                            fontSize: "12px",
                          }}
                        >
                          {a.date}
                        </td>
                        <td className="px-5 py-3 text-gray-500 text-sm">
                          {a.par}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5
                                       rounded-full text-xs font-semibold ${s.cls}`}
                          >
                            {s.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        {/* Alertes */}
        <div className="space-y-3">
          <h3
            className="font-semibold text-gray-900 text-sm"
            style={{ fontFamily: "Playfair Display, serif" }}
          >
            Alertes & Rappels
          </h3>
          {ALERTES.map((alerte, i) => {
            const style = ALERTE_STYLE[alerte.type] || ALERTE_STYLE.info;
            return (
              <div
                key={i}
                className="flex gap-3 p-3.5 rounded-lg border-l-4"
                style={{
                  backgroundColor: style.bg,
                  borderLeftColor: style.bar,
                }}
              >
                <span className="text-base shrink-0">{style.icon}</span>
                <p
                  className="text-sm leading-snug font-medium"
                  style={{ color: style.text }}
                  dangerouslySetInnerHTML={{
                    __html: alerte.msg.replace(
                      /(\d+ \w+|\d+)/,
                      "<strong>$1</strong>",
                    ),
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
