import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import toast from "react-hot-toast";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [stats, setStats] = useState({
    agents: 0,
    directions: 0,
    regions: 0,
    regional: 0,
    centrale: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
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
  }, []);

  const handleChange = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.identifier || !form.password) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }

    setLoading(true);

    try {
      const result = await login(form.identifier, form.password);

      console.log("✅ Connexion OK :", result);
      console.log("✅ Token :", localStorage.getItem("grh_token"));
      console.log("✅ User :", localStorage.getItem("grh_user"));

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

  const fillDemo = () =>
    setForm({ identifier: "MAT-0000", password: "password" });

  return (
    <div
      className="h-screen w-screen flex overflow-hidden"
      style={{ backgroundColor: "#0f1e35" }}
    >
      {/* ── Panneau gauche ───────────────────────────────── */}
      <div
        className="hidden lg:flex lg:w-1/2 flex-col justify-between
                   p-10 relative overflow-hidden"
        style={{ backgroundColor: "#0f1e35" }}
      >
        {/* Décorations fond */}
        <div
          className="absolute -top-20 -left-20 w-72 h-72 rounded-full"
          style={{ background: "rgba(255,255,255,0.02)" }}
        />
        <div
          className="absolute -bottom-24 -right-12 w-64 h-64 rounded-full"
          style={{ background: "rgba(200,151,42,0.05)" }}
        />

        {/* Logo + nom ministère */}
        <div className="relative z-10 flex items-center gap-4">
          <img
            src="/Logo-MEH.png"
            alt="Logo MEH"
            className="w-14 h-14 object-contain"
          />
          <div>
            <p
              className="text-white font-bold text-sm leading-snug"
              style={{ fontFamily: "Playfair Display, serif" }}
            >
              Ministère de l'Énergie
              <br />
              et des Hydrocarbures
            </p>
            <p
              className="text-xs tracking-widest uppercase mt-1"
              style={{ color: "#c8972a", fontSize: "9px" }}
            >
              Source de Bien Être, Pilier du Développement
            </p>
          </div>
        </div>

        {/* Missions */}
        <div className="relative z-10 space-y-4">
          <div>
            <div
              className="w-8 h-0.5 mb-3"
              style={{ backgroundColor: "#c8972a" }}
            />
            <p
              className="text-white/40 text-xs uppercase tracking-widest
                          font-semibold mb-4"
            >
              Nos Missions
            </p>
          </div>
          {[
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
          ].map((m, i) => (
            <div key={i} className="flex gap-3">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center
                           text-base shrink-0"
                style={{ backgroundColor: "rgba(255,255,255,0.06)" }}
              >
                {m.icon}
              </div>
              <div>
                <p className="text-white font-semibold text-xs mb-0.5">
                  {m.titre}
                </p>
                <p
                  className="text-white/40 leading-relaxed"
                  style={{ fontSize: "11px" }}
                >
                  {m.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Stats */}
        <div className="relative z-10">
          <div
            className="h-px mb-4"
            style={{ backgroundColor: "rgba(255,255,255,0.07)" }}
          />
          <div className="grid grid-cols-2 gap-3">
            {[
              { val: statsLoading ? "…" : stats.agents, label: "Agents" },
              {
                val: statsLoading ? "…" : stats.directions,
                label: "Directions",
              },
              {
                val: statsLoading ? "…" : stats.centrale,
                label: "Agents centrale",
              },
              {
                val: statsLoading ? "…" : stats.regional,
                label: "Agents régional",
              },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl p-3"
                style={{
                  backgroundColor: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.07)",
                }}
              >
                <p
                  className="text-xl font-bold leading-none"
                  style={{
                    color: "#c8972a",
                    fontFamily: "Playfair Display, serif",
                  }}
                >
                  {s.val}
                </p>
                <p className="text-white/40 mt-1" style={{ fontSize: "10px" }}>
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Panneau droit — formulaire ───────────────────── */}
      <div
        className="flex-1 flex items-center justify-center p-8
                   rounded-l-3xl"
        style={{ backgroundColor: "#f9fafb" }}
      >
        <div className="w-full max-w-sm">
          {/* Logo mobile */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <img
              src="/logo-meh.png"
              alt="MEH"
              className="w-10 h-10 object-contain"
            />
            <p
              className="font-bold text-sm text-gray-900"
              style={{ fontFamily: "Playfair Display, serif" }}
            >
              Ministère de l'Énergie et des Hydrocarbures
            </p>
          </div>

          {/* Titre */}
          <p
            className="text-xs font-bold uppercase tracking-widest mb-2"
            style={{ color: "#c8972a" }}
          >
            Système GRH — MEH
          </p>
          <h1
            className="text-3xl font-bold text-gray-900 mb-1"
            style={{ fontFamily: "Playfair Display, serif" }}
          >
            Connexion
          </h1>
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
                                 text-gray-400 pointer-events-none"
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
                                 text-gray-400 pointer-events-none"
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
                                   text-gray-400 hover:text-gray-600"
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
                style={{ accentColor: "#0f1e35" }}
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
              style={{ backgroundColor: "#0f1e35" }}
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

          {/* Compte test */}
          <div
            className="mt-5 p-3.5 rounded-xl border"
            style={{ backgroundColor: "#fffbeb", borderColor: "#fde68a" }}
          >
            <p
              className="text-xs font-bold uppercase tracking-wide mb-1.5"
              style={{ color: "#92400e" }}
            >
              Compte de test
            </p>
            <p className="font-mono text-xs" style={{ color: "#b45309" }}>
              🆔 MAT-0000
            </p>
            <p className="font-mono text-xs" style={{ color: "#b45309" }}>
              📧 admin@ministere.mg
            </p>
            <p className="font-mono text-xs" style={{ color: "#b45309" }}>
              🔑 password
            </p>
            <button
              onClick={fillDemo}
              className="mt-1.5 text-xs underline"
              style={{ color: "#c8972a" }}
            >
              Remplir automatiquement
            </button>
          </div>

          {/* Footer */}
          <p className="mt-5 text-center text-xs text-gray-300">
            © 2026 MEH — Système GRH v1.0
          </p>
        </div>
      </div>
    </div>
  );
}
