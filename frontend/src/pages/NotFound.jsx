
import { Link } from "react-router-dom";

const NotFound = () => {
    return (
        <div className="auth-page">
            <div className="auth-card" style={{ textAlign: "center" }}>
                <h1>404</h1>
                <h2>Page Not Found</h2>
                <p className="text-muted">
                    The page you are looking for doesn't exist.
                </p>

                <Link
                    to="/plans"
                    className="btn btn-primary"
                    style={{ marginTop: "20px" }}
                >
                    Go to My Plans
                </Link>
            </div>
        </div>
    );
};

export default NotFound;
