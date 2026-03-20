/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose, { Schema, Document, Model, Types } from 'mongoose';

/**
 * Role Document Interface
 */
export interface RoleDocument extends Document {
    name: string;
    description?: string;
    permissions: Types.ObjectId[];
    isDefault: boolean;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Role Model Interface
 */
export interface RoleModel extends Model<RoleDocument> {
    findByName(name: string): Promise<RoleDocument | null>;
    getDefaultRole(): Promise<RoleDocument | null>;
}

/**
 * Role Schema
 */
const roleSchema = new Schema(
    {
        name: {
            type: String,
            required: [true, 'Role name is required'],
            unique: true,
            trim: true,
            lowercase: true,
        },
        description: {
            type: String,
            trim: true,
        },
        permissions: [{
            type: Schema.Types.ObjectId,
            ref: 'Permission',
        }],
        isDefault: {
            type: Boolean,
            default: false,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
        toJSON: {
            virtuals: true,
            transform: (_doc: any, ret: any) => {
                ret.id = ret._id?.toString();
                delete ret._id;
                delete ret.__v;
                return ret;
            },
        },
        toObject: {
            virtuals: true,
        },
    }
);

/**
 * Indexes
 */
roleSchema.index({ name: 1 }, { unique: true });
roleSchema.index({ isDefault: 1 });

/**
 * Static Methods
 */
roleSchema.statics.findByName = async function (name: string): Promise<RoleDocument | null> {
    return this.findOne({ name: name.toLowerCase() }).populate('permissions');
};

roleSchema.statics.getDefaultRole = async function (): Promise<RoleDocument | null> {
    return this.findOne({ isDefault: true, isActive: true });
};

/**
 * Pre-save middleware to ensure only one default role
 */
roleSchema.pre('save', async function (next) {
    if (this.isDefault && this.isModified('isDefault')) {
        const RoleModel = mongoose.model<RoleDocument>('Role');
        await RoleModel.updateMany(
            { _id: { $ne: this._id }, isDefault: true },
            { isDefault: false }
        );
    }
    next();
});

/**
 * Role Model
 */
export const Role = mongoose.model<RoleDocument, RoleModel>('Role', roleSchema);
export default Role;
