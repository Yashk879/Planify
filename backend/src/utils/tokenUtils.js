const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
    throw new Error(
        "JWT_SECRET must be configured and contain at least 32 characters."
    );
}

const generateToken = (userId, tokenVersion = 0) => {
    return jwt.sign(
        {
            userId,
            tokenVersion: Number(tokenVersion)
        },
        JWT_SECRET,
        { expiresIn: "7d" }
    );
};

const verifyToken = (token) => {
    return jwt.verify(token, JWT_SECRET);
};

module.exports = {
    generateToken,
    verifyToken
};