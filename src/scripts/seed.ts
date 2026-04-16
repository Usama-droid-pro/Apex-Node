import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';
import { config } from '@/config';
import { Category } from '@/database/mongoose/models/category.model';
import { Tag } from '@/database/mongoose/models/tag.model';
import { log } from '@/logger';
import { generateEmbedding } from '@/engines/reddit-engine/services/deepseek.client';

const toSlug = (name: string): string =>
    name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const getEmbedding = async (text: string): Promise<number[]> => {
    try {
        const embedding = await generateEmbedding(text);
        return embedding;
    } catch (error) {
        log.error(`Failed to get embedding for "${text}"`, { error: (error as Error).message });
        return [];
    }
};

const seedCategories = async (): Promise<void> => {
    const filePath = path.join(process.cwd(), 'src/data/categories.json');
    const names: string[] = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

    log.info(`Seeding ${names.length} categories...`);
    const ops = [];

    for (const name of names) {
        const slug = toSlug(name);
        const embedding = await getEmbedding(name);
        log.info(`  ✓ Embedded: ${name} (${embedding.length} dims)`);

        ops.push({
            updateOne: {
                filter: { slug },
                update: { $set: { name, slug, embedding } },
                upsert: true,
            },
        });

        await new Promise(resolve => setTimeout(resolve, 200));
    }

    if (ops.length > 0) {
        const result = await Category.bulkWrite(ops);
        log.info(`Categories seeded — upserted: ${result.upsertedCount}, updated: ${result.modifiedCount}`);
    }
};

const seedTags = async (): Promise<void> => {
    const filePath = path.join(process.cwd(), 'src/data/tags.json');
    const names: string[] = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

    log.info(`Seeding ${names.length} tags...`);
    const ops = [];

    for (const name of names) {
        const slug = toSlug(name);
        const embedding = await getEmbedding(name);
        log.info(`  ✓ Embedded: ${name} (${embedding.length} dims)`);

        ops.push({
            updateOne: {
                filter: { slug },
                update: { $set: { name, slug, embedding } },
                upsert: true,
            },
        });

        await new Promise(resolve => setTimeout(resolve, 200));
    }

    if (ops.length > 0) {
        const result = await Tag.bulkWrite(ops);
        log.info(`Tags seeded — upserted: ${result.upsertedCount}, updated: ${result.modifiedCount}`);
    }
};

const run = async (): Promise<void> => {
    try {
        await mongoose.connect(config.database.mongodb.uri);
        log.info('✅ Connected to MongoDB');

        await seedCategories();
        await seedTags();

        log.info('🎉 Seeding complete with Ollama Embeddings (bge-m3)');
    } catch (error) {
        log.error('❌ Seeding failed', { error: (error as Error).message });
        process.exit(1);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
};

run();
