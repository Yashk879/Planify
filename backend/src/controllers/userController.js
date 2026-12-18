const pool = require("../db/pool");
const cloudinary = require("../config/cloudinary");

// Get user profile
const getProfile = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, name, email, avatar_url, created_at
             FROM users
             WHERE id = $1`,
            [req.user.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.status(200).json({
            success: true,
            user: result.rows[0]
        });
    }
    catch (err) {
        console.error("Get Profile Error:", err);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};

// Update user profile
const updateProfile = async (req, res) => {
    try {
        const { name, avatar_url } = req.body;

        // At least one field must be provided
        if (name === undefined && avatar_url === undefined) {
            return res.status(400).json({
                success: false,
                message: "At least one field is required."
            });
        }

        // Validate name
        if (name !== undefined) {
            if (
                typeof name !== "string" ||
                !name.trim() ||
                name.trim().length > 100
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Name must be between 1 and 100 characters."
                });
            }
        }

        // Validate avatar URL
        if (avatar_url !== undefined && avatar_url !== null) {
            if (typeof avatar_url !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Avatar URL must be a valid URL or null."
                });
            }

            try {
                const parsedUrl = new URL(avatar_url);

                if (
                    !["http:", "https:"].includes(parsedUrl.protocol) ||
                    avatar_url.length > 2048
                ) {
                    throw new Error("Invalid URL");
                }
            }
            catch (err) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid avatar URL."
                });
            }
        }

        const result = await pool.query(
            `UPDATE users
             SET name = COALESCE($1, name),
                 avatar_url = CASE
                     WHEN $2 THEN $3
                     ELSE avatar_url
                 END,
                 updated_at = NOW()
             WHERE id = $4
             RETURNING id, name, email, avatar_url, created_at`,
            [
                name === undefined ? null : name.trim(),
                avatar_url !== undefined,
                avatar_url ?? null,
                req.user.userId
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully.",
            user: result.rows[0]
        });
    }
    catch (err) {
        console.error("Update Profile Error:", err);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};
// Upload profile picture
const uploadProfileAvatar = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select an image."
            });
        }

        const uploadResult = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    folder: "planify/avatars",
                    public_id: req.user.userId,
                    overwrite: true,
                    invalidate: true,
                    resource_type: "image"
                },
                (error, result) => {
                    if (error) reject(error);
                    else resolve(result);
                }
            );

            stream.end(req.file.buffer);
        });

        const result = await pool.query(
            `UPDATE users
             SET avatar_url = $1,
                 updated_at = NOW()
             WHERE id = $2
             RETURNING id, name, email, avatar_url, created_at`,
            [
                uploadResult.secure_url,
                req.user.userId
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile picture updated successfully.",
            user: result.rows[0]
        });
    }
    catch (err) {
        console.error("Upload Profile Avatar Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to upload profile picture."
        });
    }
};

module.exports = {
    getProfile,
    updateProfile,uploadProfileAvatar
};
