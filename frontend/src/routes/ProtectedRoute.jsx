
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = ({ children }) => {
    const { isAuthenticated, loading } = useAuth();

    // Wait until authentication check is complete
    if (loading) {
        return (
            <div className="auth-loading">
                <p>Loading Planify...</p>
            </div>
        );
    }

    // Redirect unauthenticated users to login
    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    // Render children when provided, otherwise render nested routes
    return children || <Outlet />;
};

export default ProtectedRoute;
