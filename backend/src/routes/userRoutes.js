const express = require("express");

const {
    getProfile,
    updateProfile,
    uploadProfileAvatar
} = require("../controllers/userController");

const { protect } = require("../middlewares/authMiddleware");
const uploadAvatar = require("../middlewares/avatarUpload");

const router = express.Router();

router.get("/profile", protect, getProfile);

router.put("/profile", protect, updateProfile);

router.post(
    "/profile/avatar",
    protect,
    uploadAvatar,
    uploadProfileAvatar
);

module.exports = router;