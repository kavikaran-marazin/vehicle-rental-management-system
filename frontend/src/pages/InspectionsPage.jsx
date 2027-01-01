import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";

const conditions = ["good", "minor_damage", "major_damage"];
const options = conditions.map((c) => <option key={c} value={c}>{c}</option>);

export default function InspectionsPage({ token }) {
  const [inspections, setInspections] = useState([]);
  const [message, setMessage] = useState("");

  const call = (url, method = "GET", data) =>
    apiRequest(url, {
      method,
      headers: { Authorization: `Bearer ${token}` },
      body: data && JSON.stringify(data),
    });

  useEffect(() => {
    apiRequest("/inspections", { headers: { Authorization: `Bearer ${token}` } })
      .then((result) => setInspections(result.data))
      .catch((error) => setMessage(error.message));
  }, [token]);

  async function run(url, method, data) {
    try {
      setMessage("");
      await call(url, method, data);
      setInspections((await call("/inspections")).data);
    } catch (error) {
      setMessage(error.message);
    }
  }

  function create(event) {
    event.preventDefault();
    run("/inspections", "POST", Object.fromEntries(new FormData(event.target)));
  }

  return (
    <div>
      <h2>Vehicle inspections</h2>
      <form onSubmit={create}>
        <input name="bookingId" defaultValue="111111111111111111111111" required />
        <input name="vehicleId" defaultValue="222222222222222222222222" required />
        <select name="condition">{options}</select>
        <input name="damageNotes" placeholder="Damage notes" />
        <button>Save inspection</button>
      </form>
      <p>{message}</p>
      <ul>
        {inspections.map((item) => (
          <li key={item._id}>
            Booking {item.bookingId} | {item.damageNotes || "no notes"}{" "}
            <select
              value={item.condition}
              onChange={(e) => run(`/inspections/${item._id}`, "PUT", { condition: e.target.value })}
            >
              {options}
            </select>
            <button onClick={() => run(`/inspections/${item._id}`, "DELETE")}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}