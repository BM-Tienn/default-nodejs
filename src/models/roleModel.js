const mongoose = require("mongoose");
const mongoosePaginate = require("mongoose-paginate-v2");
const Schema = mongoose.Schema;

const roleSchema = new Schema(
    {
        name: { type: String, required: true },
        slug: { type: String, required: true, unique: true },
        description: { type: String, default: "" },
        permissions: {
            users: {
                create: { type: Boolean, default: false },
                read: { type: Boolean, default: false },
                update: { type: Boolean, default: false },
                delete: { type: Boolean, default: false }
            },
            media: {
                create: { type: Boolean, default: false },
                read: { type: Boolean, default: false },
                update: { type: Boolean, default: false },
                delete: { type: Boolean, default: false }
            }
        }
    },
    {
        timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    }
);

roleSchema.plugin(mongoosePaginate);

const Role = mongoose.model("Role", roleSchema);

module.exports = Role;