const { User } = require('../models');
const bcrypt = require('bcrypt');

// POST /api/users
const createUser = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        // Validation
        if (!name || !email || !password) {
            return res.status(400).json({ error: 'Name, email, and password are required' });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ error: 'User with this email already exists' });
        }

        // Hash Password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create User
        const newUser = await User.create({
            name,
            email,
            password: hashedPassword,
            role: role || 'Employee'
        });

        // Strip password before returning
        const userResponse = newUser.toJSON();
        delete userResponse.password;

        res.status(201).json({
            message: 'User created successfully',
            user: userResponse
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server Error' });
    }
};

// GET /api/users
const getAllUsers = async (req, res) => {
    try {
        const users = await User.findAll({
            attributes: { exclude: ['password'] } // Never return passwords
        });
        res.status(200).json(users);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server Error' });
    }
};

// DELETE /api/users/:id
const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        
        const user = await User.findByPk(id);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        await user.destroy();
        res.status(200).json({ message: 'User deleted successfully' });
    } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

// GET /api/users/profile
const getUserProfile = async (req, res) => {
    try {
        const user = await User.findByPk(req.user.userId, {
            attributes: { exclude: ['password'] }
        });

        if (!user) return res.status(404).json({ error: 'User not found' });
        res.status(200).json(user);
    } catch (error) {
        console.error('Error fetching profile:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

// PUT /api/users/profile
const updateUserProfile = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        const user = await User.findByPk(req.user.userId);

        if (!user) return res.status(404).json({ error: 'User not found' });

        // Optional email check and uniqueness validation override
        if (email && email !== user.email) {
            const emailTaken = await User.findOne({ where: { email } });
            if (emailTaken) return res.status(400).json({ error: 'Email already in use' });
            user.email = email;
        }

        if (name) user.name = name;

        // If password is provided, hash it before saving
        if (password) {
            const salt = await bcrypt.genSalt(10);
            user.password = await bcrypt.hash(password, salt);
        }

        await user.save();

        const updatedUser = user.toJSON();
        delete updatedUser.password;

        res.status(200).json({ message: 'Profile updated successfully', user: updatedUser });
    } catch (error) {
        if (error.name === 'SequelizeValidationError') {
            return res.status(400).json({ error: error.errors.map(err => err.message) });
        }
        res.status(500).json({ error: 'Server Error' });
    }
};

// PUT /api/users/status
const updateUserStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const userId = req.user.userId || req.user.id;

        const validStatuses = ['Online', 'Offline', 'Away'];
        if (status && !validStatuses.includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }

        const user = await User.findByPk(userId);
        if (!user) return res.status(404).json({ error: 'User not found' });

        if (status) {
            user.status = status;
            user.lastManualStatus = status;
        }
        user.lastSeen = new Date();
        await user.save();

        res.status(200).json({ message: 'Status updated successfully', status: user.status, lastSeen: user.lastSeen });
    } catch (error) {
        console.error('Error updating status:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

// PUT /api/users/profile-photo
const updateProfilePhoto = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No photo provided.' });

        const userId = req.user.userId || req.user.id;
        const user = await User.findByPk(userId);
        if (!user) return res.status(404).json({ error: 'User not found' });

        user.profilePhoto = `/uploads/profiles/${req.file.filename}`;
        await user.save();

        res.status(200).json({ 
            message: 'Profile photo updated successfully', 
            profilePhoto: user.profilePhoto 
        });
    } catch (error) {
        console.error('Error updating profile photo:', error);
        res.status(500).json({ error: 'Server Error' });
    }
};

module.exports = {
    createUser,
    getAllUsers,
    deleteUser,
    getUserProfile,
    updateUserProfile,
    updateUserStatus,
    updateProfilePhoto
};
