const crypto = require("crypto");

// Generate a secure invitation token
const generateInviteToken = () => {
    return crypto.randomBytes(32).toString("hex");
};

// Hash the invitation token before storing it
const hashInviteToken = (token) => {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};

module.exports={generateInviteToken,hashInviteToken};