export function requireAuth(req, res, next) {
  if (!req.session || !req.session.sfAuth || !req.session.sfAuth.access_token) {
    return res.status(401).json({ error: "Not authenticated. Please log in with Salesforce first." });
  }
  next();
}
