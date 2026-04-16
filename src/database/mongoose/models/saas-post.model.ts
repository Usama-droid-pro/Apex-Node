import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export type Stage1Decision = 'YES' | 'MAYBE' | 'NO';
export type UserType = 'developer' | 'freelancer' | 'business' | 'student' | 'consumer' | 'unknown';
export type PostStatus = 'raw' | 'processed' | 'rejected' | 'archived';

export interface ISaasPost extends Document {
    source: {
        platform: string;
        origin: string;
        externalId?: string;
        url: string;
        author: string;
        createdAt: Date;
        fetchedAt: Date;
    };
    content: {
        title: string;
        body: string;
        fullText: string;
    };
    stage1: {

        decision: Stage1Decision;
        confidence: number;
        reasonSignals: string[];
        processedAt: Date;
    };
    analysis: {
        problemDescription: string;
        hasProblem: boolean;
        painLevel: number;
        isRepeated: boolean;
        repetitionEvidence: string;
        hasWorkaround: boolean;
        workaround: string;
        userType: UserType;
        isSoftwareSolvable: boolean;
        saasPotentialScore: number;
        confidence: number;
        insightSummary: string;
        solutionDirection: string;
        marketAnalysis?: {
            gap: string;
            competitors: string[];
            positioning: string;
        };
        processedAt: Date;
    };
    classification: {
        category: {
            primary: Types.ObjectId;
            secondary: Types.ObjectId[];
        };
        tags: Types.ObjectId[];
    };
    embeddings: {
        textVector: number[];
        categoryVector: number[];
    };
    scoring: {
        finalScore: number;
        rank: number;
        signals: {
            keywordScore: number;
            engagementScore: number;
            aiScore: number;
        };
    };
    engagement: {
        upvotes: number;
        comments: number;
        ratio: number;
    };
    meta: {
        status: PostStatus;
        pipelineVersion: string;
        processingAttempts: number;
        isDuplicate: boolean;
        duplicateOf: Types.ObjectId | null;
    };
    _stage2Temp?: {
        primaryCategory?: string;
        secondaryCategories?: string[];
        tags?: string[];
    };
    display: {
        shortTitle: string;
        previewText: string;
        highlightTags: string[];
    };
    createdAt: Date;
    updatedAt: Date;
}

const SaasPostSchema = new Schema<ISaasPost>(
    {
        source: {
            platform: { type: String, required: true },
            origin: { type: String, required: true },
            externalId: { type: String },
            url: { type: String, required: true },
            author: { type: String, default: '' },
            createdAt: { type: Date, required: true },
            fetchedAt: { type: Date, default: Date.now },
        },
        content: {
            title: { type: String, required: true },
            body: { type: String, default: '' },
            fullText: { type: String, required: true },
        },
        stage1: {
            decision: { type: String, enum: ['YES', 'MAYBE', 'NO'] },
            confidence: { type: Number, default: 0 },
            reasonSignals: { type: [String], default: [] },
            processedAt: { type: Date },
        },
        analysis: {
            problemDescription: { type: String, default: '' },
            hasProblem: { type: Boolean, default: false },
            painLevel: { type: Number, default: 0, min: 0, max: 10 },
            isRepeated: { type: Boolean, default: false },
            repetitionEvidence: { type: String, default: '' },
            hasWorkaround: { type: Boolean, default: false },
            workaround: { type: String, default: '' },
            userType: { type: String, enum: ['developer', 'freelancer', 'business', 'student', 'consumer', 'unknown'], default: 'unknown' },
            isSoftwareSolvable: { type: Boolean, default: false },
            saasPotentialScore: { type: Number, default: 0, min: 0, max: 10 },
            confidence: { type: Number, default: 0, min: 0, max: 1 },
            insightSummary: { type: String, default: '' },
            solutionDirection: { type: String, default: '' },
            marketAnalysis: {
                gap: { type: String, default: '' },
                competitors: { type: [String], default: [] },
                positioning: { type: String, default: '' },
            },
            processedAt: { type: Date },
        },
        classification: {
            category: {
                primary: { type: Schema.Types.ObjectId, ref: 'Category' },
                secondary: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
            },
            tags: [{ type: Schema.Types.ObjectId, ref: 'Tag' }],
        },
        embeddings: {
            textVector: { type: [Number], default: [] },
            categoryVector: { type: [Number], default: [] },
        },
        scoring: {
            finalScore: { type: Number, default: 0 },
            rank: { type: Number, default: 0 },
            signals: {
                keywordScore: { type: Number, default: 0 },
                engagementScore: { type: Number, default: 0 },
                aiScore: { type: Number, default: 0 },
            },
        },
        engagement: {
            upvotes: { type: Number, default: 0 },
            comments: { type: Number, default: 0 },
            ratio: { type: Number, default: 0 },
        },
        meta: {
            status: { type: String, enum: ['raw', 'processed', 'rejected', 'archived'], default: 'raw' },
            pipelineVersion: { type: String, default: '1.0.0' },
            processingAttempts: { type: Number, default: 0 },
            isDuplicate: { type: Boolean, default: false },
            duplicateOf: { type: Schema.Types.ObjectId, default: null },
        },
        _stage2Temp: {
            primaryCategory: { type: String },
            secondaryCategories: { type: [String] },
            tags: { type: [String] },
        },
        display: {
            shortTitle: { type: String, default: '' },
            previewText: { type: String, default: '' },
            highlightTags: { type: [String], default: [] },
        },
    },
    { timestamps: true }
);

SaasPostSchema.index({ 'source.externalId': 1 }, { unique: true, sparse: true });
SaasPostSchema.index({ 'meta.status': 1 });
SaasPostSchema.index({ 'scoring.finalScore': -1 });
SaasPostSchema.index({ 'analysis.saasPotentialScore': -1 });
SaasPostSchema.index({ 'source.origin': 1, 'source.createdAt': -1 });
SaasPostSchema.index({ 'embeddings.textVector': 1 });
SaasPostSchema.index({ 'classification.category.primary': 1 });
SaasPostSchema.index({ 'classification.tags': 1 });

export const SaasPost: Model<ISaasPost> = mongoose.models.SaasPost || mongoose.model<ISaasPost>('SaasPost', SaasPostSchema);
