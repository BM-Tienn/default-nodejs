const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const randomstring = require("randomstring");
const mongoosePaginate = require("mongoose-paginate-v2");
const Schema = mongoose.Schema;

const userSchema = new Schema(
    {
        name: { type: String, required: true },
        email: { type: String, required: true, unique: true },
        password: { type: String, required: true },
        phone: { type: String, default: null },
        avatar_url: { type: String, default: null },
        bio: { type: String, default: "" },
        
        // Account status
        active: { type: Number, default: 0 }, // 0: inactive, 1: active
        verify_email: { type: Number, default: 0 }, // 0: not verified, 1: verified
        
        // Account type
        type: { type: String, enum: ['user', 'admin'], default: 'user' },
        role: { type: Schema.Types.ObjectId, ref: "Role" },
        
        // Authentication
        token: { type: String, default: null },
        active_code: { type: String, default: null },
        forgot_password_code: { type: String, default: null },
        
        // Social login
        provider: {
            google: { type: String, default: null },
            facebook: { type: String, default: null }
        },
        
        // Settings
        language: { type: String, default: 'en' },
        timezone: { type: String, default: 'UTC' }
    },
    {
        timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
        toJSON: { 
            virtuals: true,
            transform: function(doc, ret) {
                delete ret.password;
                delete ret.active_code;
                delete ret.forgot_password_code;
                delete ret.token;
                return ret;
            }
        },
        toObject: { virtuals: true },
    }
);

// Virtual for avatar URL
userSchema.virtual("avatar").get(function () {
    if (this.avatar_url) {
        // If it's already a full URL, return as is
        if (this.avatar_url.startsWith('http')) {
            return this.avatar_url;
        }
        // Otherwise, construct full URL
        return `${process.env.BASE_URL || 'http://localhost:3000'}/uploads/${this.avatar_url}`;
    }
    return null;
});

// Pre-save hook to hash password
userSchema.pre("save", async function (next) {
    if (this.isModified("password")) {
        this.password = await bcrypt.hash(this.password, 12);
    }
    next();
});

// Instance method to generate auth token
userSchema.methods.generateAuthToken = async function () {
    const user = this;
    const payload = {
        sub: user._id,
        email: user.email,
        type: user.type,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24 hours
    };
    
    const token = jwt.sign(payload, process.env.JWT_SECRET || 'fallback-secret');
    
    // Update user token in database
    await this.constructor.updateOne(
        { _id: user._id },
        { $set: { token: token } }
    );
    
    return token;
};

// Instance method to generate verification code
userSchema.methods.generateVerificationCode = async function () {
    const user = this;
    const code = randomstring.generate({ length: 6, charset: "numeric" });
    const hashedCode = await bcrypt.hash(code, 10);
    
    const token = jwt.sign(
        { 
            id: user._id, 
            code: code,
            type: 'email_verification'
        }, 
        process.env.JWT_SECRET || 'fallback-secret',
        { expiresIn: '1h' }
    );
    
    user.active_code = hashedCode;
    await user.save();
    
    return { token, code };
};

// Instance method to generate password reset token
userSchema.methods.generatePasswordResetToken = async function () {
    const user = this;
    const code = randomstring.generate({ length: 8, charset: "alphanumeric" });
    const hashedCode = await bcrypt.hash(code, 10);
    
    const token = jwt.sign(
        { 
            id: user._id, 
            code: code,
            type: 'password_reset'
        }, 
        process.env.JWT_SECRET || 'fallback-secret',
        { expiresIn: '1h' }
    );
    
    user.forgot_password_code = hashedCode;
    await user.save();
    
    return { token, code };
};

// Instance method to verify password
userSchema.methods.verifyPassword = async function (password) {
    return await bcrypt.compare(password, this.password);
};

// Static method to find by email
userSchema.statics.findByEmail = function (email) {
    return this.findOne({ email: email.toLowerCase() });
};

// Plugin
userSchema.plugin(mongoosePaginate);

const User = mongoose.model("User", userSchema);

module.exports = User;