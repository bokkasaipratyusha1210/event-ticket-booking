import { useNavigate } from "react-router-dom";

export default function Events() {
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
        <div className="p-10">
            <h1 className="text-3xl font-bold text-indigo-600">
                Welcome, {user.name}!
            </h1>

            <p className="mt-4">
                You have successfully logged in.
            </p>

            <button
                onClick={logout}
                className="bg-indigo-600 text-white px-6 py-3 rounded-lg mt-6"
            >
                Logout
            </button>
        </div>
    );
}