const { Server } = require("socket.io");

const pool = require("./db/pool");
const { verifyToken } = require("./utils/tokenUtils");

let io;

const isValidUUID = (value) => {
    return typeof value === "string" &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
};

// Authenticate every socket connection using the existing JWT cookie
const authenticateSocket = (socket, next) => {
    try {
        const cookieHeader = socket.handshake.headers.cookie || "";

        const cookies = Object.fromEntries(
            cookieHeader.split(";").map(cookie => {
                const [name, ...value] = cookie.trim().split("=");
                return [name, value.join("=")];
            }).filter(([name]) => name)
        );

        const token = cookies.token;

        if (!token) {
            return next(new Error("Authentication required."));
        }

        const decoded = verifyToken(decodeURIComponent(token));

        if (!decoded.userId) {
            return next(new Error("Invalid authentication token."));
        }

        socket.user = {
            userId: decoded.userId
        };

        next();
    }
    catch (err) {
        next(new Error("Invalid or expired authentication token."));
    }
};

const initializeSocket = (httpServer) => {
    const allowedOrigins = [
        "http://localhost:5173",
        process.env.FRONTEND_URL
    ].filter(Boolean);

    io = new Server(httpServer, {
        cors: {
            origin: allowedOrigins,
            credentials: true
        }
    });

    io.use(authenticateSocket);

    io.on("connection", (socket) => {
        console.log("Authenticated user connected:", socket.user.userId);

        // Join the user's personal room
        socket.join(`user:${socket.user.userId}`);

        // Join a plan only after verifying membership
        socket.on("join-plan", async (planId, callback) => {
            try {
                if (!isValidUUID(planId)) {
                    return callback?.({
                        success: false,
                        message: "Invalid plan ID."
                    });
                }

                const result = await pool.query(
                    `SELECT 1 FROM plan_members
                     WHERE plan_id = $1 AND user_id = $2`,
                    [planId, socket.user.userId]
                );

                if (result.rows.length === 0) {
                    return callback?.({
                        success: false,
                        message: "You are not a member of this plan."
                    });
                }

                socket.join(`plan:${planId}`);

                return callback?.({
                    success: true,
                    message: "Joined plan room successfully."
                });
            }
            catch (err) {
                console.error("Join Plan Room Error:", err);

                return callback?.({
                    success: false,
                    message: "Failed to join plan room."
                });
            }
        });

        // Leave a plan room
        socket.on("leave-plan", (planId, callback) => {
            if (!isValidUUID(planId)) {
                return callback?.({
                    success: false,
                    message: "Invalid plan ID."
                });
            }

            socket.leave(`plan:${planId}`);

            return callback?.({
                success: true,
                message: "Left plan room successfully."
            });
        });

        socket.on("disconnect", () => {
            console.log("User disconnected:", socket.user.userId);
        });
    });

    return io;
};

const getIO = () => {
    if (!io) {
        throw new Error("Socket.IO has not been initialized.");
    }

    return io;
};

module.exports = {
    initializeSocket,
    getIO
};
