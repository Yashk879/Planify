const http = require("http");

const app = require("./src/app");
const pool = require("./src/db/pool");
const { initializeSocket, getIO } = require("./src/socket");

const PORT = Number(process.env.PORT) || 3000;

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
    throw new Error("Invalid PORT configuration.");
}

const server = http.createServer(app);

initializeSocket(server);

server.listen(PORT, () => {
    console.log(`Planify Backend Running on Port ${PORT}`);
    console.log("Socket.IO is ready");
});

let isShuttingDown = false;

const shutdown = async (signal) => {
    if (isShuttingDown) return;

    isShuttingDown = true;

    console.log(`${signal} received. Shutting down Planify...`);

    try {
        await new Promise((resolve, reject) => {
            getIO().close((err) => {
                if (err) reject(err);
                else resolve();
            });
        });

        await pool.end();

        console.log("Planify shut down successfully.");
        process.exit(0);
    }
    catch (err) {
        console.error("Shutdown Error:", err);
        process.exit(1);
    }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));