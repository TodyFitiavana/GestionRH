// ── Sexe ─────────────────────────────────────────────────────
export const SEXES = [
  { value: 'M', label: 'Masculin'  },
  { value: 'F', label: 'Féminin'   },
]

// ── Catégories (niveaux) ──────────────────────────────────────
export const CATEGORIES = [
  { id_categorie: 1, libelle: 'CAT 1', niveau: 1 },
  { id_categorie: 2, libelle: 'CAT 2', niveau: 2 },
  { id_categorie: 3, libelle: 'CAT 3', niveau: 3 },
  { id_categorie: 4, libelle: 'CAT 4', niveau: 4 },
  { id_categorie: 5, libelle: 'CAT 5', niveau: 5 },
  { id_categorie: 6, libelle: 'CAT 6', niveau: 6 },
  { id_categorie: 7, libelle: 'CAT 7', niveau: 7 },
  { id_categorie: 8, libelle: 'CAT 8', niveau: 8 },
]

// ── Corps — chaque corps est lié à une catégorie ──────────────
export const CORPS = [
  { id_corps: 1, nom_corps: 'Ingénieur',          id_categorie: 8 },
  { id_corps: 2, nom_corps: 'Concepteur',          id_categorie: 8 },
  { id_corps: 3, nom_corps: 'Réalisateur',         id_categorie: 6 },
  { id_corps: 4, nom_corps: 'Réalisateur Adjoint', id_categorie: 5 },
  { id_corps: 5, nom_corps: 'Technicien',          id_categorie: 4 },
  { id_corps: 6, nom_corps: 'Encadreur',           id_categorie: 3 },
  { id_corps: 7, nom_corps: 'Opérateur',           id_categorie: 2 },
  { id_corps: 8, nom_corps: 'Sous-Opérateur',      id_categorie: 1 },
]

// ── Mettre à jour GRADES avec STO ────────────────────────────
export const GRADES = [
  { id_grade: 1, nom_grade: 'Grade I'      },
  { id_grade: 2, nom_grade: 'Grade II'     },
  { id_grade: 3, nom_grade: 'Grade III'    },
  { id_grade: 4, nom_grade: 'Hors Classe'  },
  { id_grade: 5, nom_grade: 'STO'          }, 
]
export const MOCK_USER = {
  id_user: 1,
  nom: "Administrateur",
  email: "admin@ministere.mg",
  role: "admin",
};

export const STATUTS = [
  { id_statut: 1, libelle: "ELD" },
  { id_statut: 2, libelle: "EFA" },
  { id_statut: 3, libelle: "EFD" },
  { id_statut: 4, libelle: "ELT" },
];


export const DIRECTIONS = [
  {
    id_direction: 1,
    nom_direction: "Direction Ressources Humaines ",
    code_direction: "DRH",
    id_structure: 1,
  },
  {
    id_direction: 2,
    nom_direction: "Direction Administrative et Financière",
    code_direction: "DAF",
    id_structure: 1,
  },
  {
    id_direction: 3,
    nom_direction: "Direction Systèmes d'Information",
    code_direction: "DSI",
    id_structure: 1,
  },
  {
    id_direction: 4,
    nom_direction: "Direction Communication et Médias",
    code_direction: "DCM",
    id_structure: 1,
  },
  {
    id_direction: 5,
    nom_direction: "Direction Planification",
    code_direction: "DPL",
    id_structure: 1,
  },
  {
    id_direction: 6,
    nom_direction: "Direction Juridique et Fiscale",
    code_direction: "DJF",
    id_structure: 1,
  },
];

export const SERVICES = [
  {
    id_service: 1,
    nom_service: "Service Gestion du Personnel",
    id_direction: 1,
  },
  {
    id_service: 2,
    nom_service: "Service Formation et Développement",
    id_direction: 1,
  },
  { id_service: 3, nom_service: "Service Comptabilité", id_direction: 2 },
  { id_service: 4, nom_service: "Service Budget et Finances", id_direction: 2 },
  { id_service: 5, nom_service: "Service Infrastructure IT", id_direction: 3 },
  {
    id_service: 6,
    nom_service: "Service Communication Interne",
    id_direction: 4,
  },
  {
    id_service: 7,
    nom_service: "Service Planification Stratégique",
    id_direction: 5,
  },
  {
    id_service: 8,
    nom_service: "Service Affaires Juridiques",
    id_direction: 6,
  },
];

