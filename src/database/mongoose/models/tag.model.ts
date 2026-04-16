import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ITag extends Document {
    name: string;
    slug: string;
    embedding: number[];
    createdAt: Date;
    updatedAt: Date;
}

const TagSchema = new Schema<ITag>(
    {
        name: { type: String, required: true, unique: true, trim: true },
        slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
        embedding: { type: [Number], default: [] },
    },
    { timestamps: true }
);

TagSchema.index({ embedding: 1 });

export const Tag: Model<ITag> = mongoose.models.Tag || mongoose.model<ITag>('Tag', TagSchema);
