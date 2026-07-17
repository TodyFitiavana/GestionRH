import { useState, useEffect } from 'react'
import api from '../services/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  FileText, Download, Users, CalendarOff,
  Palmtree, Plane, TrendingUp, BarChart3,
  FileSpreadsheet, Printer, Loader2,
} from 'lucide-react'
import toast from 'react-hot-toast'

const CATEGORIES = ['Tous', 'RH', 'Mouvements', 'Statistiques']

export default function Rapports() {
  const [activeCategory, setActiveCategory] = useState('Tous')
  const [counts, setCounts] = useState({
    agents: 0,
    avancements: 0,
    absences: 0,
    conges: 0,
    missions: 0,
    directions: 0,
    statuts: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchCounts = async () => {
      setLoading(true)
      try {
        const [dashRes, avRes, dirRes, stRes] = await Promise.all([
          api.get("/dashboard"),
          api.get("/avancements"),
          api.get("/directions"),
          api.get("/statuts")
        ])

        setCounts({
          agents: dashRes.data.stats?.totalAgents || 0,
          avancements: avRes.data.count || 0,
          absences: dashRes.data.stats?.absences || 0,
          conges: dashRes.data.stats?.conges || 0,
          missions: dashRes.data.stats?.mission || 0,
          directions: dirRes.data.count || 0,
          statuts: stRes.data.count || 0
        })
      } catch {
        toast.error("Erreur lors de la récupération des statistiques de rapport")
      } finally {
        setLoading(false)
      }
    }
    fetchCounts()
  }, [])

  const RAPPORTS = [
    {
      id:       1,
      titre:    'État du Personnel',
      desc:     'Liste nominative complète avec statuts, grades et fonctions',
      icon:     Users,
      color:   '#1d4ed8',
      bg:      '#dbeafe',
      data:     counts.agents,
      unite:   'agents',
      category: 'RH',
    },
    {
      id:       2,
      titre:    'Rapport Carrières',
      desc:     'Historique des avancements, nominations et mutations',
      icon:     TrendingUp,
      color:   '#7c3aed',
      bg:      '#ede9fe',
      data:     counts.avancements,
      unite:   'avancements',
      category: 'RH',
    },
    {
      id:       3,
      titre:    'Rapport Absences',
      desc:     'Taux d\'absentéisme et détail des absences par agent',
      icon:     CalendarOff,
      color:   '#dc2626',
      bg:      '#fee2e2',
      data:     counts.absences,
      unite:   'absences',
      category: 'Mouvements',
    },
    {
      id:       4,
      titre:    'Solde Congés',
      desc:     'Récapitulatif des congés pris et soldes restants',
      icon:     Palmtree,
      color:   '#d97706',
      bg:      '#fef3c7',
      data:     counts.conges,
      unite:   'congés',
      category: 'Mouvements',
    },
    {
      id:       5,
      titre:    'Rapport Missions',
      desc:     'Déplacements effectués, destinations et budgets',
      icon:     Plane,
      color:   '#0284c7',
      bg:      '#e0f2fe',
      data:     counts.missions,
      unite:   'missions',
      category: 'Mouvements',
    },
    {
      id:       6,
      titre:    'Agents par Direction',
      desc:     'Répartition des effectifs par direction et service',
      icon:     BarChart3,
      color:   '#c8972a',
      bg:      '#f3f4f6',
      data:     counts.directions,
      unite:   'directions',
      category: 'Statistiques',
    },
    {
      id:       7,
      titre:    'Agents par Statut',
      desc:     'Répartition ELD, EFA, EFD, ELT avec pourcentages',
      icon:     BarChart3,
      color:   '#be185d',
      bg:      '#fce7f3',
      data:     counts.statuts,
      unite:   'statuts',
      category: 'Statistiques',
    },
    {
      id:       8,
      titre:    'Avancements Dus',
      desc:     'Liste des agents éligibles à un avancement de grade',
      icon:     TrendingUp,
      color:   '#080c11f1',
      bg:      '#e8edf3',
      data:     counts.avancements,
      unite:   'agents éligibles',
      category: 'RH',
    },
  ]

  const CHIFFRES = [
    { label: 'Total Agents',   value: counts.agents, color: '#080c11f1', bg: '#e8edf3' },
    { label: 'Absences',  value: counts.absences,             color: '#dc2626', bg: '#fee2e2' },
    { label: 'Congés',    value: counts.conges,               color: '#d97706', bg: '#fef3c7' },
    { label: 'Missions',  value: counts.missions,             color: '#0284c7', bg: '#e0f2fe' },
  ]

  const filtered = RAPPORTS.filter(r =>
    activeCategory === 'Tous' || r.category === activeCategory
  )

  const handleGenerer = (rapport) => {
    toast.success(`Génération de "${rapport.titre}" en cours...`)
  }

  const handleExporter = (format) => {
    toast.success(`Export ${format} lancé`)
  }

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-[60vh] gap-4">
        <Loader2 className="animate-spin text-[#080c11f1]" size={36} />
        <p className="text-sm text-gray-500 font-medium">Chargement des rapports en cours...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">

      {/* ── Header ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h2
            className="text-xl font-bold text-gray-900"
            style={{ fontFamily: 'Playfair Display, serif' }}
          >
            Rapports & Statistiques
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Générez et exportez vos rapports RH
          </p>
        </div>

        {/* Export global */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="gap-2 h-9 text-sm"
            onClick={() => handleExporter('Excel')}
          >
            <FileSpreadsheet size={15} />
            Excel
          </Button>
          <Button
            variant="outline"
            className="gap-2 h-9 text-sm"
            onClick={() => handleExporter('PDF')}
          >
            <FileText size={15} />
            PDF
          </Button>
          <Button
            variant="outline"
            className="gap-2 h-9 text-sm"
            onClick={() => handleExporter('Impression')}
          >
            <Printer size={15} />
            Imprimer
          </Button>
        </div>
      </div>

      {/* ── Chiffres clés ──────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {CHIFFRES.map(c => (
          <Card key={c.label} className="border-gray-100">
            <CardContent className="p-4">
              <div
                className="w-8 h-8 rounded-lg flex items-center
                           justify-center mb-3"
                style={{ backgroundColor: c.bg }}
              >
                <BarChart3 size={15} style={{ color: c.color }} />
              </div>
              <p
                className="text-2xl font-bold text-gray-900"
                style={{ fontFamily: 'Playfair Display, serif' }}
              >
                {c.value}
              </p>
              <p className="text-xs text-gray-500 uppercase
                            tracking-wide mt-1">
                {c.label}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ── Filtres catégories ─────────────────────────────── */}
      <div className="flex items-center gap-2 flex-wrap">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className="px-4 py-1.5 rounded-full text-sm font-medium
                       transition-all duration-150"
            style={
              activeCategory === cat
                ? { backgroundColor: '#080c11f1', color: '#fff' }
                : { backgroundColor: '#f3f4f6', color: '#6b7280' }
            }
          >
            {cat}
          </button>
        ))}
      </div>

      {/* ── Grille rapports ────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map(rapport => (
          <Card
            key={rapport.id}
            className="border-gray-100 hover:shadow-md transition-all
                       duration-200 hover:-translate-y-0.5 overflow-hidden"
          >
            {/* Barre colorée */}
            <div
              className="h-1"
              style={{ backgroundColor: rapport.color }}
            />

            <CardContent className="p-5">
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center
                               justify-center flex-shrink-0"
                    style={{ backgroundColor: rapport.bg }}
                  >
                    <rapport.icon
                      size={18}
                      style={{ color: rapport.color }}
                    />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">
                      {rapport.titre}
                    </p>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full
                                 font-medium mt-1 inline-block"
                      style={{
                        backgroundColor: rapport.bg,
                        color:           rapport.color,
                      }}
                    >
                      {rapport.category}
                    </span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <p className="text-xs text-gray-500 leading-relaxed mb-4">
                {rapport.desc}
              </p>

              {/* Séparateur */}
              <div
                className="h-px mb-4"
                style={{ backgroundColor: '#f3f4f6' }}
              />

              {/* Data + Actions */}
              <div className="flex items-center justify-between">
                <div>
                  <p
                    className="text-xl font-bold"
                    style={{
                      color:      rapport.color,
                      fontFamily: 'Playfair Display, serif',
                    }}
                  >
                    {rapport.data}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {rapport.unite}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs gap-1.5"
                    onClick={() => handleGenerer(rapport)}
                  >
                    <FileText size={12} />
                    Générer
                  </Button>
                  <Button
                    size="sm"
                    className="h-8 text-xs gap-1.5"
                    style={{ backgroundColor: rapport.color }}
                    onClick={() => handleExporter('PDF')}
                  >
                    <Download size={12} />
                    Export
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ── Rapport récent ─────────────────────────────────── */}
      <Card className="border-gray-100">
        <CardHeader className="pb-3">
          <CardTitle
            className="text-base font-semibold text-gray-900"
            style={{ fontFamily: 'Playfair Display, serif' }}
          >
            Historique des exports
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr style={{
                backgroundColor: '#f9fafb',
                borderBottom:    '1px solid #f3f4f6',
              }}>
                {['Rapport', 'Format', 'Généré par', 'Date', 'Statut'].map(h => (
                  <th
                    key={h}
                    className="text-left px-5 py-3 font-semibold
                               text-gray-500 uppercase tracking-wide"
                    style={{ fontSize: '11px' }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                { rapport: 'État du Personnel',  format: 'PDF',   par: 'Administrateur', date: '2026-03-25', statut: 'success' },
                { rapport: 'Rapport Absences',   format: 'Excel', par: 'Administrateur', date: '2026-03-20', statut: 'success' },
                { rapport: 'Solde Congés',       format: 'PDF',   par: 'Administrateur', date: '2026-03-15', statut: 'success' },
                { rapport: 'Agents par Statut',  format: 'PDF',   par: 'Administrateur', date: '2026-03-10', statut: 'success' },
              ].map((h, i) => (
                <tr
                  key={i}
                  className="hover:bg-gray-50 transition-colors"
                  style={{ borderBottom: '1px solid #f9fafb' }}
                >
                  <td className="px-5 py-3 font-medium text-gray-900">
                    {h.rapport}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className="inline-flex items-center px-2.5 py-0.5
                                 rounded-full text-xs font-semibold"
                      style={
                        h.format === 'PDF'
                          ? { backgroundColor: '#fee2e2', color: '#dc2626' }
                          : { backgroundColor: '#f3f4f6', color: '#c8972a' }
                      }
                    >
                      {h.format}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-600">{h.par}</td>
                  <td
                    className="px-5 py-3 text-gray-400"
                    style={{
                      fontFamily: 'DM Mono, monospace',
                      fontSize:   '12px',
                    }}
                  >
                    {h.date}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className="inline-flex items-center px-2.5 py-0.5
                                 rounded-full text-xs font-semibold"
                      style={{
                        backgroundColor: '#f3f4f6',
                        color:           '#c8972a',
                      }}
                    >
                      ✓ Succès
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

    </div>
  )
}
