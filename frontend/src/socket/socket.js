import { io } from "socket.io-client";

// Use the same backend URL as the Axios instance.
// Axios uses /api, but Socket.IO connects to the backend root.
const API_URL =
    import.meta.env.VITE_API_URL ||
    "http://localhost:3000/api";

const SOCKET_URL = API_URL.replace(/\/api\/?$/, "");

let socket = null;

// Return the same socket instance wherever it is needed.
export const getSocket = () => {
    if (!socket) {
        socket = io(SOCKET_URL, {
            autoConnect: false,
            withCredentials: true,
        });
    }

    return socket;
};

// Connect the authenticated user.
export const connectSocket = () => {
    const currentSocket = getSocket();

    if (!currentSocket.connected) {
        currentSocket.connect();
    }

    return currentSocket;
};

// Disconnect when the user logs out.
export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect();
    }
};
