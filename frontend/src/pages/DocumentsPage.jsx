import { useState } from "react";
import { apiRequest } from "../services/api";

const path = "/verification-documents";

export default function DocumentsPage() {
  const [token, setToken] = useState("");
  const [documents, setDocuments] = useState([]);
  const [message, setMessage] = useState("");

  const auth = (t = token) => ({ Authorization: `Bearer ${t}` });

  async function loadDocuments(t) {
    const result = await apiRequest(path, { headers: auth(t) });
    setDocuments(result.data);
  }

  // Runs an action and shows the error if it fails
  async function run(action) {
    try {
      setMessage("");
      await action();
    } catch (error) {
      setMessage(error.message);
    }
  }

  // Temporary login, until the team's login page is ready
  function login(event) {
    event.preventDefault();
    const body = JSON.stringify(Object.fromEntries(new FormData(event.target)));
    run(async () => {
      const result = await apiRequest("/auth/login", { method: "POST", body });
      setToken(result.data.token);
      await loadDocuments(result.data.token);
    });
  }

  function upload(event) {
    event.preventDefault();
    const body = JSON.stringify(Object.fromEntries(new FormData(event.target)));
    run(async () => {
      await apiRequest(path, { method: "POST", headers: auth(), body });
      await loadDocuments();
      setMessage("Document submitted");
    });
  }

  function remove(id) {
    run(async () => {
      await apiRequest(`${path}/${id}`, { method: "DELETE", headers: auth() });
      await loadDocuments();
    });
  }

  if (!token) {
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

  return (
    <div>
      <h2>My documents</h2>
      <form onSubmit={upload}>
        <select name="documentType">
          <option value="nic">NIC</option>
          <option value="passport">Passport</option>
          <option value="driving_licence">Driving licence</option>
        </select>
        <input name="fileReference" placeholder="File name" required />
        <button>Submit</button>
      </form>
      <p>{message}</p>
      <ul>
        {documents.map((doc) => (
          <li key={doc._id}>
            {doc.documentType} | {doc.fileReference} | {doc.verificationStatus}{" "}
            <button onClick={() => remove(doc._id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}