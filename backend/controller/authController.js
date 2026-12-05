const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const {
    createUser,
    findUserByEmail
} = require('../models/user');

const publicUser = ({ id, name, email, role }) => ({ id, name, email, role });

const getJwtSecret = () => {
    if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET is not configured');
    }

    return process.env.JWT_SECRET;
};

const registerUser = async (req, res) => {
    try {
        const { name, email, password, role = 'attendee' } = req.body || {};

        if (typeof name !== 'string' || !name.trim()
            || typeof email !== 'string' || !email.trim()
            || typeof password !== 'string' || password.length < 8) {
            return res.status(400).json({
                message: 'Provide a name, valid email, and password of at least 8 characters.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({ message: 'Provide a valid email address.' });
        }

        if (!['attendee', 'organizer'].includes(role)) {
            return res.status(400).json({ message: 'Role must be attendee or organizer.' });
        }

        if (findUserByEmail(normalizedEmail)) {
            return res.status(409).json({ message: 'An account with this email already exists.' });
        }

        const organizerEmails = (process.env.ORGANIZER_EMAILS || '')
            .split(',')
            .map((allowedEmail) => allowedEmail.trim().toLowerCase())
            .filter(Boolean);
        if (role === 'organizer' && !organizerEmails.includes(normalizedEmail)) {
            return res.status(403).json({
                message: 'Organizer registration is restricted to approved email addresses.'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        if (findUserByEmail(normalizedEmail)) {
            return res.status(409).json({ message: 'An account with this email already exists.' });
        }

        const user = createUser({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role
        });

        return res.status(201).json({
            message: 'User registered successfully.',
            user: publicUser(user)
        });
    } catch (error) {
        console.error('User registration failed:', error);
        return res.status(500).json({ message: 'Unable to register user.' });
    }
};

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body || {};
        if (typeof email !== 'string' || typeof password !== 'string') {
            return res.status(400).json({
                message: 'Provide an email address and password.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = findUserByEmail(normalizedEmail);
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        const token = jwt.sign(
            { id: user.id, role: user.role },
            getJwtSecret(),
            { expiresIn: '1d' }
        );

        return res.status(200).json({
            message: 'Login successful.',
            token,
            user: publicUser(user)
        });
    } catch (error) {
        console.error('User login failed:', error);
        return res.status(500).json({ message: 'Unable to log in.' });
    }
};

module.exports = {
    registerUser,
    loginUser
};