export const FONCTIONS = [
  { id_fonction: 1, nom_fonction: "Directeur Général", id_service: 1 },
  { id_fonction: 2, nom_fonction: "Directeur", id_service: 1 },
  { id_fonction: 3, nom_fonction: "Chef de Service", id_service: 1 },
  { id_fonction: 4, nom_fonction: "Chef de Bureau", id_service: 2 },
  { id_fonction: 5, nom_fonction: "Agent d'exécution", id_service: 2 },
  { id_fonction: 6, nom_fonction: "Comptable Principal", id_service: 3 },
  { id_fonction: 7, nom_fonction: "Technicien IT", id_service: 5 },
  { id_fonction: 8, nom_fonction: "Juriste", id_service: 8 },
];

export const AGENTS = [
  {
    id_agent: 1,
    sexe:'M',
    matricule: "MAT-2010-0001",
    nom: "Rakoto",
    prenoms: "Rabe Jean",
    date_naissance: "1980-05-12",
    tel: "034 12 345 67",
    date_recrutement: "2010-01-15",
    date_nomination: "2024-01-10",
    id_statut: 1,
    id_fonction: 3,
    id_direction: 1,
    statut: { libelle: "ELD" },
    fonction: {
      nom_fonction: "Chef de Service",
      service: {
        nom_service: "Service Gestion du Personnel",
        direction: { nom_direction: "Direction RH", code_direction: "DRHF" },
      },
    },
    situation: "actif",
  },
  {
    id_agent: 2,
    sexe:'M',
    matricule: "MAT-2015-0042",
    nom: "Zafy",
    prenoms: "Hery Michel",
    date_naissance: "1990-08-22",
    tel: "033 98 765 43",
    date_recrutement: "2015-03-01",
    date_nomination: "2022-06-15",
    id_statut: 2,
    id_fonction: 5,
    id_direction: 2,
    statut: { libelle: "EFA" },
    fonction: {
      nom_fonction: "Agent d'exécution",
      service: {
        nom_service: "Service Comptabilité",
        direction: { nom_direction: "Direction Admin", code_direction: "DAF" },
      },
    },
    situation: "conge",
  },
  {
    id_agent: 3,
    sexe:'F',
    matricule: "MAT-2018-0089",
    nom: "Miora",
    prenoms: "Faniry Claudine",
    date_naissance: "1985-11-30",
    tel: "032 55 123 45",
    date_recrutement: "2018-07-10",
    date_nomination: "2023-09-01",
    id_statut: 1,
    id_fonction: 4,
    id_direction: 3,
    statut: { libelle: "ELD" },
    fonction: {
      nom_fonction: "Chef de Bureau",
      service: {
        nom_service: "Service Infrastructure IT",
        direction: { nom_direction: "Direction SI", code_direction: "DSI" },
      },
    },
    situation: "mission",
  },
  {
    id_agent: 4,
    sexe:'F',
    matricule: "MAT-2020-0115",
    nom: "Andriana",
    prenoms: "Vola Sylvestre",
    date_naissance: "1995-03-17",
    tel: "034 77 654 32",
    date_recrutement: "2020-09-01",
    date_nomination: null,
    id_statut: 2,
    id_fonction: 5,
    id_direction: 1,
    statut: { libelle: "EFA" },
    fonction: {
      nom_fonction: "Agent d'exécution",
      service: {
        nom_service: "Service Gestion du Personnel",
        direction: { nom_direction: "Direction RH", code_direction: "DRHF" },
      },
    },
    situation: "absent",
  },
  {
    id_agent: 5,
    sexe:'F',
    matricule: "MAT-2012-0058",
    nom: "Ny Narindra",
    prenoms: "Harivola",
    date_naissance: "1978-07-04",
    tel: "033 11 222 33",
    date_recrutement: "2012-04-20",
    date_nomination: "2020-01-05",
    id_statut: 3,
    id_fonction: 2,
    id_direction: 5,
    statut: { libelle: "EFD" },
    fonction: {
      nom_fonction: "Directeur",
      service: {
        nom_service: "Service Planification",
        direction: { nom_direction: "Direction PL", code_direction: "DPL" },
      },
    },
    situation: "actif",
  },
  {
    id_agent: 6,
    sexe:'M',
    matricule: "MAT-2019-0203",
    nom: "Tsilavina",
    prenoms: "Marc Andry",
    date_naissance: "1988-12-09",
    tel: "032 44 987 65",
    date_recrutement: "2019-02-14",
    date_nomination: "2023-03-20",
    id_statut: 1,
    id_fonction: 7,
    id_direction: 3,
    statut: { libelle: "ELD" },
    fonction: {
      nom_fonction: "Technicien IT",
      service: {
        nom_service: "Service Infrastructure IT",
        direction: { nom_direction: "Direction SI", code_direction: "DSI" },
      },
    },
    situation: "actif",
  },
  {
    id_agent: 7,
    sexe:'F',
    matricule: "MAT-2022-0301",
    nom: "Soavelina",
    prenoms: "Fara Betsokely",
    date_naissance: "1998-06-25",
    tel: "034 66 111 22",
    date_recrutement: "2022-11-01",
    date_nomination: null,
    id_statut: 4,
    id_fonction: 5,
    id_direction: 2,
    statut: { libelle: "ELT" },
    fonction: {
      nom_fonction: "Agent d'exécution",
      service: {
        nom_service: "Service Budget",
        direction: { nom_direction: "Direction Admin", code_direction: "DAF" },
      },
    },
    situation: "actif",
  },
  {
    id_agent: 8,
    sexe:'F',
    matricule: "MAT-2016-0147",
    nom: "Ravelona",
    prenoms: "Nadia Christelle",
    date_naissance: "1986-09-14",
    tel: "033 22 333 44",
    date_recrutement: "2016-06-01",
    date_nomination: "2021-07-01",
    id_statut: 1,
    id_fonction: 3,
    id_direction: 4,
    statut: { libelle: "ELD" },
    fonction: {
      nom_fonction: "Chef de Service",
      service: {
        nom_service: "Service Communication",
        direction: { nom_direction: "Direction CM", code_direction: "DCM" },
      },
    },
    situation: "conge",
  },
];

