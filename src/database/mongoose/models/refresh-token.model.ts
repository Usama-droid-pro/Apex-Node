/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose, { Schema, Document, Model, Types } from 'mongoose';

/**
 * Refresh Token Document Interface
 */
export interface RefreshTokenDocument extends Document {
    token: string;
    userId: Types.ObjectId;
    expiresAt: Date;
    isRevoked: boolean;
    userAgent?: string;
    ipAddress?: string;
    createdAt: Date;
    updatedAt: Date;
    isExpired: boolean;
    isValid: boolean;
}

/**
 * Refresh Token Model Interface
 */
export interface RefreshTokenModel extends Model<RefreshTokenDocument> {
    findByToken(token: string): Promise<RefreshTokenDocument | null>;
    revokeAllUserTokens(userId: string): Promise<void>;
    cleanupExpired(): Promise<number>;
}

/**
 * Refresh Token Schema
 */
const refreshTokenSchema = new Schema(
    {
        token: {
            type: String,
            required: [true, 'Token is required'],
            unique: true,
            index: true,
        },
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'User ID is required'],
            index: true,
        },
        expiresAt: {
            type: Date,
            required: [true, 'Expiration date is required'],
            index: true,
        },
        isRevoked: {
            type: Boolean,
            default: false,
        },
        userAgent: {
            type: String,
        },
        ipAddress: {
            type: String,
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
                delete ret.token;
                return ret;
            },
        },
        toObject: {
            virtuals: true,
        },
    }
);

/**
 * TTL Index for automatic cleanup
 */
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

/**
 * Virtuals
 */
refreshTokenSchema.virtual('isExpired').get(function (this: any) {
    return this.expiresAt < new Date();
});

refreshTokenSchema.virtual('isValid').get(function (this: any) {
    return !this.isRevoked && this.expiresAt > new Date();
});

/**
 * Static Methods
 */
refreshTokenSchema.statics.findByToken = async function (token: string): Promise<RefreshTokenDocument | null> {
    return this.findOne({
        token,
        isRevoked: false,
        expiresAt: { $gt: new Date() },
    });
};

refreshTokenSchema.statics.revokeAllUserTokens = async function (userId: string): Promise<void> {
    await this.updateMany({ userId }, { isRevoked: true });
};

refreshTokenSchema.statics.cleanupExpired = async function (): Promise<number> {
    const result = await this.deleteMany({
        $or: [
            { expiresAt: { $lt: new Date() } },
            { isRevoked: true },
        ],
    });
    return result.deletedCount || 0;
};

/**
 * Refresh Token Model
 */
export const RefreshToken = mongoose.model<RefreshTokenDocument, RefreshTokenModel>('RefreshToken', refreshTokenSchema);
export default RefreshToken;
