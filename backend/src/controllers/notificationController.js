const pool = require("../db/pool");

// Validate UUID
const isValidUUID = (value) => {
    return typeof value === "string" &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
};

// Get all notifications for the logged-in user
const getMyNotifications = async (req, res) => {
    try {
        const userId = req.user.userId;

        const result = await pool.query(
            `SELECT *
             FROM notifications
             WHERE user_id = $1
             ORDER BY created_at DESC
             LIMIT 50`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            notifications: result.rows
        });
    }
    catch (err) {
        console.error("Get Notifications Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch notifications."
        });
    }
};

// Get unread notification count
const getUnreadCount = async (req, res) => {
    try {
        const userId = req.user.userId;

        const result = await pool.query(
            `SELECT COUNT(*)::INTEGER AS unread_count
             FROM notifications
             WHERE user_id = $1
             AND is_read = FALSE`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            unreadCount: result.rows[0].unread_count
        });
    }
    catch (err) {
        console.error("Get Unread Count Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch unread count."
        });
    }
};

// Mark a notification as read
const markNotificationRead = async (req, res) => {
    try {
        const { notificationId } = req.params;
        const userId = req.user.userId;

        if (!isValidUUID(notificationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification ID."
            });
        }

        const result = await pool.query(
            `UPDATE notifications
             SET is_read = TRUE
             WHERE id = $1 AND user_id = $2
             RETURNING *`,
            [notificationId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Notification not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification marked as read.",
            notification: result.rows[0]
        });
    }
    catch (err) {
        console.error("Mark Notification Read Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to update notification."
        });
    }
};

// Mark all notifications as read
const markAllNotificationsRead = async (req, res) => {
    try {
        const userId = req.user.userId;

        const result = await pool.query(
            `UPDATE notifications
             SET is_read = TRUE
             WHERE user_id = $1
             AND is_read = FALSE
             RETURNING id`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            message: "All notifications marked as read.",
            updatedCount: result.rows.length
        });
    }
    catch (err) {
        console.error("Mark All Notifications Read Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to update notifications."
        });
    }
};

// Delete a notification
const deleteNotification = async (req, res) => {
    try {
        const { notificationId } = req.params;
        const userId = req.user.userId;

        if (!isValidUUID(notificationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification ID."
            });
        }

        const result = await pool.query(
            `DELETE FROM notifications
             WHERE id = $1 AND user_id = $2
             RETURNING id`,
            [notificationId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Notification not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification deleted successfully."
        });
    }
    catch (err) {
        console.error("Delete Notification Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to delete notification."
        });
    }
};

module.exports = {
    getMyNotifications,
    getUnreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification
};
