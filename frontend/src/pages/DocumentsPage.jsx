import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { apiRequest } from "../services/api";
import InspectionsPage from "./InspectionsPage";

const path = "/verification-documents";
const socketUrl = import.meta.env.VITE_API_URL.replace(/\/api$/, "");
const toBody = (form) => JSON.stringify(Object.fromEntries(new FormData(form)));

export default function DocumentsPage() {
  const [session, setSession] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [message, setMessage] = useState("");

  // Live update: reload the list when the server says it changed
  useEffect(() => {
    if (!session) return;
    const socket = io(socketUrl, { auth: { token: session.token } });
    socket.on("documents:changed", () => {
      apiRequest(path, { headers: { Authorization: `Bearer ${session.token}` } })
        .then((result) => setDocuments(result.data))
        .catch((error) => setMessage(error.message));
    });
    return () => socket.disconnect();
  }, [session]);

  async function call(url, options = {}, token = session?.token) {
    return apiRequest(url, { ...options, headers: { Authorization: `Bearer ${token}` } });
  }

  async function load(token) {
    const result = await call(path, {}, token);
    setDocuments(result.data);
  }

  async function run(action) {
    try {
      setMessage("");
      await action();
    } catch (error) {
      setMessage(error.message);
    }
  }

  function login(event) {
    event.preventDefault();
    const body = toBody(event.target);
    run(async () => {
      const result = await apiRequest("/auth/login", { method: "POST", body });
      setSession({ token: result.data.token, role: result.data.user.role });
      await load(result.data.token);
    });
  }

  function upload(event) {
    event.preventDefault();
    const body = toBody(event.target);
    run(async () => {
      await call(path, { method: "POST", body });
      await load();
    });
  }

  function remove(id) {
    run(async () => {
      await call(`${path}/${id}`, { method: "DELETE" });
      await load();
    });
  }

  function review(id, verificationStatus) {
    run(async () => {
      const body = JSON.stringify({ verificationStatus });
      await call(`${path}/${id}/review`, { method: "PATCH", body });
      await load();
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
      <button onClick={() => { setSession(null); setDocuments([]); }}>Log out</button>

      {isCustomer && (
        <form onSubmit={upload}>
          <select name="documentType">
            <option value="nic">NIC</option>
            <option value="passport">Passport</option>
            <option value="driving_licence">Driving licence</option>
          </select>
          <input name="fileReference" placeholder="File name" required />
          <button>Submit</button>
        </form>
      )}

      <p>{message}</p>
      <ul>
        {documents.map((doc) => (
          <li key={doc._id}>
            {doc.documentType} | {doc.fileReference} | {doc.verificationStatus}{" "}
            {isCustomer ? (
              <button onClick={() => remove(doc._id)}>Delete</button>
            ) : (
              <>
                <button onClick={() => review(doc._id, "approved")}>Approve</button>
                <button onClick={() => review(doc._id, "rejected")}>Reject</button>
              </>
            )}
          </li>
        ))}
      </ul>
      {!isCustomer && <InspectionsPage token={session.token} />}
    </div>
  );
}