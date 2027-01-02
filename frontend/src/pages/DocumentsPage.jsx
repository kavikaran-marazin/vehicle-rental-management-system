import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { apiRequest } from "../services/api";
import InspectionsPage from "./InspectionsPage";

const socketUrl = import.meta.env.VITE_API_URL.replace(/\/api$/, "");
const formData = (form) => Object.fromEntries(new FormData(form));

async function fetchDocuments({ token, role }) {
  const url = role === "customer" ? "/verification/status" : "/verification/documents";
  const result = await apiRequest(url, { headers: { Authorization: `Bearer ${token}` } });
  return role === "customer" ? result.data.documents : result.data;
}

export default function DocumentsPage() {
  const [session, setSession] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!session) return;
    const reload = () =>
      fetchDocuments(session).then(setDocuments).catch((error) => setMessage(error.message));
    reload();
    const socket = io(socketUrl, { auth: { token: session.token } });
    socket.on("verification:statusUpdated", reload);
    socket.on("notification:new", reload);
    return () => socket.disconnect();
  }, [session]);

  const send = (url, method, data) =>
    apiRequest(url, {
      method,
      headers: { Authorization: `Bearer ${session.token}` },
      body: data && JSON.stringify(data),
    });

  async function run(action) {
    try {
      setMessage("");
      await action();
      setDocuments(await fetchDocuments(session));
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function login(event) {
    event.preventDefault();
    try {
      setMessage("");
      const body = JSON.stringify(formData(event.target));
      const { data } = await apiRequest("/auth/login", { method: "POST", body });
      setSession({ token: data.token, role: data.user.role });
    } catch (error) {
      setMessage(error.message);
    }
  }

  function save(event) {
    event.preventDefault();
    const form = event.target;
    run(async () => {
      const url = editing ? `/verification/documents/${editing._id}` : "/verification/documents";
      await send(url, editing ? "PUT" : "POST", formData(form));
      setEditing(null);
      form.reset();
    });
  }

  if (!session) {
    return (
      <form onSubmit={login}>
        <h2>Test login</h2>
        <input name="email" type="email" placeholder="Email" required />
        <input name="password" type="password" placeholder="Password" required />
        <button>Log in</button>
        <p>{message}</p>
      </form>
    );
  }

  const isCustomer = session.role === "customer";

  return (
    <div>
      <h2>{isCustomer ? "My documents" : "Review documents"}</h2>
      <button onClick={() => { setSession(null); setDocuments([]); setEditing(null); }}>Log out</button>

      {isCustomer && (
        <form key={editing?._id ?? "new"} onSubmit={save}>
          <select name="documentType" defaultValue={editing?.documentType ?? "national_id"}>
            <option value="national_id">National ID</option>
            <option value="passport">Passport</option>
            <option value="driving_license">Driving license</option>
          </select>
          <input name="documentNumber" placeholder="Document number" defaultValue={editing?.documentNumber} required />
          <input name="documentUrl" type="url" placeholder="https://..." defaultValue={editing?.documentUrl} required />
          <button>{editing ? "Save changes" : "Submit"}</button>
          {editing && <button type="button" onClick={() => setEditing(null)}>Cancel</button>}
        </form>
      )}

      <p>{message}</p>
      <ul>
        {documents.map((doc) => (
          <li key={doc._id}>
            {doc.documentType} | {doc.documentNumber} | {doc.status}{" "}
            {isCustomer ? (
              <>
                {doc.status !== "approved" && <button onClick={() => setEditing(doc)}>Edit</button>}
                <button onClick={() => run(() => send(`/verification/documents/${doc._id}`, "DELETE"))}>Delete</button>
              </>
            ) : (
              ["approved", "rejected"].map((status) => (
                <button key={status} onClick={() => run(() => send(`/verification/${doc._id}/review`, "PATCH", { status }))}>
                  {status === "approved" ? "Approve" : "Reject"}
                </button>
              ))
            )}
          </li>
        ))}
      </ul>
      {!isCustomer && <InspectionsPage token={session.token} />}
    </div>
  );
}