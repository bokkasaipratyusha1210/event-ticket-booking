import { useEffect, useState } from "react";
import { CalendarDays, MapPin, Ticket, Search } from "lucide-react";
import Navbar from "../components/Navbar";
import { api } from "../api";

const initialFilters = {
    name: "",
    venue: "",
    category: "",
    startDate: "",
    endDate: "",
    minPrice: "",
    maxPrice: ""
};

export default function Events() {
    const [events, setEvents] = useState([]);
    const [filters, setFilters] = useState(initialFilters);
    const [quantities, setQuantities] = useState({});
    const [loading, setLoading] = useState(true);
    const [bookingId, setBookingId] = useState(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    async function loadEvents(endpoint = "/events") {
        setLoading(true);
        setError("");

        try {
            const data = await api(endpoint);
            setEvents(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadEvents();
    }, []);

    function handleChange(e) {
        setFilters({
            ...filters,
            [e.target.name]: e.target.value
        });
    }

    function searchEndpoint() {
        const params = new URLSearchParams();

        Object.entries(filters).forEach(([key, value]) => {
            if (value !== "") {
                if (key === "endDate") {
                    params.append(
                        key,
                        new Date(`${value}T23:59:59.999`).toISOString()
                    );
                } else if (key === "startDate") {
                    params.append(
                        key,
                        new Date(`${value}T00:00:00`).toISOString()
                    );
                } else {
                    params.append(key, value);
                }
            }
        });

        return `/events/search?${params.toString()}`;
    }

    async function searchEvents(e) {
        e.preventDefault();
        setSuccess("");
        await loadEvents(searchEndpoint());
    }

    function resetFilters() {
        setFilters(initialFilters);
        setSuccess("");
        loadEvents();
    }

    async function bookEvent(event) {
        const tickets = Number(quantities[event.id] ?? 1);

        setError("");
        setSuccess("");
        setBookingId(event.id);

        try {
            await api(`/events/${event.id}/book`, "POST", {
                tickets
            });

            setSuccess(`Successfully booked ${tickets} ticket(s) for ${event.name}!`);

            setQuantities(prev => ({
                ...prev,
                [event.id]: 1
            }));

            await loadEvents(searchEndpoint());

        } catch (err) {
            setError(err.message);
        } finally {
            setBookingId(null);
        }
    }

    return (
        <div className="min-h-screen bg-slate-50">

            <Navbar />

            <section className="bg-indigo-700 text-white py-14 px-6">
                <div className="max-w-7xl mx-auto">
                    <h1 className="text-4xl font-bold">
                        Discover Your Next Experience
                    </h1>

                    <p className="mt-3 text-indigo-200">
                        Explore upcoming events and book your tickets.
                    </p>
                </div>
            </section>

            <main className="max-w-7xl mx-auto p-6">

                <form
                    onSubmit={searchEvents}
                    className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 mb-8"
                >
                    <h2 className="text-xl font-semibold mb-4">
                        Find Events
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                        <input
                            name="name"
                            placeholder="Event name"
                            value={filters.name}
                            onChange={handleChange}
                            className="border border-gray-300 p-3 rounded-lg"
                        />

                        <input
                            name="venue"
                            placeholder="Venue"
                            value={filters.venue}
                            onChange={handleChange}
                            className="border border-gray-300 p-3 rounded-lg"
                        />

                        <input
                            name="category"
                            placeholder="Category"
                            value={filters.category}
                            onChange={handleChange}
                            className="border border-gray-300 p-3 rounded-lg"
                        />

                        <div>
                            <label className="text-sm text-gray-500">
                                From Date
                            </label>
                            <input
                                type="date"
                                name="startDate"
                                value={filters.startDate}
                                onChange={handleChange}
                                className="w-full border border-gray-300 p-3 rounded-lg"
                            />
                        </div>

                        <div>
                            <label className="text-sm text-gray-500">
                                To Date
                            </label>
                            <input
                                type="date"
                                name="endDate"
                                value={filters.endDate}
                                onChange={handleChange}
                                className="w-full border border-gray-300 p-3 rounded-lg"
                            />
                        </div>

                        <div className="flex gap-2 items-end">

                            <input
                                type="number"
                                name="minPrice"
                                min="0"
                                placeholder="Min price"
                                value={filters.minPrice}
                                onChange={handleChange}
                                className="w-1/2 border border-gray-300 p-3 rounded-lg"
                            />

                            <input
                                type="number"
                                name="maxPrice"
                                min="0"
                                placeholder="Max price"
                                value={filters.maxPrice}
                                onChange={handleChange}
                                className="w-1/2 border border-gray-300 p-3 rounded-lg"
                            />

                        </div>
                    </div>

                    <div className="flex gap-3 mt-5">

                        <button className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-3 rounded-lg">
                            <Search size={18} />
                            Search Events
                        </button>

                        <button
                            type="button"
                            onClick={resetFilters}
                            className="border border-gray-300 px-5 py-3 rounded-lg"
                        >
                            Reset
                        </button>

                    </div>
                </form>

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

                <h2 className="text-2xl font-bold mb-5">
                    Upcoming Events ({events.length})
                </h2>

                {loading ? (
                    <p>Loading events...</p>
                ) : events.length === 0 ? (
                    <div className="bg-white rounded-xl p-10 text-center text-gray-500">
                        No events found.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

                        {events.map(event => {
                            const tickets = Number(quantities[event.id] ?? 1);

                            const unavailable =
                                event.seats_available === 0 ||
                                new Date(event.date_time) <= new Date();

                            return (
                                <div
                                    key={event.id}
                                    className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden"
                                >
                                    <div className="bg-indigo-100 h-32 flex items-center justify-center">
                                        <Ticket size={55} className="text-indigo-500" />
                                    </div>

                                    <div className="p-5">

                                        <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full text-sm">
                                            {event.category}
                                        </span>

                                        <h3 className="text-xl font-bold mt-3">
                                            {event.name}
                                        </h3>

                                        <p className="text-sm text-gray-400 mt-1">
                                            {event.event_code}
                                        </p>

                                        <div className="space-y-3 mt-4 text-gray-600">

                                            <p className="flex items-center gap-2">
                                                <MapPin size={18} />
                                                {event.venue}
                                            </p>

                                            <p className="flex items-center gap-2">
                                                <CalendarDays size={18} />
                                                {new Date(event.date_time).toLocaleString()}
                                            </p>

                                            <p className="flex items-center gap-2">
                                                <Ticket size={18} />
                                                {event.seats_available} seats available
                                            </p>

                                        </div>

                                        <p className="text-2xl font-bold text-indigo-600 mt-5">
                                            ₹{event.ticket_price}
                                            <span className="text-sm text-gray-400 font-normal">
                                                {" "}/ ticket
                                            </span>
                                        </p>

                                        <div className="mt-4">

                                            <label className="text-sm font-medium">
                                                Number of tickets
                                            </label>

                                            <input
                                                type="number"
                                                min="1"
                                                max={event.seats_available}
                                                disabled={unavailable}
                                                value={quantities[event.id] ?? 1}
                                                onChange={e => setQuantities(prev => ({
                                                    ...prev,
                                                    [event.id]: e.target.value
                                                }))}
                                                className="w-full border border-gray-300 rounded-lg p-2 mt-2"
                                            />

                                        </div>

                                        <p className="mt-3 font-semibold">
                                            Total: ₹{(tickets * event.ticket_price).toFixed(2)}
                                        </p>

                                        <button
                                            onClick={() => bookEvent(event)}
                                            disabled={
                                                unavailable ||
                                                bookingId !== null ||
                                                !Number.isInteger(tickets) ||
                                                tickets < 1 ||
                                                tickets > event.seats_available
                                            }
                                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg p-3 mt-4 font-semibold disabled:bg-gray-300"
                                        >
                                            {event.seats_available === 0
                                                ? "Sold Out"
                                                : unavailable
                                                ? "Event Started"
                                                : bookingId === event.id
                                                ? "Booking..."
                                                : "Book Tickets"}
                                        </button>

                                    </div>
                                </div>
                            );
                        })}

                    </div>
                )}

            </main>
        </div>
    );
}