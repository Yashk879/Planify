const pool = require("../db/pool");
const { getIO } = require("../socket");

const createNotification = async ({
    userId,
    planId = null,
    type,
    title,
    message
}) => {
    // Save notification in PostgreSQL
    const result = await pool.query(
        `INSERT INTO notifications
            (user_id, plan_id, type, title, message)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [userId, planId, type, title, message]
    );

    const notification = result.rows[0];

    // Attempt real-time delivery separately
    try {
        getIO()
            .to(`user:${userId}`)
            .emit("new-notification", notification);
    }
    catch (err) {
        console.error("Notification Socket Delivery Error:", err);
    }

    return notification;
};

module.exports = {
    createNotification
};
