# CloudVandana — Assignment #1: Salesforce CRUD Web App

A full-stack app that lets you log in with Salesforce (OAuth 2.0) and perform
Create / Read / Update / Delete operations on **Account, Opportunity, Lead,
Contact, and Case** — without touching the native Salesforce UI.

- **Frontend:** React (Vite)
- **Backend:** Node.js + Express
- **Auth:** Salesforce OAuth 2.0 Web Server Flow, via an External Client App
- **Data access:** Salesforce REST API (`sobjects` + SOQL `query`)

---

## 1. Project structure

```
cloudvandana-assignment/
├── server/                        # Node.js/Express backend
│   ├── src/
│   │   ├── index.js                # App entry point, session + CORS setup
│   │   ├── routes/
│   │   │   ├── auth.js             # OAuth2 login/callback/status/logout
│   │   │   └── objects.js          # Describe/list/create/update/delete records
│   │   ├── config/
│   │   │   └── objectFields.js     # Which 5-10 fields to show per object
│   │   └── middleware/
│   │       └── requireAuth.js      # Blocks API calls if not logged in
│   ├── package.json
│   └── .env.example                # Copy to .env and fill in
│
├── client/                        # React (Vite) frontend
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx                 # Top-level auth check + layout
│   │   ├── api.js                  # All calls to the backend
│   │   └── components/
│   │       ├── Login.jsx
│   │       ├── ObjectSelector.jsx  # The object dropdown
│   │       ├── RecordTable.jsx     # Table + infinite-scroll pagination
│   │       └── RecordFormModal.jsx # Create/Edit form modal
│   ├── package.json
│   └── .env.example
│
└── README.md
```

**How it works, end to end:**

1. React shows a "Log in to Salesforce" button → redirects the browser to
   the backend's `/auth/login`.
2. The backend redirects to Salesforce's OAuth `authorize` endpoint.
3. You log in on Salesforce's own login page and approve access.
4. Salesforce redirects back to the backend's `/auth/callback` with an
   authorization `code`.
5. The backend exchanges that code for an `access_token` + `refresh_token`
   + `instance_url`, and stores them in a server-side session (cookie).
6. React calls the backend (`/api/objects/...`), the backend calls the real
   Salesforce REST API using the stored token, and returns JSON to React.
7. If the access token expires, the backend automatically uses the
   `refresh_token` to get a new one — you don't need to log in again.

---

## 2. Set up your Salesforce Developer Org

1. Go to **https://developer.salesforce.com/signup** and create a free
   Developer Edition org (use a personal email; you'll get a verification
   link). Note the **username** and set a password — you'll log in with
   these in step 4 below.
2. Log in to your org, click the **gear icon → Setup**.

### 2a. Create the External Client App

This is the "bridge" the assignment mentions — it's Salesforce's newer name
for what used to be called a Connected App.

1. In Setup, use the Quick Find box and search for **External Client App
   Manager**.
2. Click **New External Client App**.
3. Fill in:
   - **External Client App Name:** `CloudVandana CRUD App` (anything works)
   - **API Name:** auto-fills
   - **Contact Email:** your email
4. Under **API (Enable OAuth Settings)**, check **Enable OAuth**.
5. Set **Callback URL** to exactly:
   ```
   http://localhost:5000/auth/callback
   ```
   (This must match `SF_REDIRECT_URI` in the backend `.env` exactly,
   including `http` vs `https` and the trailing path.)
6. Under **OAuth Scopes**, add:
   - `Manage user data via APIs (api)`
   - `Perform requests at any time (refresh_token, offline_access)`
7. Save.
8. It can take 2-10 minutes for the app to become active. Once ready, open
   it again and go to **Settings → OAuth Settings** (or **Manage Consumer
   Details**, which may require verifying your identity via email/SMS) to
   reveal the **Consumer Key** and **Consumer Secret**. Copy both — you'll
   need them next.

### 2b. (Optional but recommended) Relax IP restrictions for local dev

In the External Client App's OAuth policies, set **IP Relaxation** to
"Relax IP restrictions" so logging in from your local machine doesn't get
blocked. (Setup → your app → OAuth Policies.)

---

