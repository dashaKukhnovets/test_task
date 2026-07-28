import { Injectable } from '@nestjs/common';
import { Filter, Document, BulkWriteResult } from 'mongodb';
import { MongoService } from '@screening-platform/shared-database';
import { Character } from '@screening-platform/shared-interfaces';

@Injectable()
export class CharactersRepository {
  constructor(private readonly mongo: MongoService) {}

  private collection() {
    return this.mongo.collection<Character>('characters');
  }

  private errorsCollection() {
    return this.mongo.collection('import_errors');
  }

  async ensureIndexes(): Promise<void> {
    const collection = this.collection();
    await collection.createIndex({ id: 1 }, { unique: true });
    await collection.createIndex({ name: 1 });
    await collection.createIndex({ status: 1 });
    await collection.createIndex({ species: 1 });
    await collection.createIndex({ gender: 1 });
  }

  async count(): Promise<number> {
    return this.collection().countDocuments();
  }

  async findPage(
    filter: Filter<Document>,
    offset: number,
    limit: number,
  ): Promise<{ items: Character[]; total: number }> {
    const collection = this.collection();
    const [items, total] = await Promise.all([
      collection.find(filter).skip(offset).limit(limit).toArray(),
      collection.countDocuments(filter),
    ]);
    return { items, total };
  }

  async bulkUpsert(characters: Character[]): Promise<BulkWriteResult> {
    const ops = characters.map((char) => ({
      updateOne: {
        filter: { id: char.id },
        update: { $set: char },
        upsert: true,
      },
    }));
    return this.collection().bulkWrite(ops, { ordered: false });
  }

  async recordImportError(batch: number, error: unknown): Promise<void> {
    await this.errorsCollection().insertOne({
      batch,
      error: String(error),
      timestamp: Date.now(),
    });
  }
}
