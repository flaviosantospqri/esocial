import { Injectable } from '@nestjs/common';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ESocialDatabase } from '../contracts/esocial.types';
import { createSeedDatabase } from '../mocks/seed-data';

@Injectable()
export class ESocialEventRepository {
  private readonly storagePath = join(process.cwd(), '.data', 'esocial-db.json');

  readDatabase(): ESocialDatabase {
    this.ensureStorage();
    const parsed = JSON.parse(readFileSync(this.storagePath, 'utf-8')) as Partial<ESocialDatabase>;

    if (parsed.schemaVersion !== 3) {
      const reseeded = createSeedDatabase();
      this.saveDatabase(reseeded);
      return reseeded;
    }

    return parsed as ESocialDatabase;
  }

  saveDatabase(database: ESocialDatabase): void {
    this.ensureFolder();
    writeFileSync(this.storagePath, JSON.stringify(database, null, 2), 'utf-8');
  }

  private ensureStorage() {
    this.ensureFolder();

    if (!existsSync(this.storagePath)) {
      writeFileSync(this.storagePath, JSON.stringify(createSeedDatabase(), null, 2), 'utf-8');
    }
  }

  private ensureFolder() {
    const folderPath = dirname(this.storagePath);

    if (!existsSync(folderPath)) {
      mkdirSync(folderPath, { recursive: true });
    }
  }
}
