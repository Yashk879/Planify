import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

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
import InvitedMembers from "./pages/InvitedMembers";

import NotFound from "./pages/NotFound";

import "./App.css";

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/join" element={<JoinPlan />} />

                    <Route
                        element={
                            <ProtectedRoute>
                                <AppLayout />
                            </ProtectedRoute>
                        }
                    >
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
                            element={<InvitedMembers />}
                        />
                        <Route path="/profile" element={<Profile />} />
                    </Route>

                    <Route path="*" element={<NotFound />} />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;