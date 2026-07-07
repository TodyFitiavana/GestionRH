const axios = require("axios");

const BASE_URL = "http://localhost:3000/api";

async function run() {
  console.log("🚀 Logging in...");
  const res = await axios.post(`${BASE_URL}/auth/login`, {
    email: "admin@ministere.mg",
    password: "password"
  });
  const token = res.data.token;
  console.log("✅ Token received.");

  const client = axios.create({
    baseURL: BASE_URL,
    headers: { Authorization: `Bearer ${token}` }
  });

  const agentId = "6a2a749a27a942031cd4f4bf";
  console.log(`🚀 Fetching agent ${agentId}...`);
  try {
    const agentRes = await client.get(`/agents/${agentId}`);
    const agent = agentRes.data.data;
    console.log("✅ Agent fetched:", JSON.stringify(agent, null, 2));

    // Construct update payload similar to FrontEnd GRH edit form:
    const payload = {
      matricule: agent.matricule || "",
      nom: agent.nom || "",
      prenoms: agent.prenoms || "",
      sexe: agent.sexe || "",
      date_naissance: agent.date_naissance ? agent.date_naissance.split("T")[0] : "",
      cin: agent.cin || "",
      adresse: agent.adresse || "",
      tel: agent.tel || "",
      date_recrutement: agent.date_recrutement ? agent.date_recrutement.split("T")[0] : "",
      date_nomination: agent.date_nomination ? agent.date_nomination.split("T")[0] : "",
      id_statut: agent.id_statut?._id || agent.id_statut || "",
      id_grade: agent.id_grade?._id || agent.id_grade || "",
      id_corps: agent.id_corps?._id || agent.id_corps || "",
      id_categorie: agent.id_categorie?._id || agent.id_categorie || "",
      id_fonction: agent.id_fonction?._id || agent.id_fonction || "",
      id_service: agent.id_service?._id || agent.id_service || "",
      id_direction: agent.id_direction?._id || agent.id_direction || "",
    };

    console.log("🚀 Attempting update with payload:", JSON.stringify(payload, null, 2));
    const updateRes = await client.put(`/agents/${agentId}`, payload);
    console.log("✅ Update Succeeded:", updateRes.data);
  } catch (err) {
    console.error("❌ Update Failed with Error:");
    if (err.response) {
      console.error("Status:", err.response.status);
      console.error("Data:", JSON.stringify(err.response.data, null, 2));
    } else {
      console.error(err.message);
    }
  }
}

run();
