
import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const AppLayout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [profileOpen, setProfileOpen] = useState(false);

    const getInitials = () => {
        if (!user?.name) return "U";

        return user.name
            .split(" ")
            .map((part) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();
    };

    const handleLogout = async () => {
        await logout();
        navigate("/login", { replace: true });
    };

    return (
        <div className="app-layout">
            <aside className="sidebar">
                <Link to="/plans" className="sidebar-brand">
                    <span className="brand-icon">✓</span>
                    <span>Planify</span>
                </Link>

                <nav className="sidebar-nav">
                    <NavLink
                        to="/plans"
                        end
                        className={({ isActive }) =>
                            `nav-link ${isActive ? "active" : ""}`
                        }
                    >
                        <span>▦</span>
                        My Plans
                    </NavLink>

                    <NavLink
                        to="/invited-members"
                        className={({ isActive }) =>
                            `nav-link ${isActive ? "active" : ""}`
                        }
                    >
                        <span>♧</span>
                        Invited Members
                    </NavLink>
                </nav>
            </aside>

            <main className="main-area">
                <header className="topbar">
                    <div className="topbar-spacer" />

                    <div className="profile-container">
                        <button
                            className="profile-avatar"
                            onClick={() => setProfileOpen(!profileOpen)}
                            aria-label="Open profile menu"
                        >
                            {user?.avatar_url || user?.profile_picture ? (
                                <img
                                    src={user.avatar_url || user.profile_picture}
                                    alt="Profile"
                                />
                            ) : (
                                getInitials()
                            )}
                        </button>

                        {profileOpen && (
                            <div className="profile-dropdown">
                                <div className="profile-dropdown-info">
                                    <strong>{user?.name || "User"}</strong>
                                    <span>{user?.email}</span>
                                </div>

                                <Link
                                    to="/profile"
                                    onClick={() => setProfileOpen(false)}
                                >
                                    My Profile
                                </Link>

                                <button onClick={handleLogout}>
                                    Log Out
                                </button>
                            </div>
                        )}
                    </div>
                </header>

                <div
                    className="page-content"
                    onClick={() => {
                        if (profileOpen) setProfileOpen(false);
                    }}
                >
                    <Outlet />
                </div>
            </main>
        </div>
    );
};

export default AppLayout;
