import api from "./api";

// Factory qui génère un service pour chaque endpoint
const createService = (endpoint) => ({
  getAll: (params = {}) => api.get(`/${endpoint}`, { params }),
  getOne: (id) => api.get(`/${endpoint}/${id}`),
  create: (data) => api.post(`/${endpoint}`, data),
  update: (id, data) => api.put(`/${endpoint}/${id}`, data),
  remove: (id) => api.delete(`/${endpoint}/${id}`),
});

export const statutService = createService("statuts");
export const gradeService = createService("grades");
export const echelonService = createService("echelons");
export const corpsService = createService("corps");
export const categorieService = createService("categories");
export const fonctionService = createService("fonctions");
export const directionService = createService("directions");
export const serviceService = createService("services");
export const avancementService = createService("avancements");
export const congeService = createService("conges");
export const absenceService = createService("absences");
export const missionService = createService("missions");
export const documentService = createService("documents");
