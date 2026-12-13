import { useEffect, useState } from "react";
import { CalendarDays, MapPin, Ticket } from "lucide-react";
import Navbar from "../components/Navbar";
import { api } from "../api";

export default function MyBookings() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [cancelling, setCancelling] = useState(null);

    async function loadBookings() {
        setLoading(true);

        try {
            const data = await api("/bookings/me");
            setBookings(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadBookings();
    }, []);

    async function cancelBooking(id) {
        if (!window.confirm("Are you sure you want to cancel this booking?")) {
            return;
        }

        setError("");
        setSuccess("");
        setCancelling(id);

        try {
            await api(`/bookings/${id}/cancel`, "POST");
            setSuccess("Booking cancelled successfully!");
            await loadBookings();
        } catch (err) {
            setError(err.message);
        } finally {
            setCancelling(null);
        }
    }

    return (
        <div className="min-h-screen bg-slate-50">

            <Navbar />

            <main className="max-w-6xl mx-auto p-6">

                <h1 className="text-3xl font-bold text-gray-800">
                    My Bookings
                </h1>

                <p className="text-gray-500 mt-2 mb-8">
                    View and manage your event reservations.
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

                {loading ? (
                    <p>Loading bookings...</p>
                ) : bookings.length === 0 ? (
                    <div className="bg-white rounded-xl p-12 text-center">
                        <Ticket size={48} className="mx-auto text-gray-400" />

                        <h2 className="text-xl font-semibold mt-4">
                            No bookings yet
                        </h2>

                        <p className="text-gray-500 mt-2">
                            Explore events and book your first ticket.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-5">

                        {bookings.map(booking => {
                            const isPast =
                                new Date(booking.date_time) <= new Date();

                            const isCancelled =
                                booking.status === "cancelled";

                            return (
                                <div
                                    key={booking.id}
                                    className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm"
                                >

                                    <div className="flex flex-wrap justify-between items-center gap-3">

                                        <div>
                                            <p className="text-sm text-gray-400">
                                                Booking #{booking.id}
                                            </p>

                                            <h2 className="text-2xl font-bold mt-1">
                                                {booking.event_name}
                                            </h2>
                                        </div>

                                        <span className={`px-4 py-2 rounded-full text-sm font-semibold ${
                                            isCancelled
                                                ? "bg-red-100 text-red-600"
                                                : "bg-green-100 text-green-700"
                                        }`}>
                                            {isCancelled ? "Cancelled" : "Confirmed"}
                                        </span>

                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 text-gray-600">

                                        <p className="flex items-center gap-2">
                                            <MapPin size={18} />
                                            {booking.venue}
                                        </p>

                                        <p className="flex items-center gap-2">
                                            <CalendarDays size={18} />
                                            {new Date(booking.date_time).toLocaleString()}
                                        </p>

                                        <p className="flex items-center gap-2">
                                            <Ticket size={18} />
                                            {booking.tickets} ticket(s)
                                        </p>

                                        <p>
                                            Category: {booking.category}
                                        </p>

                                        <p>
                                            Booked on: {
                                                new Date(
                                                    booking.booked_at.replace(" ", "T") + "Z"
                                                ).toLocaleString()
                                            }
                                        </p>

                                    </div>

                                    <div className="border-t border-gray-200 mt-6 pt-5 flex flex-wrap justify-between items-center gap-4">

                                        <div>
                                            <p className="text-sm text-gray-500">
                                                Total Amount
                                            </p>

                                            <p className="text-2xl font-bold text-indigo-600">
                                                ₹{booking.total_price.toFixed(2)}
                                            </p>
                                        </div>

                                        {!isCancelled && (
                                            <button
                                                onClick={() => cancelBooking(booking.id)}
                                                disabled={isPast || cancelling !== null}
                                                className="border border-red-500 text-red-500 hover:bg-red-50 px-5 py-3 rounded-lg disabled:opacity-40"
                                            >
                                                {isPast
                                                    ? "Event Started"
                                                    : cancelling === booking.id
                                                    ? "Cancelling..."
                                                    : "Cancel Booking"}
                                            </button>
                                        )}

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