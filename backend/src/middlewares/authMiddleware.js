const { verifyToken } = require("../utils/tokenUtils");

const protect = (req, res, next) => {
    try {
        const token = req.cookies.token;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Authentication required. Please log in."
            });
        }

        const decoded = verifyToken(token);

        req.user = {
            userId: decoded.userId
        };

        next();
    }
    catch (err) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token. Please log in again."
        });
    }
};

module.exports = {
    protect
};
