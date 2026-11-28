const { User, LoginHistory } = require('../models');
const { logActivity } = require('../utils/activityLogger');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const registerUser = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        // 4. Validate Inputs
        if (!name) return res.status(400).json({ error: 'Name is required' });
        if (!email) return res.status(400).json({ error: 'Email is required' });
        if (!password || password.length < 6) return res.status(400).json({ error: 'Password must be exactly or greater than 6 characters' });

        // Valudate Enum constraints
        const validRoles = ['Admin', 'Manager', 'Employee'];
        const assignedRole = validRoles.includes(role) ? role : 'Employee';

        // 7. Handle duplicate email error
        const existingUser = await User.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ error: 'Email is already registered' });
        }

        // 5. Hash password using bcrypt
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Save User
        const newUser = await User.create({
            name,
            email,
            password: hashedPassword,
            role: assignedRole
        });

        // 6. Return response omitting the password field
        const userObj = newUser.toJSON();
        delete userObj.password;

        res.status(201).json({
            message: 'User successfully registered',
            user: userObj
        });

    } catch (error) {
        // Handle specific Sequelize Validation crash traps
        if (error.name === 'SequelizeValidationError') {
            const validationErrors = error.errors.map(err => err.message);
            return res.status(400).json({ error: validationErrors });
        }
        console.error('Registration Error:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // 3. Validate Inputs
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        // 4. Find user by email & 8. Handle errors
        const user = await User.findOne({ where: { email } });
        
        if (!user) {
            await LoginHistory.create({
                email,
                ipAddress: req.ip,
                userAgent: req.get('User-Agent'),
                status: 'FAILURE',
                message: 'User not found'
            });
            return res.status(400).json({ error: 'Invalid email or password' });
        }

        // 4. Compare password using bcrypt & 8. Handle errors
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            await LoginHistory.create({
                userId: user.id,
                email,
                ipAddress: req.ip,
                userAgent: req.get('User-Agent'),
                status: 'FAILURE',
                message: 'Wrong password'
            });
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        // --- Log Successful Login ---
        await LoginHistory.create({
            userId: user.id,
            email,
            ipAddress: req.ip,
            userAgent: req.get('User-Agent'),
            status: 'SUCCESS'
        });

        await logActivity(user.id, 'USER_LOGIN', `${user.name} logged in successfully.`);

        // 5. Generate JWT Token
        // Token should include userId and role
        const payload = {
            id: user.id,
            userId: user.id, // Keeping for compatibility
            role: user.role
        };

        // 4 & 6. Generate JWT token using secret key from .env
        const token = jwt.sign(
            payload, 
            process.env.JWT_SECRET || 'supersecretjwtkey123', 
            { expiresIn: '1d' }
        );

        // 7. Return expected response
        res.status(200).json({
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error('CRITICAL LOGIN FAILURE:', {
            error: error.message,
            stack: error.stack,
            body: req.body
        });
        res.status(500).json({ 
            error: 'Internal Server Error', 
            trace: error.message,
            context: 'Login Flow'
        });
    }
};

module.exports = { registerUser, loginUser };
