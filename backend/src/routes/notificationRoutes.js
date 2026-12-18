const express = require("express");

const {
    getMyNotifications,
    getUnreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification
} = require("../controllers/notificationController");

const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

// All notification routes require authentication
router.use(protect);

router.get("/", getMyNotifications);
router.get("/unread-count", getUnreadCount);

router.patch("/read-all", markAllNotificationsRead);
router.patch("/:notificationId/read", markNotificationRead);

router.delete("/:notificationId", deleteNotification);

module.exports = router;
