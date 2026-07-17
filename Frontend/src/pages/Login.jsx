import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import toast from "react-hot-toast";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { getCurrentLogo } from "../utils/logo";

const INITIAL_FORM_STATE = { identifier: "", password: "" };
const INITIAL_STATS_STATE = {
  agents: 0,
  directions: 0,
  regions: 0,
  regional: 0,
  centrale: 0,
};

const MISSION_ITEMS = [
  {
    icon: "⚡",
    titre: "Énergie pour Tous",
    desc: "Garantir l'accès universel à une énergie propre et fiable.",
  },
  {
    icon: "🛢️",
    titre: "Hydrocarbures",
    desc: "Valoriser les ressources nationales en hydrocarbures.",
  },
  {
    icon: "🌿",
    titre: "Transition Énergétique",
    desc: "Promouvoir les énergies renouvelables à Madagascar.",
  },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL_FORM_STATE);
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [stats, setStats] = useState(INITIAL_STATS_STATE);
  const [statsLoading, setStatsLoading] = useState(true);
  const [logoSrc, setLogoSrc] = useState(getCurrentLogo());

  useEffect(() => {
    const syncLogo = () => setLogoSrc(getCurrentLogo());
    window.addEventListener("app-logo-updated", syncLogo);

    const loadStats = async () => {
      try {
        const res = await api.get("/dashboard/public");
        if (res.data?.success) {
          const payload = res.data.data || {};
          setStats({
            agents: payload.agents ?? 0,
            directions: payload.directions ?? 0,
            regions: payload.regions ?? 0,
            regional: payload.regional ?? 0,
            centrale: payload.centrale ?? 0,
          });
        }
      } catch (err) {
        console.error("Erreur chargement stats login :", err);
      } finally {
        setStatsLoading(false);
      }
    };

    loadStats();
    return () => window.removeEventListener("app-logo-updated", syncLogo);
  }, []);

  const handleChange = ({ target }) =>
    setForm((current) => ({ ...current, [target.name]: target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.identifier || !form.password) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }

    setLoading(true);

    try {
      await login(form.identifier, form.password);
      toast.success("Connexion réussie !");
      navigate("/");
    } catch (err) {
      console.error("❌ Erreur Login :", err);

      toast.error(
        err.response?.data?.message || err.message || "Identifiants incorrects",
      );
    } finally {
      setLoading(false);
    }
  };


  const _statsCards = [
    { value: statsLoading ? "…" : stats.agents, label: "Agents" },
    { value: statsLoading ? "…" : stats.directions, label: "Directions" },
    { value: statsLoading ? "…" : stats.centrale, label: "Agents centrale" },
    { value: statsLoading ? "…" : stats.regional, label: "Agents régional" },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-white bg-cover bg-center">
      <div className="w-full max-w-md rounded-2xl border-2 border-slate-700 bg-[#080c11f1]  p-8 shadow-xl">
        <h1
          className="text-3xl font-bold text-center"
          style={{ fontFamily: "Playfair Display, serif", color: "#c8972a" }}
        >
          Connexion
        </h1>
        {/* Logo mobile */}
        <div className="flex items-center gap-1">
          <img src={logoSrc} alt="MEH" className="w-10 h-10 object-contain" />
          <p
            className="font-bold text-sm text-white"
            style={{ fontFamily: "Playfair Display, serif" }}
          >
            Ministère de l'Énergie et des Hydrocarbures
          </p>
        </div>
        <p className="text-gray-400 text-sm mb-7">
          Accédez à votre espace de gestion des carrières
        </p>
        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email */}
          <div className="space-y-1.5">
            <Label htmlFor="identifier" className="text-gray-700">
              Matricule ou email
            </Label>
            <div className="relative">
              <Mail
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2
                                 text-slate-700 pointer-events-none"
              />
              <Input
                id="identifier"
                name="identifier"
                type="text"
                value={form.identifier}
                onChange={handleChange}
                placeholder="MAT-0000 ou votre@meh.gov.mg"
                className="pl-9 h-10 bg-white border-gray-200
                             focus:border-gray-400"
                disabled={loading}
              />
            </div>
          </div>

          {/* Mot de passe */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <Label htmlFor="password" className="text-gray-700">
                Mot de passe
              </Label>
              <button
                type="button"
                className="text-xs hover:underline"
                style={{ color: "#c8972a" }}
              >
                Mot de passe oublié ?
              </button>
            </div>
            <div className="relative">
              <Lock
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2
                                 text-slate-700 pointer-events-none"
              />
              <Input
                id="password"
                name="password"
                type={showPwd ? "text" : "password"}
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                className="pl-9 pr-9 h-10 bg-white border-gray-200
                             focus:border-gray-400"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2
                                   text-slate-700 hover:text-slate-900"
              >
                {showPwd ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          {/* Se souvenir */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="remember"
              className="w-4 h-4 rounded cursor-pointer"
              style={{ accentColor: "#080c11f1" }}
            />
            <label
              htmlFor="remember"
              className="text-sm text-gray-500 cursor-pointer"
            >
              Se souvenir de moi
            </label>
          </div>

          {/* Submit */}
          <Button
            type="submit"
            className="w-full h-11 font-semibold text-sm
                         shadow-sm hover:opacity-90 transition-opacity text-white"
            disabled={loading}
            style={{ backgroundColor: "#080c11f1" }}
          >
            {loading ? (
              <div className="flex items-center gap-2 color-white">
                <div
                  className="w-4 h-4 border-2 border-white/30
                                  border-t-white rounded-full animate-spin"
                />
                Connexion…
              </div>
            ) : (
              "Se connecter → "
            )}
          </Button>
        </form>
        {/* Footer */}
        <p className="mt-5 text-center text-xs text-gray-300">
          © 2026 MEH — Système GRH v1.0
        </p>
      </div>
    </div>
  );
}
