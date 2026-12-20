const pool = require("../db/pool");
const { verifyToken } = require("../utils/tokenUtils");

const protect = async (req, res, next) => {
    try {
        const token = req.cookies?.token;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Authentication required. Please log in."
            });
        }

        const decoded = verifyToken(token);

        if (
            !decoded.userId ||
            !Number.isInteger(decoded.tokenVersion)
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired token. Please log in again."
            });
        }

        const result = await pool.query(
            `SELECT id, token_version
             FROM users
             WHERE id = $1`,
            [decoded.userId]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired token. Please log in again."
            });
        }

        const currentTokenVersion = Number(
            result.rows[0].token_version
        );

        if (decoded.tokenVersion !== currentTokenVersion) {
            return res.status(401).json({
                success: false,
                message: "Your session has expired. Please log in again."
            });
        }

        req.user = {
            userId: decoded.userId
        };

        return next();
    } catch (err) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token. Please log in again."
        });
    }
};

module.exports = { protect };