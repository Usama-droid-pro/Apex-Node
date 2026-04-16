import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface ISaasCluster extends Document {
    title: string;
    description: string;
    category: Types.ObjectId;
    tags: Types.ObjectId[];
    postIds: Types.ObjectId[];
    totalPosts: number;
    avgSaasScore: number;
    avgPainLevel: number;
    embedding: number[];
    createdAt: Date;
    updatedAt: Date;
}

const SaasClusterSchema = new Schema<ISaasCluster>(
    {
        title: { type: String, required: true },
        description: { type: String, default: '' },
        category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
        tags: [{ type: Schema.Types.ObjectId, ref: 'Tag' }],
        postIds: { type: [Schema.Types.ObjectId], ref: 'SaasPost', default: [] },
        totalPosts: { type: Number, default: 0 },
        avgSaasScore: { type: Number, default: 0, min: 0, max: 10 },
        avgPainLevel: { type: Number, default: 0, min: 0, max: 10 },
        embedding: { type: [Number], default: [] },
    },
    { timestamps: true }
);

SaasClusterSchema.index({ category: 1 });
SaasClusterSchema.index({ tags: 1 });
SaasClusterSchema.index({ avgSaasScore: -1 });
SaasClusterSchema.index({ embedding: 1 });

export const SaasCluster: Model<ISaasCluster> = mongoose.models.SaasCluster || mongoose.model<ISaasCluster>('SaasCluster', SaasClusterSchema);
