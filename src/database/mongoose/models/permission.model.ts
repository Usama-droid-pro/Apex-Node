/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose, { Schema, Document, Model } from 'mongoose';

/**
 * Permission Document Interface
 */
export interface PermissionDocument extends Document {
    name: string;
    description?: string;
    resource: string;
    action: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Permission Model Interface
 */
export interface PermissionModel extends Model<PermissionDocument> {
    findByName(name: string): Promise<PermissionDocument | null>;
}

/**
 * Permission Schema
 */
const permissionSchema = new Schema(
    {
        name: {
            type: String,
            required: [true, 'Permission name is required'],
            unique: true,
            trim: true,
            lowercase: true,
        },
        description: {
            type: String,
            trim: true,
        },
        resource: {
            type: String,
            required: [true, 'Resource is required'],
            trim: true,
            lowercase: true,
        },
        action: {
            type: String,
            required: [true, 'Action is required'],
            trim: true,
            lowercase: true,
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
permissionSchema.index({ name: 1 }, { unique: true });
permissionSchema.index({ resource: 1, action: 1 }, { unique: true });

/**
 * Static Methods
 */
permissionSchema.statics.findByName = async function (name: string): Promise<PermissionDocument | null> {
    return this.findOne({ name: name.toLowerCase() });
};

/**
 * Permission Model
 */
export const Permission = mongoose.model<PermissionDocument, PermissionModel>('Permission', permissionSchema);
export default Permission;
