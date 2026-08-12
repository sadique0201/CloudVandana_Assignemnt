import express from "express";
import axios from "axios";
import { requireAuth } from "../middleware/requireAuth.js";
import { getFieldsFor, SUPPORTED_OBJECTS } from "../config/objectFields.js";

const router = express.Router();
const API_VERSION = process.env.SF_API_VERSION || "v61.0";

// Builds an axios instance bound to the logged-in user's Salesforce instance + token,
// and refreshes the access token once (via refresh_token) if we get a 401.
async function sfRequest(req, config) {
  const auth = req.session.sfAuth;
  const client = axios.create({
    baseURL: `${auth.instance_url}/services/data/${API_VERSION}`,
    headers: { Authorization: `Bearer ${auth.access_token}` },
  });

  try {
    return await client.request(config);
  } catch (err) {
    if (err.response?.status === 401 && auth.refresh_token) {
      const refreshed = await axios.post(
        `${process.env.SF_LOGIN_URL}/services/oauth2/token`,
        new URLSearchParams({
          grant_type: "refresh_token",
          client_id: process.env.SF_CLIENT_ID,
          client_secret: process.env.SF_CLIENT_SECRET,
          refresh_token: auth.refresh_token,
        }),
        { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
      );
      req.session.sfAuth.access_token = refreshed.data.access_token;
      client.defaults.headers.Authorization = `Bearer ${refreshed.data.access_token}`;
      return await client.request(config);
    }
    throw err;
  }
}

function assertSupportedObject(objectName, res) {
  if (!SUPPORTED_OBJECTS.includes(objectName)) {
    res.status(400).json({ error: `Object '${objectName}' is not supported.` });
    return false;
  }
  return true;
}

// GET /api/objects -> list of supported objects (for the dropdown)
router.get("/", requireAuth, (req, res) => {
  res.json({ objects: SUPPORTED_OBJECTS });
});

// GET /api/objects/:objectName/fields -> field metadata for dynamic form/table rendering
router.get("/:objectName/fields", requireAuth, (req, res) => {
  const { objectName } = req.params;
  if (!assertSupportedObject(objectName, res)) return;
  res.json({ fields: getFieldsFor(objectName) });
});

// GET /api/objects/:objectName/records?offset=0&limit=20 -> paginated list (SOQL)
router.get("/:objectName/records", requireAuth, async (req, res) => {
  const { objectName } = req.params;
  if (!assertSupportedObject(objectName, res)) return;

  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
  const offset = parseInt(req.query.offset, 10) || 0;
  const fields = getFieldsFor(objectName).map((f) => f.name);

  const soql = `SELECT ${fields.join(", ")} FROM ${objectName} ORDER BY Id LIMIT ${limit} OFFSET ${offset}`;

  try {
    const { data } = await sfRequest(req, {
      method: "GET",
      url: `/query`,
      params: { q: soql },
    });
    res.json({
      records: data.records.map(({ attributes, ...rest }) => rest),
      totalSize: data.totalSize,
      hasMore: offset + limit < data.totalSize,
    });
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(err.response?.status || 500).json({ error: err.response?.data || err.message });
  }
});

// POST /api/objects/:objectName/records -> create
router.post("/:objectName/records", requireAuth, async (req, res) => {
  const { objectName } = req.params;
  if (!assertSupportedObject(objectName, res)) return;

  try {
    const { data } = await sfRequest(req, {
      method: "POST",
      url: `/sobjects/${objectName}`,
      data: req.body,
    });
    res.status(201).json(data);
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(err.response?.status || 500).json({ error: err.response?.data || err.message });
  }
});

// PATCH /api/objects/:objectName/records/:id -> update
router.patch("/:objectName/records/:id", requireAuth, async (req, res) => {
  const { objectName, id } = req.params;
  if (!assertSupportedObject(objectName, res)) return;

  try {
    await sfRequest(req, {
      method: "PATCH",
      url: `/sobjects/${objectName}/${id}`,
      data: req.body,
    });
    res.status(204).send();
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(err.response?.status || 500).json({ error: err.response?.data || err.message });
  }
});

// DELETE /api/objects/:objectName/records/:id -> delete
router.delete("/:objectName/records/:id", requireAuth, async (req, res) => {
  const { objectName, id } = req.params;
  if (!assertSupportedObject(objectName, res)) return;

  try {
    await sfRequest(req, {
      method: "DELETE",
      url: `/sobjects/${objectName}/${id}`,
    });
    res.status(204).send();
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(err.response?.status || 500).json({ error: err.response?.data || err.message });
  }
});

export default router;
