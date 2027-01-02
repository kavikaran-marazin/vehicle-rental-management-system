import { useState } from "react";
import { apiRequest } from "../services/api";

export default function InspectionsPage({ token }) {
  const [bookingId, setBookingId] = useState("111111111111111111111111");
  const [inspections, setInspections] = useState([]);
  const [message, setMessage] = useState("");

  const send = (url, method = "GET", data) =>
    apiRequest(url, {
      method,
      headers: { Authorization: `Bearer ${token}` },
      body: data && JSON.stringify(data),
    });

  async function run(url, method, data) {
    try {
      setMessage("");
      if (url) await send(url, method, data);
      setInspections((await send(`/inspections/booking/${bookingId}`)).data);
    } catch (error) {
      setMessage(error.message);
    }
  }

  function create(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.target));
    run("/inspections", "POST", { ...data, bookingId });
  }

  return (
    <div>
      <h2>Vehicle inspections</h2>
      <input value={bookingId} onChange={(e) => setBookingId(e.target.value)} placeholder="Booking ID" />
      <button onClick={() => run()}>Show inspections</button>
      <form onSubmit={create}>
        <input name="vehicleId" defaultValue="222222222222222222222222" required />
        <input name="mileage" type="number" min="0" placeholder="Mileage" required />
        <input name="fuelLevel" type="number" min="0" max="100" placeholder="Fuel %" required />
        <input name="conditionNotes" placeholder="Condition notes" />
        <button>Save inspection</button>
      </form>
      <p>{message}</p>
      <ul>
        {inspections.map((item) => (
          <li key={item._id}>
            {item.mileage} km | fuel {item.fuelLevel}% | {item.conditionNotes || "no notes"}{" "}
            <button
              onClick={() => {
                const conditionNotes = window.prompt("New notes", item.conditionNotes);
                if (conditionNotes !== null) run(`/inspections/${item._id}`, "PUT", { conditionNotes });
              }}
            >
              Edit
            </button>
            <button onClick={() => run(`/inspections/${item._id}`, "DELETE")}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}