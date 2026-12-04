import fs from 'node:fs';
import path from 'node:path';
import { FirestoreRecordStore, StorageError, firestoreConfigured } from './recordStore.js';
import type { HealthCheckStandardItem } from '../src/data/healthCheckStandards.js';

const DATA_DIR = path.join(process.cwd(), 'data');
const STANDARDS_FILE = path.join(DATA_DIR, 'health-check-standards.json');
const PROVIDERS_FILE = path.join(DATA_DIR, 'healthcare-providers.json');

function readLocalJsonArray<T>(filePath: string): T[] | null {
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      if (Array.isArray(parsed)) return parsed as T[];
    }
  } catch (err) {
    console.warn(`Could not read ${path.basename(filePath)}:`, err);
  }
  return null;
}

function writeLocalJsonArray<T>(filePath: string, items: T[]): void {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(items, null, 2), 'utf-8');
  } catch (err: any) {
    if (err?.code !== 'EROFS' && err?.code !== 'EACCES') {
      console.warn(`Could not write ${path.basename(filePath)}:`, err);
    }
  }
}

export class HealthStandardsStore {
  private standardsFs = new FirestoreRecordStore('hrm_health_standards', (v) => v);
  private providersFs = new FirestoreRecordStore('hrm_healthcare_providers', (v) => v);
  private memStandards: HealthCheckStandardItem[] | null = null;
  private memProviders: any[] | null = null;

  invalidateMemory() {
    this.memStandards = null;
    this.memProviders = null;
  }

  async loadStandards(
    fallback: HealthCheckStandardItem[]
  ): Promise<{ provider: 'firestore' | 'local'; items: HealthCheckStandardItem[]; persisted: boolean }> {
    if (firestoreConfigured()) {
      try {
        const doc = await this.standardsFs.get('default');
        if (Array.isArray(doc.record?.items)) {
          this.memStandards = doc.record.items as HealthCheckStandardItem[];
          return { provider: 'firestore', items: this.memStandards, persisted: true };
        }
      } catch (e) {
        if (!(e instanceof StorageError && e.status === 404)) {
          console.warn('Firestore loadStandards fallback:', e);
        }
      }
      const local = readLocalJsonArray<HealthCheckStandardItem>(STANDARDS_FILE);
      if (local) {
        this.memStandards = local;
        return { provider: 'firestore', items: local, persisted: true };
      }
      return {
        provider: 'firestore',
        items: JSON.parse(JSON.stringify(fallback)),
        persisted: false,
      };
    }

    if (this.memStandards) {
      return { provider: 'local', items: this.memStandards, persisted: true };
    }
    const local = readLocalJsonArray<HealthCheckStandardItem>(STANDARDS_FILE);
    if (local) {
      this.memStandards = local;
      return { provider: 'local', items: local, persisted: true };
    }
    this.memStandards = JSON.parse(JSON.stringify(fallback));
    return { provider: 'local', items: this.memStandards!, persisted: false };
  }

  async saveStandards(
    items: HealthCheckStandardItem[]
  ): Promise<{ provider: 'firestore' | 'local'; items: HealthCheckStandardItem[]; updatedAt: string }> {
    const cleanItems = Array.isArray(items) ? items : [];
    const updatedAt = new Date().toISOString();
    this.memStandards = cleanItems;
    writeLocalJsonArray(STANDARDS_FILE, cleanItems);

    if (!firestoreConfigured()) {
      return { provider: 'local', items: cleanItems, updatedAt };
    }

    const record = { id: 'default', items: cleanItems, updatedAt };
    try {
      const existing = await this.standardsFs.get('default');
      await this.standardsFs.update('default', record, existing.version);
    } catch (e) {
      if (e instanceof StorageError && e.status === 404) {
        await this.standardsFs.create([record]);
      } else {
        throw e;
      }
    }
    return { provider: 'firestore', items: cleanItems, updatedAt };
  }

  async loadProviders(): Promise<{ provider: 'firestore' | 'local'; items: any[] | null; persisted: boolean }> {
    if (firestoreConfigured()) {
      try {
        const doc = await this.providersFs.get('default');
        if (Array.isArray(doc.record?.items)) {
          this.memProviders = doc.record.items;
          return { provider: 'firestore', items: this.memProviders, persisted: true };
        }
      } catch (e) {
        if (!(e instanceof StorageError && e.status === 404)) {
          console.warn('Firestore loadProviders fallback:', e);
        }
      }
      const local = readLocalJsonArray<any>(PROVIDERS_FILE);
      if (local) {
        this.memProviders = local;
        return { provider: 'firestore', items: local, persisted: true };
      }
      return { provider: 'firestore', items: null, persisted: false };
    }

    if (this.memProviders) {
      return { provider: 'local', items: this.memProviders, persisted: true };
    }
    const local = readLocalJsonArray<any>(PROVIDERS_FILE);
    if (local) {
      this.memProviders = local;
      return { provider: 'local', items: local, persisted: true };
    }
    return { provider: 'local', items: null, persisted: false };
  }

  async saveProviders(
    items: any[]
  ): Promise<{ provider: 'firestore' | 'local'; items: any[]; updatedAt: string }> {
    const cleanItems = Array.isArray(items) ? items : [];
    const updatedAt = new Date().toISOString();
    this.memProviders = cleanItems;
    writeLocalJsonArray(PROVIDERS_FILE, cleanItems);

    if (!firestoreConfigured()) {
      return { provider: 'local', items: cleanItems, updatedAt };
    }

    const record = { id: 'default', items: cleanItems, updatedAt };
    try {
      const existing = await this.providersFs.get('default');
      await this.providersFs.update('default', record, existing.version);
    } catch (e) {
      if (e instanceof StorageError && e.status === 404) {
        await this.providersFs.create([record]);
      } else {
        throw e;
      }
    }
    return { provider: 'firestore', items: cleanItems, updatedAt };
  }
}

export const healthStandardsStore = new HealthStandardsStore();