export const AVANCEMENTS = [
  {
    id_avancement: 1,
    id_agent: 1,
    id_grade: 3,
    date_avancement: "2026-03-01",
    decision: "Arrêté n°456/2026",
    grade: { nom_grade: "Grade III" },
    agent: { nom: "Rakoto", prenoms: "Rabe Jean" },
  },
  {
    id_avancement: 2,
    id_agent: 1,
    id_grade: 2,
    date_avancement: "2022-07-15",
    decision: "Note 17/20",
    grade: { nom_grade: "Grade II" },
    agent: { nom: "Rakoto", prenoms: "Rabe Jean" },
  },
  {
    id_avancement: 3,
    id_agent: 5,
    id_grade: 4,
    date_avancement: "2025-01-10",
    decision: "Décision n°001/2025",
    grade: { nom_grade: "Hors Classe" },
    agent: { nom: "Ny Narindra", prenoms: "Harivola" },
  },
  {
    id_avancement: 4,
    id_agent: 3,
    id_grade: 2,
    date_avancement: "2024-05-20",
    decision: "Arrêté n°289/2024",
    grade: { nom_grade: "Grade II" },
    agent: { nom: "Miora", prenoms: "Faniry Claudine" },
  },
];

export const CONGES = [
  {
    id_conge: 1,
    type_conge: "Annuel",
    date_deb: "2026-03-24",
    date_fin: "2026-04-04",
    id_agent: 2,
    statut: "en_cours",
    agent: { nom: "Zafy", prenoms: "Hery Michel", matricule: "MAT-2015-0042" },
  },
  {
    id_conge: 2,
    type_conge: "Annuel",
    date_deb: "2026-04-01",
    date_fin: "2026-04-15",
    id_agent: 8,
    statut: "en_attente",
    agent: {
      nom: "Ravelona",
      prenoms: "Nadia Christelle",
      matricule: "MAT-2016-0147",
    },
  },
  {
    id_conge: 3,
    type_conge: "Maternité",
    date_deb: "2026-02-15",
    date_fin: "2026-05-14",
    id_agent: 7,
    statut: "en_cours",
    agent: {
      nom: "Soavelina",
      prenoms: "Fara Betsokely",
      matricule: "MAT-2022-0301",
    },
  },
  {
    id_conge: 4,
    type_conge: "Maladie",
    date_deb: "2026-03-10",
    date_fin: "2026-03-14",
    id_agent: 6,
    statut: "termine",
    agent: {
      nom: "Tsilavina",
      prenoms: "Marc Andry",
      matricule: "MAT-2019-0203",
    },
  },
];

