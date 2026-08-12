import { useEffect, useState } from "react";
import { getAuthStatus, getSupportedObjects, logout } from "./api";
import Login from "./components/Login";
import ObjectSelector from "./components/ObjectSelector";
import RecordTable from "./components/RecordTable";

export default function App() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [objects, setObjects] = useState([]);
  const [selectedObject, setSelectedObject] = useState("");
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("auth_error")) {
      setAuthError(params.get("auth_error"));
    }
    // Clean the URL of query params after reading them
    window.history.replaceState({}, "", window.location.pathname);

    getAuthStatus()
      .then((status) => {
        setAuthenticated(status.authenticated);
        if (status.authenticated) {
          return getSupportedObjects().then(setObjects);
        }
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  const handleLogout = async () => {
    await logout();
    setAuthenticated(false);
    setSelectedObject("");
    setObjects([]);
  };

  if (checkingAuth) return <p className="center-msg">Checking session...</p>;

  if (!authenticated) {
    return (
      <div>
        {authError && <div className="form-error center-msg">Login failed: {authError}</div>}
        <Login />
      </div>
    );
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>CloudVandana Salesforce CRUD App</h1>
        <button className="btn" onClick={handleLogout}>
          Log out
        </button>
      </header>

      <ObjectSelector objects={objects} selected={selectedObject} onChange={setSelectedObject} />

      {selectedObject ? (
        <RecordTable key={selectedObject} objectName={selectedObject} />
      ) : (
        <p className="center-msg">Select an object above to view its records.</p>
      )}
    </div>
  );
}
