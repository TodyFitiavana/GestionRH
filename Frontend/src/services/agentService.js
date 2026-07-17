import api from "./api";

export const agentService = {
  // GET tous avec filtres et pagination
  getAll: (params = {}) => api.get("/agents", { params }),

  // GET un agent avec sa carrière complète
  getOne: (id) => api.get(`/agents/${id}`),

  // GET stats dashboard
  getStats: () => api.get("/agents/stats"),

  // GET planning retraite par année
  getRetirementPlanning: (year) =>
    api.get("/agents/retraite", { params: { year } }),

  // PUT confirmer la retraite d'un agent
  confirmRetirement: (id) => api.put(`/agents/${id}/retraite/confirm`),

  // CREATE
  create: (data) => api.post("/agents", data),

  // UPDATE
  update: (id, data) => api.put(`/agents/${id}`, data),

  // Historique de parcours
  removeHistoryEntry: (id, historyId) =>
    api.delete(`/agents/${id}/history/${historyId}`),

  // DELETE
  remove: (id) => api.delete(`/agents/${id}`),

  // Archives
  getArchived: (params = {}) =>
    api.get("/agents", { params: { ...params, archived: true } }),
  restore: (id) => api.put(`/agents/${id}/restore`),
  deletePermanent: (id) => api.delete(`/agents/${id}/permanent`),
};
