import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // required so the Salesforce session cookie is sent/received
});

export const AUTH_LOGIN_URL = `${API_URL}/auth/login`;

export const getAuthStatus = () => api.get("/auth/status").then((r) => r.data);
export const logout = () => api.post("/auth/logout").then((r) => r.data);

export const getSupportedObjects = () => api.get("/api/objects").then((r) => r.data.objects);
export const getFields = (objectName) =>
  api.get(`/api/objects/${objectName}/fields`).then((r) => r.data.fields);

export const getRecords = (objectName, offset, limit = 20) =>
  api
    .get(`/api/objects/${objectName}/records`, { params: { offset, limit } })
    .then((r) => r.data);

export const createRecord = (objectName, payload) =>
  api.post(`/api/objects/${objectName}/records`, payload).then((r) => r.data);

export const updateRecord = (objectName, id, payload) =>
  api.patch(`/api/objects/${objectName}/records/${id}`, payload);

export const deleteRecord = (objectName, id) =>
  api.delete(`/api/objects/${objectName}/records/${id}`);
