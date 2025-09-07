const mongoose = require("mongoose");
require("dotenv").config();

if (!process.env.DB_URL) {
    console.warn('Warning: DB_URL not configured. MongoDB will not be connected.');
    module.exports = null;
    return;
}

mongoose.Promise = global.Promise;

const connect = async () => {
    try {
        await mongoose.connect(process.env.DB_URL);
        console.log('Connected to MongoDB');
        
        // Initialize default roles and admin user
        await initializeDefaultData();
    } catch (error) {
        console.error('MongoDB connection error:', error.message);
        console.warn('Application will continue running without database functionality.');
        // Don't exit the process - let the app run without DB
        return null;
    }
};

const initializeDefaultData = async () => {
    try {
        const userModel = require("../src/models/userModel");
        const roleModel = require("../src/models/roleModel");

        // Create default roles
        let adminRole = await roleModel.findOne({ slug: "admin" });
        if (!adminRole) {
            adminRole = new roleModel({
                name: "Admin",
                slug: "admin",
            });
            await adminRole.save();
        }

        let userRole = await roleModel.findOne({ slug: "user" });
        if (!userRole) {
            userRole = new roleModel({
                name: "User", 
                slug: "user",
            });
            await userRole.save();
        }

        // Create default admin user
        let adminUser = await userModel.findOne({ email: "admin@example.com" });
        if (!adminUser) {
            adminUser = new userModel({
                name: "Admin",
                email: "admin@example.com",
                password: "admin123",
                active: 1,
                verify_email: 1,
                type: "admin",
                role: adminRole._id,
            });
            await adminUser.save();
            console.log('Default admin user created: admin@example.com / admin123');
        }
    } catch (error) {
        console.error('Error initializing default data:', error);
    }
};

mongoose.connection.on("connected", () => {
    console.log("MongoDB connected successfully");
});

mongoose.connection.on("error", (err) => {
    console.error("MongoDB connection error:", err);
});

mongoose.connection.on("disconnected", () => {
    console.log("MongoDB disconnected");
});

// Graceful shutdown
process.on('SIGINT', async () => {
    try {
        await mongoose.connection.close();
        console.log('MongoDB connection closed through app termination');
        process.exit(0);
    } catch (error) {
        console.error('Error during MongoDB disconnection:', error);
        process.exit(1);
    }
});

connect();

module.exports = mongoose;