## 3. Backend setup (Node.js/Express)

```bash
cd server
npm install
cp .env.example .env
```

Open `server/.env` and fill in:

```
SF_CLIENT_ID=<Consumer Key from step 2a>
SF_CLIENT_SECRET=<Consumer Secret from step 2a>
SF_REDIRECT_URI=http://localhost:5000/auth/callback
SF_LOGIN_URL=https://login.salesforce.com
SF_API_VERSION=v61.0
CLIENT_URL=http://localhost:5173
PORT=5000
SESSION_SECRET=<any long random string>
```

Run the backend:

```bash
npm run dev
```

You should see `Backend listening on http://localhost:5000`. Visit
`http://localhost:5000` in a browser — you should get a small JSON status
message confirming it's running.

---

## 4. Frontend setup (React)

Open a **new terminal tab** (keep the backend running):

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Vite will print a local URL, normally `http://localhost:5173`. Open it.

---

## 5. Try it out

1. Click **Log in to Salesforce** → you're sent to Salesforce's real login
   page → log in with the Developer Org credentials from step 2 → approve
   access → you're redirected back into the app, now logged in.
2. Pick an object from the dropdown (e.g. **Account**).
3. The table loads the first 20 records. Scroll down inside the table —
   the next 20 load automatically when you near the bottom.
4. Use **+ New Account** to create a record, **Edit** to update one,
   **View** to see all fields, and **Delete** to remove one. Every action
   goes straight to your real Salesforce org via the REST API — you can
   verify it by checking the object's list view inside Salesforce itself.

If you have an empty org, create a couple of test Accounts/Contacts/etc.
directly in Salesforce first so you have something to see and edit.

---

## 6. Notes on field selection

The assignment asks for 5–10 fields per object, dynamically shown once an
object is picked. Rather than dumping Salesforce's full 40+ field describe()
result (mostly system/audit fields you'd never want to CRUD from a custom
UI), `server/src/config/objectFields.js` curates a sensible 6–8 field subset
per object (e.g. Account → Name, Industry, Phone, Website, Billing City,
Annual Revenue, Type). Both the table columns and the create/edit form are
generated dynamically from this same config — add or remove entries there
and the whole UI adapts automatically. This is easy to point at the
Salesforce **describe** API instead if you want fully dynamic field
discovery (the field labels/types Salesforce returns can replace the
hardcoded ones).

---

## 7. Deploying (per the assignment's "deploy on any free server" line)

A simple free option:

- **Backend:** [Render](https://render.com) (free Web Service) or
  [Railway](https://railway.app). Set the same environment variables as
  your `.env`, but update `SF_REDIRECT_URI` to your deployed backend URL
  (e.g. `https://your-app.onrender.com/auth/callback`) and `CLIENT_URL` to
  your deployed frontend URL. Remember to also add this new Callback URL
  to the External Client App in Salesforce (you can list multiple).
- **Frontend:** [Vercel](https://vercel.com) or
  [Netlify](https://netlify.com). Set `VITE_API_URL` to your deployed
  backend URL.
- Also set `cookie.secure = true` in `server/src/index.js` once you're on
  HTTPS in production, and set `sameSite: "none"` if frontend and backend
  end up on different domains.

> Note: the PDF's submission guidelines say deployment must be on a *local*
> server and that anything other than a working deployed link + Git repo
> won't be reviewed — so make sure to actually run this on a real host (not
> just localhost) before submitting, and double-check CloudVandana's exact
> current instructions in case they've since changed.

---

## 8. Common issues

- **"redirect_uri_mismatch" during login:** The Callback URL in the
  External Client App must match `SF_REDIRECT_URI` in `.env` **exactly**.
- **Blank page after login / CORS errors:** Make sure `CLIENT_URL` (backend
  .env) and `VITE_API_URL` (frontend .env) point at each other correctly,
  and that both dev servers are running.
- **"INVALID_SESSION_ID" errors on API calls:** Your access token expired
  and there's no refresh token — log out and log back in. Make sure
  `refresh_token offline_access` scope was added to the External Client App.
- **App not showing up as active right after creation:** Salesforce can
  take several minutes to propagate a new External Client App. Wait, then
  retry.
