import express from "express";
import axios from "axios";
import crypto from "crypto";

const router = express.Router();

const {
  SF_CLIENT_ID,
  SF_CLIENT_SECRET,
  SF_REDIRECT_URI,
  SF_LOGIN_URL,
  CLIENT_URL,
} = process.env;

// STEP 1: Kick off the OAuth 2.0 Web Server Flow.
// The React app just does window.location.href = "/auth/login" (via the backend URL).
router.get("/login", (req, res) => {
  const state = crypto.randomBytes(16).toString("hex");
  req.session.oauthState = state;

  const authUrl = new URL(`${SF_LOGIN_URL}/services/oauth2/authorize`);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", SF_CLIENT_ID);
  authUrl.searchParams.set("redirect_uri", SF_REDIRECT_URI);
  authUrl.searchParams.set("scope", "api refresh_token offline_access");
  authUrl.searchParams.set("state", state);

  res.redirect(authUrl.toString());
});

// STEP 2: Salesforce redirects back here with ?code=...&state=...
// We exchange the authorization code for an access_token + refresh_token.
router.get("/callback", async (req, res) => {
  const { code, state, error, error_description } = req.query;

  if (error) {
    console.error("Salesforce OAuth error:", error, error_description);
    return res.redirect(`${CLIENT_URL}?auth_error=${encodeURIComponent(error_description || error)}`);
  }

  if (!code || state !== req.session.oauthState) {
    return res.redirect(`${CLIENT_URL}?auth_error=invalid_state`);
  }

  try {
    const tokenRes = await axios.post(
      `${SF_LOGIN_URL}/services/oauth2/token`,
      new URLSearchParams({
        grant_type: "authorization_code",
        code,
        client_id: SF_CLIENT_ID,
        client_secret: SF_CLIENT_SECRET,
        redirect_uri: SF_REDIRECT_URI,
      }),
      { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
    );

    const { access_token, refresh_token, instance_url, id } = tokenRes.data;

    req.session.sfAuth = { access_token, refresh_token, instance_url, id };
    req.session.oauthState = null;

    res.redirect(`${CLIENT_URL}?auth=success`);
  } catch (err) {
    console.error("Token exchange failed:", err.response?.data || err.message);
    res.redirect(`${CLIENT_URL}?auth_error=token_exchange_failed`);
  }
});

// Used by the React app on load to check if the user is already logged in.
router.get("/status", (req, res) => {
  const isAuthed = Boolean(req.session?.sfAuth?.access_token);
  res.json({
    authenticated: isAuthed,
    instanceUrl: isAuthed ? req.session.sfAuth.instance_url : null,
  });
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.json({ success: true });
  });
});

export default router;
