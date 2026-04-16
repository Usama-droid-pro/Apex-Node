import { Document, Schema, model } from 'mongoose';

export interface IFetchState extends Document {
    source: string;         // e.g. 'reddit'
    lastFetchedAt: Date;    // timestamp of last successful run
    lastFetchMonth: number; // 1-12
    lastFetchYear: number;  // e.g. 2025
}

const FetchStateSchema = new Schema<IFetchState>(
    {
        source: { type: String, required: true, unique: true },
        lastFetchedAt: { type: Date, required: true },
        lastFetchMonth: { type: Number, required: true },
        lastFetchYear: { type: Number, required: true },
    },
    { timestamps: true },
);

export const FetchState = model<IFetchState>('FetchState', FetchStateSchema);
