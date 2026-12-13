import { Link, useNavigate } from "react-router-dom";
import { Ticket, CalendarDays, LogOut, LayoutDashboard } from "lucide-react";

export default function Navbar() {
    const navigate = useNavigate();

    const user = JSON.parse(
        localStorage.getItem("user") || "{}"
    );

    function logout() {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
    }

    return (
        <nav className="bg-white border-b border-gray-200 px-6 py-4">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">

                <Link to="/events" className="flex items-center gap-2 text-2xl font-bold text-indigo-600">
                    <Ticket size={28} />
                    Eventify
                </Link>

                <div className="flex flex-wrap items-center gap-6">

                    <Link to="/events" className="flex items-center gap-2 text-gray-600 hover:text-indigo-600">
                        <CalendarDays size={18} />
                        Events
                    </Link>

                    <Link to="/bookings" className="flex items-center gap-2 text-gray-600 hover:text-indigo-600">
                        <Ticket size={18} />
                        My Bookings
                    </Link>

                    {user.role === "admin" && (
                        <Link to="/admin" className="flex items-center gap-2 text-gray-600 hover:text-indigo-600">
                            <LayoutDashboard size={18} />
                            Admin
                        </Link>
                    )}

                    <span className="font-medium text-gray-700">
                        Hi, {user.name}
                    </span>

                    <button
                        onClick={logout}
                        className="flex items-center gap-2 text-red-500 hover:text-red-700"
                    >
                        <LogOut size={18} />
                        Logout
                    </button>

                </div>
            </div>
        </nav>
    );
}