export const ABSENCES = [
  {
    id_absence: 1,
    cause: "Non justifiée",
    nombre_jours: 3,
    date: "2026-03-20",
    id_agent: 4,
    agent: {
      nom: "Andriana",
      prenoms: "Vola Sylvestre",
      matricule: "MAT-2020-0115",
    },
  },
  {
    id_absence: 2,
    cause: "Maladie",
    nombre_jours: 2,
    date: "2026-03-18",
    id_agent: 2,
    agent: { nom: "Zafy", prenoms: "Hery Michel", matricule: "MAT-2015-0042" },
  },
  {
    id_absence: 3,
    cause: "Familiale",
    nombre_jours: 1,
    date: "2026-03-10",
    id_agent: 6,
    agent: {
      nom: "Tsilavina",
      prenoms: "Marc Andry",
      matricule: "MAT-2019-0203",
    },
  },
  {
    id_absence: 4,
    cause: "Non justifiée",
    nombre_jours: 1,
    date: "2026-03-25",
    id_agent: 7,
    agent: {
      nom: "Soavelina",
      prenoms: "Fara Betsokely",
      matricule: "MAT-2022-0301",
    },
  },
  {
    id_absence: 5,
    cause: "Non justifiée",
    nombre_jours: 2,
    date: "2026-03-22",
    id_agent: 1,
    agent: { nom: "Rakoto", prenoms: "Rabe Jean", matricule: "MAT-2010-0001" },
  },
];

export const MISSIONS = [
  {
    id_mission: 1,
    localisation: "Tamatave",
    objet: "Réunion régionale RH",
    date_deb: "2026-03-22",
    date_fin: "2026-03-26",
    type: "Nationale",
    statut: "en_cours",
    agents: [{ id_agent: 3, nom: "Miora", prenoms: "Faniry Claudine" }],
  },
  {
    id_mission: 2,
    localisation: "Paris, France",
    objet: "Formation IA & Administration",
    date_deb: "2026-03-28",
    date_fin: "2026-04-05",
    type: "Internationale",
    statut: "planifiee",
    agents: [{ id_agent: 6, nom: "Tsilavina", prenoms: "Marc Andry" }],
  },
  {
    id_mission: 3,
    localisation: "Fianarantsoa",
    objet: "Audit interne RH",
    date_deb: "2026-03-15",
    date_fin: "2026-03-19",
    type: "Nationale",
    statut: "termine",
    agents: [
      { id_agent: 1, nom: "Rakoto", prenoms: "Rabe Jean" },
      { id_agent: 5, nom: "Ny Narindra", prenoms: "Harivola" },
    ],
  },
];

export const DASHBOARD_STATS = {
  totalAgents: 247,
  actifs: 218,
  enConge: 14,
  enMission: 8,
  absencesNJ: 5,
  avancements: 12,
};

export const AGENTS_PAR_DIRECTION = [
  { direction: "DRHF", total: 58 },
  { direction: "DAF", total: 44 },
  { direction: "DSI", total: 37 },
  { direction: "DCM", total: 52 },
  { direction: "DPL", total: 29 },
  { direction: "DJF", total: 27 },
];

export const AGENTS_PAR_STATUT = [
  { statut: "ELD", total: 93 },
  { statut: "EFA", total: 87 },
  { statut: "EFD", total: 45 },
  { statut: "ELT", total: 22 },
];

export const ACTIVITES_RECENTES = [
  {
    id: 1,
    agent: "Rakoto Rabe Jean",
    action: "Avancement de grade",
    date: "2026-03-25",
    par: "DRH",
    statut: "valide",
  },
  {
    id: 2,
    agent: "Zafy Hery Michel",
    action: "Congé annuel",
    date: "2026-03-24",
    par: "Service RH",
    statut: "en_cours",
  },
  {
    id: 3,
    agent: "Miora Faniry",
    action: "Mission Tamatave",
    date: "2026-03-22",
    par: "DCM",
    statut: "mission",
  },
  {
    id: 4,
    agent: "Andriana Vola",
    action: "Absence non justifiée",
    date: "2026-03-20",
    par: "DRHF",
    statut: "absent",
  },
  {
    id: 5,
    agent: "Ny Narindra Harivola",
    action: "Changement de fonction",
    date: "2026-03-18",
    par: "DRH",
    statut: "valide",
  },
];
