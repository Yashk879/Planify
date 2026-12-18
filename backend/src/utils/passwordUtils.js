const bcrypt = require("bcrypt");

const SALT_ROUNDS = 12;

// Hash a plain-text password
const hashPassword = async (password) => {
    return await bcrypt.hash(password, SALT_ROUNDS);
};

// Compare a plain-text password with its stored hash
const comparePassword = async (password, hashedPassword) => {
    return await bcrypt.compare(password, hashedPassword);
};

module.exports = {
    hashPassword,
    comparePassword
};
