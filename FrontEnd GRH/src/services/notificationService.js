import api from "./api";

async function getAll() {
  try {
    const res = await api.get("/notifications");
    return (res.data && res.data.data) || [];
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("Erreur notifications:", err?.message || err);
    return [];
  }
}

async function remove(id) {
  try {
    await api.delete(`/notifications/${id}`);
    return true;
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("Erreur suppression notification:", err?.message || err);
    return false;
  }
}

async function clearAll() {
  try {
    await api.delete(`/notifications`);
    return true;
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("Erreur suppression notifications:", err?.message || err);
    return false;
  }
}

export default {
  getAll,
  remove,
  clearAll,
};
