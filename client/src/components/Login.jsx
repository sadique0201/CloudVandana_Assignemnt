import { AUTH_LOGIN_URL } from "../api";

export default function Login() {
  return (
    <div className="login-screen">
      <h1>CloudVandana Salesforce CRUD App</h1>
      <p>Log in with your Salesforce Developer Org to manage records.</p>
      <button className="btn btn-primary" onClick={() => (window.location.href = AUTH_LOGIN_URL)}>
        Log in to Salesforce
      </button>
    </div>
  );
}
