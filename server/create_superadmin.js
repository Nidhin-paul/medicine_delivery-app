const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');

dotenv.config({ path: './.env' });

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI);
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

const createSuperAdmin = async () => {
    await connectDB();

    const superAdminEmail = 'super@admin.com';
    const superAdminPassword = 'superadmin123'; // Hardcoded for this specific requirement

    try {
        // Check if super admin already exists
        const existingSuperAdmin = await User.findOne({ role: 'superadmin' });

        if (existingSuperAdmin) {
            console.log('Super Admin already exists.');
            // Optionally update details if needed, but for now just exit
            process.exit();
        }

        // Check if user with this email exists but different role
        const userWithEmail = await User.findOne({ email: superAdminEmail });
        if (userWithEmail) {
            console.log(`User with email ${superAdminEmail} exists but is not superadmin. Updating role...`);
            userWithEmail.role = 'superadmin';
            userWithEmail.password = superAdminPassword; // Reset password to ensure access
            await userWithEmail.save();
            console.log('User upgraded to Super Admin.');
            process.exit();
        }

        // Create new Super Admin
        await User.create({
            name: 'Super Admin',
            email: superAdminEmail,
            password: superAdminPassword,
            role: 'superadmin',
            phone: '0000000000', // Dummy phone
            address: 'Headquarters', // Dummy address
        });

        console.log('Super Admin created successfully.');
        console.log(`Email: ${superAdminEmail}`);
        console.log(`Password: ${superAdminPassword}`);
        process.exit();

    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

createSuperAdmin();
