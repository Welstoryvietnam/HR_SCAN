import fs from 'node:fs';
import path from 'node:path';
import { FirestoreRecordStore, StorageError, firestoreConfigured } from './recordStore.js';
import type { KhoiNode } from '../src/types.js';

const DATA_DIR = path.join(process.cwd(), 'data');
const ORG_HIERARCHY_FILE = path.join(DATA_DIR, 'organization-hierarchy.json');

function readLocalOrgFile(): KhoiNode[] | null {
  try {
    if (fs.existsSync(ORG_HIERARCHY_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ORG_HIERARCHY_FILE, 'utf-8'));
      if (Array.isArray(parsed) && parsed.length > 0) return parsed as KhoiNode[];
    }
  } catch (err) {
    console.warn('Could not read organization-hierarchy.json:', err);
  }
  return null;
}

function writeLocalOrgFile(items: KhoiNode[]): void {
  try {
    fs.mkdirSync(path.dirname(ORG_HIERARCHY_FILE), { recursive: true });
    fs.writeFileSync(ORG_HIERARCHY_FILE, JSON.stringify(items, null, 2), 'utf-8');
  } catch (err: any) {
    if (err?.code !== 'EROFS' && err?.code !== 'EACCES') {
      console.warn('Could not write organization-hierarchy.json:', err);
    }
  }
}

export class OrganizationStore {
  private orgFs = new FirestoreRecordStore('hrm_organization_hierarchy', (v) => v);
  private memOrg: KhoiNode[] | null = null;

  async loadHierarchy(
    fallback: KhoiNode[]
  ): Promise<{ provider: 'firestore' | 'local'; items: KhoiNode[]; persisted: boolean }> {
    if (firestoreConfigured()) {
      try {
        const doc = await this.orgFs.get('default');
        if (Array.isArray(doc.record?.items) && doc.record.items.length > 0) {
          this.memOrg = doc.record.items as KhoiNode[];
          return { provider: 'firestore', items: this.memOrg, persisted: true };
        }
      } catch (e) {
        if (!(e instanceof StorageError && e.status === 404)) {
          console.warn('Firestore loadHierarchy fallback:', e);
        }
      }
      const local = readLocalOrgFile();
      if (local) {
        this.memOrg = local;
        return { provider: 'firestore', items: local, persisted: true };
      }
      return {
        provider: 'firestore',
        items: JSON.parse(JSON.stringify(fallback)),
        persisted: false,
      };
    }

    if (this.memOrg) {
      return { provider: 'local', items: this.memOrg, persisted: true };
    }
    const local = readLocalOrgFile();
    if (local) {
      this.memOrg = local;
      return { provider: 'local', items: local, persisted: true };
    }
    this.memOrg = JSON.parse(JSON.stringify(fallback));
    return { provider: 'local', items: this.memOrg!, persisted: false };
  }

  async saveHierarchy(
    items: KhoiNode[]
  ): Promise<{ provider: 'firestore' | 'local'; items: KhoiNode[]; updatedAt: string }> {
    const cleanItems = Array.isArray(items) ? items : [];
    const updatedAt = new Date().toISOString();
    this.memOrg = cleanItems;
    writeLocalOrgFile(cleanItems);

    if (!firestoreConfigured()) {
      return { provider: 'local', items: cleanItems, updatedAt };
    }

    const record = { id: 'default', items: cleanItems, updatedAt };
    try {
      const existing = await this.orgFs.get('default');
      await this.orgFs.update('default', record, existing.version);
    } catch (e) {
      if (e instanceof StorageError && e.status === 404) {
        await this.orgFs.create([record]);
      } else {
        throw e;
      }
    }
    return { provider: 'firestore', items: cleanItems, updatedAt };
  }
}

export const organizationStore = new OrganizationStore();
