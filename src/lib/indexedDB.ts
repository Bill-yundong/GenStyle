import { openDB, IDBPDatabase } from 'idb';
import type { DesignPreset } from '@/types';
import { v4 as uuidv4 } from 'uuid';

const DB_NAME = 'genstyle_db';
const DB_VERSION = 1;
const PRESETS_STORE = 'presets';
const SYNC_QUEUE_STORE = 'sync_queue';
const SETTINGS_STORE = 'settings';

export interface SyncRecord {
  id: string;
  presetId: string;
  action: 'create' | 'update' | 'delete';
  timestamp: number;
  data?: DesignPreset;
  synced: boolean;
  retryCount: number;
}

export interface SyncResult {
  success: boolean;
  synced: number;
  failed: number;
  errors: string[];
}

export interface DatabaseStats {
  totalPresets: number;
  pendingSync: number;
  lastSyncTime: number | null;
  databaseSize: number;
}

class GenStyleDatabase {
  private db: IDBPDatabase | null = null;
  private initialized: boolean = false;
  private initPromise: Promise<void> | null = null;

  async initialize(): Promise<void> {
    if (this.initialized && this.db) return;
    
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = this._initDB();
    return this.initPromise;
  }

  private async _initDB(): Promise<void> {
    try {
      this.db = await openDB(DB_NAME, DB_VERSION, {
        upgrade(db, oldVersion, newVersion, transaction) {
          if (!db.objectStoreNames.contains(PRESETS_STORE)) {
            const presetsStore = db.createObjectStore(PRESETS_STORE, {
              keyPath: 'id'
            });
            presetsStore.createIndex('name', 'name', { unique: false });
            presetsStore.createIndex('createdAt', 'createdAt', { unique: false });
            presetsStore.createIndex('updatedAt', 'updatedAt', { unique: false });
            presetsStore.createIndex('version', 'version', { unique: false });
          }

          if (!db.objectStoreNames.contains(SYNC_QUEUE_STORE)) {
            const syncStore = db.createObjectStore(SYNC_QUEUE_STORE, {
              keyPath: 'id'
            });
            syncStore.createIndex('presetId', 'presetId', { unique: false });
            syncStore.createIndex('timestamp', 'timestamp', { unique: false });
            syncStore.createIndex('synced', 'synced', { unique: false });
          }

          if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
            db.createObjectStore(SETTINGS_STORE, {
              keyPath: 'key'
            });
          }
        },
        blocked() {
          console.warn('Database upgrade blocked by older version');
        },
        blocking() {
          console.warn('Current database version is blocking an upgrade');
        }
      });

      this.initialized = true;
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Failed to initialize database:', error);
      throw error;
    }
  }

  private async getDB(): Promise<IDBPDatabase> {
    if (!this.initialized || !this.db) {
      await this.initialize();
    }
    if (!this.db) {
      throw new Error('Database not initialized');
    }
    return this.db;
  }

  async close(): Promise<void> {
    if (this.db) {
      this.db.close();
      this.db = null;
      this.initialized = false;
      this.initPromise = null;
    }
  }

  async savePreset(preset: DesignPreset): Promise<DesignPreset> {
    const db = await this.getDB();
    const now = Date.now();
    
    const presetToSave: DesignPreset = {
      ...preset,
      id: preset.id || uuidv4(),
      createdAt: preset.createdAt || now,
      updatedAt: now,
      version: (preset.version || 0) + 1
    };

    const tx = db.transaction([PRESETS_STORE, SYNC_QUEUE_STORE], 'readwrite');
    
    await tx.store(PRESETS_STORE).put(presetToSave);
    
    const existingSync = await tx.store(SYNC_QUEUE_STORE)
      .index('presetId')
      .get(presetToSave.id);

    if (!existingSync) {
      await tx.store(SYNC_QUEUE_STORE).put({
        id: uuidv4(),
        presetId: presetToSave.id,
        action: 'update',
        timestamp: now,
        data: presetToSave,
        synced: false,
        retryCount: 0
      });
    }

    await tx.done;
    
    return presetToSave;
  }

  async getPreset(id: string): Promise<DesignPreset | undefined> {
    const db = await this.getDB();
    return db.get(PRESETS_STORE, id);
  }

  async getAllPresets(): Promise<DesignPreset[]> {
    const db = await this.getDB();
    const presets = await db.getAll(PRESETS_STORE);
    return presets.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async getPresetsPaginated(
    limit: number = 20,
    offset: number = 0
  ): Promise<{ presets: DesignPreset[]; total: number }> {
    const db = await this.getDB();
    const allPresets = await db.getAll(PRESETS_STORE);
    const sorted = allPresets.sort((a, b) => b.updatedAt - a.updatedAt);
    
    return {
      presets: sorted.slice(offset, offset + limit),
      total: allPresets.length
    };
  }

  async deletePreset(id: string): Promise<boolean> {
    const db = await this.getDB();
    const now = Date.now();
    
    const tx = db.transaction([PRESETS_STORE, SYNC_QUEUE_STORE], 'readwrite');
    
    const preset = await tx.store(PRESETS_STORE).get(id);
    
    if (!preset) {
      await tx.done;
      return false;
    }
    
    await tx.store(PRESETS_STORE).delete(id);
    
    await tx.store(SYNC_QUEUE_STORE).put({
      id: uuidv4(),
      presetId: id,
      action: 'delete',
      timestamp: now,
      data: preset,
      synced: false,
      retryCount: 0
    });

    await tx.done;
    return true;
  }

  async clearAllPresets(): Promise<void> {
    const db = await this.getDB();
    await db.clear(PRESETS_STORE);
    await db.clear(SYNC_QUEUE_STORE);
  }

  async searchPresets(query: string): Promise<DesignPreset[]> {
    const db = await this.getDB();
    const allPresets = await db.getAll(PRESETS_STORE);
    
    const lowerQuery = query.toLowerCase();
    
    return allPresets
      .filter(preset => 
        preset.name.toLowerCase().includes(lowerQuery) ||
        preset.description.toLowerCase().includes(lowerQuery)
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async getSyncQueue(): Promise<SyncRecord[]> {
    const db = await this.getDB();
    const allRecords = await db.getAll(SYNC_QUEUE_STORE);
    return allRecords
      .filter(r => !r.synced)
      .sort((a, b) => a.timestamp - b.timestamp);
  }

  async markAsSynced(syncId: string): Promise<void> {
    const db = await this.getDB();
    const record = await db.get(SYNC_QUEUE_STORE, syncId);
    
    if (record) {
      await db.put(SYNC_QUEUE_STORE, {
        ...record,
        synced: true
      });
    }
  }

  async incrementRetryCount(syncId: string): Promise<number> {
    const db = await this.getDB();
    const record = await db.get(SYNC_QUEUE_STORE, syncId);
    
    if (record) {
      const newCount = record.retryCount + 1;
      await db.put(SYNC_QUEUE_STORE, {
        ...record,
        retryCount: newCount
      });
      return newCount;
    }
    
    return 0;
  }

  async clearSyncedRecords(): Promise<number> {
    const db = await this.getDB();
    const tx = db.transaction(SYNC_QUEUE_STORE, 'readwrite');
    const store = tx.store;
    
    let deletedCount = 0;
    let cursor = await store.openCursor();
    
    while (cursor) {
      if (cursor.value.synced) {
        await cursor.delete();
        deletedCount++;
      }
      cursor = await cursor.continue();
    }
    
    await tx.done;
    return deletedCount;
  }

  async getSettings(key: string): Promise<any> {
    const db = await this.getDB();
    const record = await db.get(SETTINGS_STORE, key);
    return record?.value;
  }

  async setSettings(key: string, value: any): Promise<void> {
    const db = await this.getDB();
    await db.put(SETTINGS_STORE, {
      key,
      value,
      updatedAt: Date.now()
    });
  }

  async getLastSyncTime(): Promise<number | null> {
    return this.getSettings('lastSyncTime');
  }

  async setLastSyncTime(timestamp: number): Promise<void> {
    await this.setSettings('lastSyncTime', timestamp);
  }

  async getStats(): Promise<DatabaseStats> {
    const db = await this.getDB();
    const presetsCount = await db.count(PRESETS_STORE);
    const syncQueueCount = await db.count(SYNC_QUEUE_STORE);
    const lastSyncTime = await this.getLastSyncTime();
    
    let estimatedSize = 0;
    try {
      const presets = await db.getAll(PRESETS_STORE);
      estimatedSize = new Blob([JSON.stringify(presets)]).size;
    } catch (e) {
      estimatedSize = 0;
    }

    return {
      totalPresets: presetsCount,
      pendingSync: syncQueueCount,
      lastSyncTime,
      databaseSize: estimatedSize
    };
  }

  async exportAllData(): Promise<{
    presets: DesignPreset[];
    syncQueue: SyncRecord[];
    exportTime: number;
  }> {
    const db = await this.getDB();
    const presets = await db.getAll(PRESETS_STORE);
    const syncQueue = await db.getAll(SYNC_QUEUE_STORE);
    
    return {
      presets,
      syncQueue,
      exportTime: Date.now()
    };
  }

  async importData(data: {
    presets?: DesignPreset[];
    syncQueue?: SyncRecord[];
    merge?: boolean;
  }): Promise<{
    imported: number;
    skipped: number;
  }> {
    const db = await this.getDB();
    const tx = db.transaction([PRESETS_STORE, SYNC_QUEUE_STORE], 'readwrite');
    
    let imported = 0;
    let skipped = 0;

    if (data.presets && data.presets.length > 0) {
      for (const preset of data.presets) {
        try {
          const existing = await tx.store(PRESETS_STORE).get(preset.id);
          
          if (data.merge && existing) {
            if (existing.updatedAt >= preset.updatedAt) {
              skipped++;
              continue;
            }
          }
          
          await tx.store(PRESETS_STORE).put(preset);
          imported++;
        } catch (e) {
          console.error('Failed to import preset:', e);
          skipped++;
        }
      }
    }

    if (data.syncQueue && data.syncQueue.length > 0) {
      for (const record of data.syncQueue) {
        try {
          await tx.store(SYNC_QUEUE_STORE).put(record);
        } catch (e) {
          console.error('Failed to import sync record:', e);
        }
      }
    }

    await tx.done;
    
    return { imported, skipped };
  }
}

export const db = new GenStyleDatabase();
