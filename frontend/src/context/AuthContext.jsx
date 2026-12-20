
import {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

import {
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser
} from "../services/authService";

import {
    updateUserProfile,
    uploadProfileAvatar
} from "../services/userService";

import {
    connectSocket,
    disconnectSocket
} from "../socket/socket";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Check existing authentication session.
    const checkAuth = async () => {
        try {
            const response = await getCurrentUser();
            setUser(response.user);
        } catch (err) {
            setUser(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        checkAuth();
    }, []);

    // Connect or disconnect the socket based on authentication.
    useEffect(() => {
        if (user?.id) {
            connectSocket();
        } else {
            disconnectSocket();
        }

        return () => {
            disconnectSocket();
        };
    }, [user?.id]);

    // Register user.
    const register = async (userData) => {
        const response = await registerUser(userData);

        if (response.user) {
            setUser(response.user);
        }

        return response;
    };

    // Login user.
    const login = async (credentials) => {
        const response = await loginUser(credentials);

        if (response.user) {
            setUser(response.user);
        }

        return response;
    };

    // Update user profile.
    const updateProfile = async (profileData) => {
        const response = await updateUserProfile(profileData);

        if (response.user) {
            setUser(response.user);
        }

        return response;
    };

    // Upload profile picture.
    const uploadAvatar = async (image) => {
        const response = await uploadProfileAvatar(image);

        if (response.user) {
            setUser(response.user);
        }

        return response;
    };

    // Logout user.
    const logout = async () => {
        try {
            await logoutUser();
        } finally {
            setUser(null);
        }
    };

    const value = {
        user,
        loading,
        isAuthenticated: Boolean(user),
        register,
        login,
        logout,
        checkAuth,
        updateProfile,
        uploadAvatar
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

// Custom hook for accessing authentication context.
export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used inside an AuthProvider."
        );
    }

    return context;
};
