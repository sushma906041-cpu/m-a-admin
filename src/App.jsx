import { useState } from "react";
import { ShieldCheck, Users, ClipboardCheck, FileCheck, History, LogOut, Leaf, LockKeyhole, RefreshCw, Eye, UserPlus } from "lucide-react";
import { adminLogin, adminRegisterPlatformAdmin, adminRegisterStaff, adminCategoryApi, adminOpportunityApi } from "./api.js";

const pretty = value => JSON.stringify(value, null, 2);
const listFrom = value => Array.isArray(value) ? value : Array.isArray(value?.content) ? value.content : null;

export default function App() {
  const [queue, setQueue] = useState("categories");
  const [records, setRecords] = useState([]);
  const [raw, setRaw] = useState(null);
  const [queueError, setQueueError] = useState("");
  const [queueBusy, setQueueBusy] = useState(false);
  const [form, setForm] = useState({ email: "", password: "" });
  const [token, setToken] = useState(sessionStorage.getItem("jwt_pcrr_admin_token"));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [section, setSection] = useState("review");
  const [reason, setReason] = useState("");
  const [selected, setSelected] = useState(null);
  const [registrationType, setRegistrationType] = useState("staff");
  const [registrationForm, setRegistrationForm] = useState({ email: "", password: "" });
  const [registrationMessage, setRegistrationMessage] = useState("");
  const [entryScreen, setEntryScreen] = useState("home");

  async function login(e) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const data = await adminLogin(form);
      if (!data?.accessToken) throw new Error("Login response did not contain accessToken. Check the actual AuthResponse field names.");
      sessionStorage.setItem("jwt_pcrr_admin_token", data.accessToken); setToken(data.accessToken);
      setSection(entryScreen === "register" ? "access" : "review");
    } catch (err) { setError(err.message || "Admin sign-in failed."); }
    finally { setBusy(false); }
  }

  async function loadQueue() {
    setQueueBusy(true); setQueueError(""); setRaw(null); setSelected(null);
    try {
      const data = queue === "categories" ? await adminCategoryApi.pending() : await adminOpportunityApi.pending();
      const rows = listFrom(data);
      if (rows) setRecords(rows); else { setRecords([]); setRaw(data); }
    } catch (e) { setQueueError(e.message); }
    finally { setQueueBusy(false); }
  }

  async function inspect(id) {
    setQueueBusy(true); setQueueError("");
    try { setSelected(queue === "categories" ? await adminCategoryApi.details(id) : await adminOpportunityApi.details(id)); }
    catch (e) { setQueueError(e.message); }
    finally { setQueueBusy(false); }
  }

  async function action(name, id) {
    setQueueBusy(true); setQueueError("");
    try {
      const api = queue === "categories" ? adminCategoryApi : adminOpportunityApi;
      if (name === "reject" && !reason.trim()) throw new Error("Enter a rejection reason first.");
      if (name === "suspend" && !reason.trim()) throw new Error("Enter a suspension reason first.");
      if (name === "reject") await api.reject(id, { rejectionReason: reason.trim() });
      else if (name === "suspend") await api.suspend(id, { suspensionReason: reason.trim() });
      else await api[name](id);
      setReason(""); setQueueError(""); await loadQueue();
    } catch (e) { setQueueError(e.message); }
    finally { setQueueBusy(false); }
  }

  async function register(e) {
    e.preventDefault(); setBusy(true); setRegistrationMessage(""); setError("");
    try {
      const payload = { email: registrationForm.email.trim(), password: registrationForm.password };
      const data = registrationType === "platform" ? await adminRegisterPlatformAdmin(payload) : await adminRegisterStaff(payload);
      setRegistrationMessage(pretty(data));
    } catch (e) { setError(e.message || "Registration failed."); }
    finally { setBusy(false); }
  }

  function logout() { sessionStorage.removeItem("jwt_pcrr_admin_token"); setToken(null); setSelected(null); }

  if (!token && entryScreen === "home") return <div className="admin-home-shell">
    <nav className="admin-home-nav"><div className="logo"><Leaf /> JWT / PCRR</div><span><LockKeyhole size={14}/> Secure administration portal</span></nav>
    <section className="admin-home-hero">
      <div className="admin-home-copy"><div className="eyebrow">PLATFORM CONTROL CENTRE</div>
        <h1>Welcome to the<br/><span>JWT / PCRR Admin Portal</span></h1>
        <p>Manage marketplace categories, opportunities, staff access and platform operations from one secure administration workspace.</p>
        <div className="admin-home-actions"><button onClick={() => { setEntryScreen("login"); setError(""); }}>Admin Login <LockKeyhole size={16}/></button><button className="secondary" onClick={() => { setEntryScreen("register"); setError(""); }}>Register <UserPlus size={16}/></button></div>
        <small>Demo mode: registration is open. Choose Platform Admin or Staff to create a demo account.</small>
      </div>
      <div className="admin-home-cards"><article><ShieldCheck/><b>Secure access</b><span>Role-protected administrator accounts</span></article><article><ClipboardCheck/><b>Marketplace review</b><span>Category and opportunity approvals</span></article><article><Users/><b>Team management</b><span>Platform admin and staff registration</span></article><article><History/><b>Platform oversight</b><span>Operational controls and activity tracking</span></article></div>
    </section>
    <footer>JWT / PCRR · Administration portal</footer>
  </div>;

  if (!token && entryScreen === "register") return <div className="login-shell"><section className="login-card">
    <div className="logo"><Leaf/> JWT / PCRR</div><UserPlus size={32}/><h1>Register for Admin Portal</h1>
    <div className="notice"><b>DEMO MODE — PUBLIC REGISTRATION</b><br/>Anyone can create a demo Platform Admin or Staff account here. This is for testing only and must be restricted before production.</div>
    <form onSubmit={register} className="registration-form">
      <label>Account type<select value={registrationType} onChange={e => { setRegistrationType(e.target.value); setRegistrationMessage(""); setError(""); }}><option value="platform">Platform Admin</option><option value="staff">Admin Staff</option></select></label>
      <label>Email address<input type="email" required autoComplete="email" placeholder="Enter email address" value={registrationForm.email} onChange={e => setRegistrationForm({ ...registrationForm, email: e.target.value })} /></label>
      <label>Password<input type="password" required autoComplete="new-password" placeholder="Create a password" value={registrationForm.password} onChange={e => setRegistrationForm({ ...registrationForm, password: e.target.value })} /></label>
      <small>Choose the account type above. The selected registration endpoint determines the account authority.</small>
      {error && <div className="error" role="alert">{error}</div>}
      {registrationMessage && <pre className="json-view">{registrationMessage}</pre>}
      <button disabled={busy}>{busy ? "Registering…" : registrationType === "platform" ? "Register Platform Admin" : "Register Staff"}</button>
    </form>
    <button className="plain-button" onClick={() => { setEntryScreen("login"); setRegistrationMessage(""); setError(""); }}>Go to Admin Login</button>
    <button className="plain-button" onClick={() => { setEntryScreen("home"); setRegistrationMessage(""); setError(""); }}>Back to admin home</button>
  </section></div>;

  if (!token) return <div className="login-shell"><form className="login-card" onSubmit={login}>
    <div className="logo"><Leaf /> JWT / PCRR</div><ShieldCheck size={32} /><h1>Administration portal</h1><p>Authorised JWT / PCRR personnel only.</p>
    {error && <div className="error" role="alert">{error}</div>}
    <label>Email address<input type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
    <label>Password<input type="password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></label>
    <button disabled={busy}>{busy ? "Signing in…" : "Secure sign in"}</button>
    <small>Admin and staff creation are available only after authenticated access and remain protected by backend authorities.</small>
    <button type="button" className="plain-button" onClick={() => setEntryScreen("home")}>Back to admin home</button>
  </form></div>;

  return <div className="admin-shell"><aside>
    <div className="logo"><Leaf /> JWT / PCRR</div><p>ADMINISTRATION</p>
    <button className={section === "review" ? "selected" : ""} onClick={() => setSection("review")}><ClipboardCheck /> Category & opportunity review</button>
    <button className={section === "access" ? "selected" : ""} onClick={() => setSection("access")}><UserPlus /> Admin / staff access</button>
    <a><Users /> Brokers & investors</a><a><ClipboardCheck /> KYC reviews</a><a><FileCheck /> Proposal verification</a><a><History /> Audit history</a>
    <button onClick={logout}><LogOut /> Sign out</button>
  </aside><main>
    <header><span>JWT / PCRR administration</span><span className="secure"><LockKeyhole size={14} /> Secure area</span></header>
    {section === "review" ? <>
      <div className="eyebrow">CONTROL CENTRE</div><h1>Category & opportunity review</h1>
      <p>Review pending marketplace records and apply the supplied backend status transitions.</p>
      <div className="notice">Category statuses: PENDING, APPROVED, REJECTED, INACTIVE. Opportunity statuses: DRAFT, PENDING_APPROVAL, PUBLISHED, REJECTED, SUSPENDED, CLOSED. The backend remains authoritative for every transition.</div>
      <section className="admin-panel"><h2>Review queues</h2><div className="toolbar">
        <button className={queue === "categories" ? "active" : ""} onClick={() => { setQueue("categories"); setRecords([]); setRaw(null); setSelected(null); }}>Pending categories</button>
        <button className={queue === "opportunities" ? "active" : ""} onClick={() => { setQueue("opportunities"); setRecords([]); setRaw(null); setSelected(null); }}>Pending opportunities</button>
        <button onClick={loadQueue} disabled={queueBusy}><RefreshCw size={15} /> Load / refresh</button>
      </div>
      {queueError && <p className="error" role="alert">{queueError}</p>}{queueBusy && <p>Working…</p>}
      {raw !== null && <pre className="json-view">{pretty(raw)}</pre>}
      {records.map((item, i) => <article className="review-record" key={item.id ?? i}>
        <div><b>{item.title ?? item.name ?? `Record ${item.id ?? i + 1}`}</b><p>Status: <strong>{item.status ?? "Not returned"}</strong></p>{item.rejectionReason && <small>Rejection reason: {item.rejectionReason}</small>}</div>
        <div className="record-actions"><button onClick={() => inspect(item.id)} disabled={queueBusy}><Eye size={14} /> Details</button>
          {item.id != null && (queue === "categories" ? <><button onClick={() => action("approve", item.id)} disabled={queueBusy}>Approve</button><button onClick={() => action("reject", item.id)} disabled={queueBusy}>Reject</button><button onClick={() => action("deactivate", item.id)} disabled={queueBusy}>Deactivate</button></> : <><button onClick={() => action("approve", item.id)} disabled={queueBusy}>Approve</button><button onClick={() => action("reject", item.id)} disabled={queueBusy}>Reject</button><button onClick={() => action("suspend", item.id)} disabled={queueBusy}>Suspend</button><button onClick={() => action("restore", item.id)} disabled={queueBusy}>Restore</button></>)}</div>
      </article>)}
      {records.length === 0 && raw === null && !queueBusy && <p>Choose a queue and load records from the backend.</p>}
      {records.length > 0 && <div className="reason-box"><label>{queue === "categories" ? "Rejection reason (required for Reject)" : "Rejection / suspension reason"}<textarea rows="3" value={reason} onChange={e => setReason(e.target.value)} placeholder="Enter the reason required by the backend DTO" /></label><small>Category rejection sends rejectionReason. Opportunity rejection sends rejectionReason; suspension sends suspensionReason.</small></div>}
      {selected && <div className="details-box"><h3>Record details</h3><pre className="json-view">{pretty(selected)}</pre></div>}
      </section>
    </> : <>
      <div className="eyebrow">ACCESS MANAGEMENT</div><h1>Register admin or staff</h1>
      <p>These controls call your protected admin-auth endpoints. The backend must authorise the logged-in account.</p>
      <div className="notice">Platform admin registration: POST /api/admin/auth/register (ROLE_PLATFORM_ADMIN). Staff registration: POST /api/admin/auth/register/staff (ROLE_ADMIN). Enter the account details in the standard form. The selected endpoint determines the account authority.</div>
      <section className="admin-panel"><form onSubmit={register} className="registration-form">
        <label>Registration endpoint<select value={registrationType} onChange={e => setRegistrationType(e.target.value)}><option value="staff">Register staff — ROLE_ADMIN</option><option value="platform">Register platform admin — ROLE_PLATFORM_ADMIN</option></select></label>
          <label>Email address<input type="email" required autoComplete="email" placeholder="Enter email address" value={registrationForm.email} onChange={e => setRegistrationForm({ ...registrationForm, email: e.target.value })} /></label>
        <label>Password<input type="password" required autoComplete="new-password" placeholder="Create a password" value={registrationForm.password} onChange={e => setRegistrationForm({ ...registrationForm, password: e.target.value })} /></label>
        <button disabled={busy}>{busy ? "Submitting…" : "Submit protected registration"}</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}{registrationMessage && <pre className="json-view">{registrationMessage}</pre>}
      </section>
    </>}
  </main></div>;
}
