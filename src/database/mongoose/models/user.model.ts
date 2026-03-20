/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose, { Schema, Document, Model } from 'mongoose';
import { IUser } from '@/common/types';

/**
 * User Document Interface (extends Mongoose Document)
 */
export interface UserDocument extends Omit<IUser, 'id'>, Document {
    emailVerificationToken?: string;
    emailVerificationExpires?: Date;
    passwordResetToken?: string;
    passwordResetExpires?: Date;
    fullName?: string;
    comparePassword(candidatePassword: string): Promise<boolean>;
}

/**
 * User Model Interface (for statics)
 */
export interface UserModel extends Model<UserDocument> {
    findByEmail(email: string): Promise<UserDocument | null>;
    findByVerificationToken(token: string): Promise<UserDocument | null>;
}

/**
 * User Schema
 */
const userSchema = new Schema<UserDocument>(
    {
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        password: {
            type: String,
            minlength: [8, 'Password must be at least 8 characters'],
            select: false,
        },
        firstName: {
            type: String,
            trim: true,
            maxlength: [50, 'First name cannot exceed 50 characters'],
        },
        lastName: {
            type: String,
            trim: true,
            maxlength: [50, 'Last name cannot exceed 50 characters'],
        },
        isEmailVerified: {
            type: Boolean,
            default: false,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        roles: [{
            type: Schema.Types.ObjectId,
            ref: 'Role',
        }],
        oauthProvider: {
            type: String,
            enum: ['google', 'facebook', 'github', null],
        },
        oauthId: {
            type: String,
            sparse: true,
        },
        lastLoginAt: {
            type: Date,
        },
        emailVerificationToken: {
            type: String,
            select: false,
        },
        emailVerificationExpires: {
            type: Date,
            select: false,
        },
        passwordResetToken: {
            type: String,
            select: false,
        },
        passwordResetExpires: {
            type: Date,
            select: false,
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
                delete ret.password;
                delete ret.emailVerificationToken;
                delete ret.emailVerificationExpires;
                delete ret.passwordResetToken;
                delete ret.passwordResetExpires;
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
userSchema.index({ email: 1 });
userSchema.index({ oauthProvider: 1, oauthId: 1 }, { sparse: true });
userSchema.index({ emailVerificationToken: 1 }, { sparse: true });
userSchema.index({ passwordResetToken: 1 }, { sparse: true });

/**
 * Virtual for full name
 */
userSchema.virtual('fullName').get(function (this: any) {
    if (this.firstName && this.lastName) {
        return `${this.firstName} ${this.lastName}`;
    }
    return this.firstName || this.lastName || '';
});

/**
 * Static Methods
 */
userSchema.statics.findByEmail = async function (email: string): Promise<UserDocument | null> {
    return this.findOne({ email: email.toLowerCase() });
};

userSchema.statics.findByVerificationToken = async function (token: string): Promise<UserDocument | null> {
    return this.findOne({
        emailVerificationToken: token,
        emailVerificationExpires: { $gt: new Date() },
    });
};

/**
 * Instance Methods
 */
userSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
    const bcrypt = await import('bcryptjs');
    return bcrypt.compare(candidatePassword, this.password);
};

/**
 * User Model
 */
export const User = mongoose.model<UserDocument, UserModel>('User', userSchema);
export default User;
