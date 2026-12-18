
import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";

import AppLayout from "./components/layout/AppLayout";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import Plans from "./pages/Plans";
import PlanDetails from "./pages/PlanDetails";
import CreatePlan from "./pages/CreatePlan";
import Profile from "./pages/Profile";
import JoinPlan from "./pages/JoinPlan";
import NotFound from "./pages/NotFound";

import "./App.css";

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    {/* Invitation joining page */}
                    <Route path="/join" element={<JoinPlan />} />

                    <Route element={<ProtectedRoute />}>
                        <Route element={<AppLayout />}>
                            <Route
                                path="/"
                                element={<Navigate to="/plans" replace />}
                            />

                            <Route path="/plans" element={<Plans />} />
                            <Route
                                path="/plans/create"
                                element={<CreatePlan />}
                            />
                            <Route
                                path="/plans/:planId"
                                element={<PlanDetails />}
                            />
                            <Route
                                path="/invited-members"
                                element={<div>Invited Members</div>}
                            />
                            <Route path="/profile" element={<Profile />} />
                        </Route>
                    </Route>

                    <Route path="*" element={<NotFound />} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;
