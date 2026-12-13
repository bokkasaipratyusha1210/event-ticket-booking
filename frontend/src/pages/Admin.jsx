import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Ticket } from "lucide-react";
import Navbar from "../components/Navbar";
import { api } from "../api";

const emptyForm = {
    event_code: "",
    name: "",
    venue: "",
    category: "",
    date_time: "",
    ticket_price: "",
    seats_available: ""
};

export default function Admin() {
    const [events, setEvents] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    async function loadEvents() {
        try {
            const data = await api("/events");
            setEvents(data);
        } catch (err) {
            setError(err.message);
        }
    }

    useEffect(() => {
        loadEvents();
    }, []);

    function handleChange(e) {
        setForm(prev => ({
            ...prev,
            [e.target.name]: e.target.value
        }));
    }

    function resetForm() {
        setForm(emptyForm);
        setEditingId(null);
    }

    async function handleSubmit(e) {
        e.preventDefault();

        setError("");
        setSuccess("");
        setLoading(true);

        try {
            const payload = {
                ...form,
                ticket_price: Number(form.ticket_price),
                date_time: new Date(form.date_time).toISOString()
            };

            if (editingId !== null) {
                delete payload.seats_available;

                await api(`/events/${editingId}`, "PUT", payload);

                setSuccess("Event updated successfully!");
            } else {
                payload.seats_available = Number(form.seats_available);

                await api("/events", "POST", payload);

                setSuccess("Event created successfully!");
            }

            resetForm();
            await loadEvents();

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    function editEvent(event) {
        const date = new Date(event.date_time);

        const localDate = new Date(
            date.getTime() - date.getTimezoneOffset() * 60000
        ).toISOString().slice(0, 16);

        setEditingId(event.id);

        setForm({
            event_code: event.event_code,
            name: event.name,
            venue: event.venue,
            category: event.category,
            date_time: localDate,
            ticket_price: event.ticket_price,
            seats_available: event.seats_available
        });

        setError("");
        setSuccess("");

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    async function deleteEvent(id) {
        if (!window.confirm("Are you sure you want to delete this event?")) {
            return;
        }

        setError("");
        setSuccess("");

        try {
            await api(`/events/${id}`, "DELETE");

            setSuccess("Event deleted successfully!");

            if (editingId === id) {
                resetForm();
            }

            await loadEvents();

        } catch (err) {
            setError(err.message);
        }
    }

    async function addSeats(id) {
        const input = window.prompt("Enter the number of seats to add:");

        if (input === null) return;

        setError("");
        setSuccess("");

        const seats = Number(input);

        if (!Number.isSafeInteger(seats) || seats < 1) {
            setError("Please enter a positive whole number.");
            return;
        }

        try {
            await api(`/events/${id}/add-seats`, "POST", {
                seats
            });

            setSuccess("Seats added successfully!");
            await loadEvents();

        } catch (err) {
            setError(err.message);
        }
    }

    const inputClass =
        "w-full border border-gray-300 rounded-lg p-3 mt-2";

    return (
        <div className="min-h-screen bg-slate-50">

            <Navbar />

            <main className="max-w-7xl mx-auto p-6">

                <h1 className="text-3xl font-bold text-gray-800">
                    Admin Dashboard
                </h1>

                <p className="text-gray-500 mt-2 mb-8">
                    Create and manage events, pricing and seat availability.
                </p>

                {error && (
                    <div className="bg-red-100 text-red-700 p-4 rounded-lg mb-5">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="bg-green-100 text-green-700 p-4 rounded-lg mb-5">
                        {success}
                    </div>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm mb-8"
                >

                    <h2 className="text-xl font-bold mb-5">
                        {editingId !== null ? "Edit Event" : "Create New Event"}
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">

                        <div>
                            <label>Event Code</label>
                            <input
                                name="event_code"
                                value={form.event_code}
                                onChange={handleChange}
                                placeholder="EVT102"
                                required
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label>Event Name</label>
                            <input
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                required
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label>Venue</label>
                            <input
                                name="venue"
                                value={form.venue}
                                onChange={handleChange}
                                required
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label>Category</label>
                            <input
                                name="category"
                                value={form.category}
                                onChange={handleChange}
                                required
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label>Date and Time</label>
                            <input
                                type="datetime-local"
                                name="date_time"
                                value={form.date_time}
                                onChange={handleChange}
                                required
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label>Ticket Price (₹)</label>
                            <input
                                type="number"
                                name="ticket_price"
                                min="0"
                                step="0.01"
                                value={form.ticket_price}
                                onChange={handleChange}
                                required
                                className={inputClass}
                            />
                        </div>

                        {editingId === null && (
                            <div>
                                <label>Available Seats</label>
                                <input
                                    type="number"
                                    name="seats_available"
                                    min="0"
                                    step="1"
                                    value={form.seats_available}
                                    onChange={handleChange}
                                    required
                                    className={inputClass}
                                />
                            </div>
                        )}

                    </div>

                    <div className="flex gap-3 mt-6">

                        <button
                            disabled={loading}
                            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-lg disabled:opacity-50"
                        >
                            {editingId !== null
                                ? <Pencil size={18} />
                                : <Plus size={18} />}

                            {loading
                                ? "Saving..."
                                : editingId !== null
                                ? "Update Event"
                                : "Create Event"}
                        </button>

                        {editingId !== null && (
                            <button
                                type="button"
                                onClick={resetForm}
                                className="border border-gray-300 px-5 py-3 rounded-lg"
                            >
                                Cancel Edit
                            </button>
                        )}

                    </div>

                </form>

                <h2 className="text-2xl font-bold mb-5">
                    Manage Events ({events.length})
                </h2>

                <div className="bg-white border border-gray-200 rounded-2xl overflow-x-auto">

                    <table className="w-full text-left">

                        <thead className="bg-gray-100 text-gray-600">
                            <tr>
                                <th className="p-4">Code</th>
                                <th className="p-4">Event</th>
                                <th className="p-4">Venue</th>
                                <th className="p-4">Category</th>
                                <th className="p-4">Date</th>
                                <th className="p-4">Price</th>
                                <th className="p-4">Seats</th>
                                <th className="p-4">Actions</th>
                            </tr>
                        </thead>

                        <tbody>

                            {events.map(event => (
                                <tr
                                    key={event.id}
                                    className="border-t border-gray-200 hover:bg-gray-50"
                                >
                                    <td className="p-4">{event.event_code}</td>
                                    <td className="p-4 font-semibold">{event.name}</td>
                                    <td className="p-4">{event.venue}</td>
                                    <td className="p-4">{event.category}</td>

                                    <td className="p-4">
                                        {new Date(event.date_time).toLocaleString()}
                                    </td>

                                    <td className="p-4">
                                        ₹{event.ticket_price}
                                    </td>

                                    <td className="p-4">
                                        {event.seats_available}
                                    </td>

                                    <td className="p-4">
                                        <div className="flex gap-3">

                                            <button
                                                onClick={() => editEvent(event)}
                                                title="Edit Event"
                                                aria-label="Edit Event"
                                                className="text-blue-600"
                                            >
                                                <Pencil size={19} />
                                            </button>

                                            <button
                                                onClick={() => addSeats(event.id)}
                                                title="Add Seats"
                                                aria-label="Add Seats"
                                                className="text-green-600"
                                            >
                                                <Ticket size={19} />
                                            </button>

                                            <button
                                                onClick={() => deleteEvent(event.id)}
                                                title="Delete Event"
                                                aria-label="Delete Event"
                                                className="text-red-600"
                                            >
                                                <Trash2 size={19} />
                                            </button>

                                        </div>
                                    </td>

                                </tr>
                            ))}

                            {events.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="p-10 text-center text-gray-500"
                                    >
                                        No upcoming events available.
                                    </td>
                                </tr>
                            )}

                        </tbody>

                    </table>

                </div>

            </main>
        </div>
    );
}