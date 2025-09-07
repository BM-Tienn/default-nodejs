const mongoose = require("mongoose");
const mongoosePaginate = require("mongoose-paginate-v2");
const Schema = mongoose.Schema;

const mediaSchema = new Schema(
    {
        filename: { type: String, required: true },
        originalname: { type: String, required: true },
        mimetype: { type: String, required: true },
        size: { type: Number, required: true },
        path: { type: String, required: true }, // Local path or S3 URL
        url: { type: String }, // Public URL
        
        // Metadata
        title: { type: String, default: "" },
        description: { type: String, default: "" },
        alt_text: { type: String, default: "" },
        
        // Image specific
        width: { type: Number },
        height: { type: Number },
        
        // Ownership
        user: { type: Schema.Types.ObjectId, ref: "User", required: true },
        
        // Organization
        tags: [{ type: String }],
        category: { type: String, default: 'uncategorized' },
        
        // Status
        status: { 
            type: String, 
            enum: ['processing', 'ready', 'error'], 
            default: 'ready' 
        },
        
        // Storage info
        storage_type: { 
            type: String, 
            enum: ['local', 's3', 'google_drive'], 
            default: 'local' 
        },
        s3_bucket: { type: String },
        s3_key: { type: String },
        
        // Google Drive specific
        drive_file_id: { type: String },
        drive_folder_id: { type: String }
    },
    {
        timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    }
);

// Virtual for full URL
mediaSchema.virtual("full_url").get(function () {
    if (this.url) {
        return this.url;
    }
    
    if (this.storage_type === 's3') {
        return this.path; // S3 URLs are already full URLs
    }
    
    if (this.storage_type === 'google_drive') {
        return this.path; // Google Drive URLs are already full URLs
    }
    
    // Local files
    const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
    return `${baseUrl}/${this.path}`;
});

// Index for better query performance
mediaSchema.index({ user: 1, created_at: -1 });
mediaSchema.index({ mimetype: 1 });
mediaSchema.index({ tags: 1 });
mediaSchema.index({ category: 1 });

mediaSchema.plugin(mongoosePaginate);

const Media = mongoose.model("Media", mediaSchema);

module.exports = Media;