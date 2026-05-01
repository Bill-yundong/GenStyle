import { db, type SyncRecord, type SyncResult } from '@/lib/indexedDB';
import type { DesignPreset } from '@/types';

const SYNC_BATCH_SIZE = 10;
const MAX_RETRY_COUNT = 5;
const RETRY_DELAY_BASE = 1000;

export interface SyncConfig {
  apiBaseUrl?: string;
  authToken?: string;
  autoSync?: boolean;
  syncInterval?: number;
}

export interface SyncStatus {
  isSyncing: boolean;
  lastSyncTime: number | null;
  pendingCount: number;
  error?: string;
}

class SyncService {
  private config: SyncConfig = {
    apiBaseUrl: process.env.NEXT_PUBLIC_API_URL || '/api',
    autoSync: true,
    syncInterval: 60000
  };
  
  private isSyncing: boolean = false;
  private syncIntervalId: NodeJS.Timeout | null = null;
  private statusListeners: Set<(status: SyncStatus) => void> = new Set();
  private currentStatus: SyncStatus = {
    isSyncing: false,
    lastSyncTime: null,
    pendingCount: 0
  };

  configure(config: Partial<SyncConfig>): void {
    this.config = { ...this.config, ...config };
  }

  getStatus(): SyncStatus {
    return { ...this.currentStatus };
  }

  subscribe(callback: (status: SyncStatus) => void): () => void {
    this.statusListeners.add(callback);
    return () => this.statusListeners.delete(callback);
  }

  private notifyListeners(): void {
    this.statusListeners.forEach(callback => callback(this.currentStatus));
  }

  private updateStatus(updates: Partial<SyncStatus>): void {
    this.currentStatus = { ...this.currentStatus, ...updates };
    this.notifyListeners();
  }

  async startAutoSync(): Promise<void> {
    if (this.syncIntervalId) {
      return;
    }

    this.config.autoSync = true;
    
    await this.sync();
    
    this.syncIntervalId = setInterval(() => {
      if (this.config.autoSync && !this.isSyncing) {
        this.sync().catch(console.error);
      }
    }, this.config.syncInterval || 60000);
  }

  stopAutoSync(): void {
    this.config.autoSync = false;
    if (this.syncIntervalId) {
      clearInterval(this.syncIntervalId);
      this.syncIntervalId = null;
    }
  }

  async sync(): Promise<SyncResult> {
    if (this.isSyncing) {
      return {
        success: false,
        synced: 0,
        failed: 0,
        errors: ['Sync already in progress']
      };
    }

    this.isSyncing = true;
    this.updateStatus({ isSyncing: true });

    const result: SyncResult = {
      success: true,
      synced: 0,
      failed: 0,
      errors: []
    };

    try {
      await db.initialize();
      
      const lastSyncTime = await db.getLastSyncTime();
      this.updateStatus({ lastSyncTime });

      const syncQueue = await db.getSyncQueue();
      const pendingCount = syncQueue.length;
      this.updateStatus({ pendingCount });

      const recordsToSync = syncQueue.filter(r => r.retryCount < MAX_RETRY_COUNT);
      
      for (let i = 0; i < recordsToSync.length; i += SYNC_BATCH_SIZE) {
        const batch = recordsToSync.slice(i, i + SYNC_BATCH_SIZE);
        const batchResult = await this.syncBatch(batch);
        
        result.synced += batchResult.synced;
        result.failed += batchResult.failed;
        result.errors.push(...batchResult.errors);
        
        this.updateStatus({
          pendingCount: pendingCount - result.synced - result.failed
        });
      }

      const serverChanges = await this.fetchServerChanges(lastSyncTime);
      
      for (const change of serverChanges) {
        try {
          await db.savePreset(change);
          result.synced++;
        } catch (e) {
          console.error('Failed to apply server change:', e);
          result.errors.push(`Failed to apply change: ${change.id}`);
        }
      }

      const now = Date.now();
      await db.setLastSyncTime(now);
      await db.clearSyncedRecords();
      
      this.updateStatus({ lastSyncTime: now });
      
      if (result.errors.length > 0) {
        result.success = false;
      }

    } catch (error) {
      result.success = false;
      result.errors.push(error instanceof Error ? error.message : 'Unknown sync error');
      this.updateStatus({ error: error instanceof Error ? error.message : 'Sync error' });
    } finally {
      this.isSyncing = false;
      this.updateStatus({ isSyncing: false });
    }

    return result;
  }

  private async syncBatch(batch: SyncRecord[]): Promise<{
    synced: number;
    failed: number;
    errors: string[];
  }> {
    const result = {
      synced: 0,
      failed: 0,
      errors: [] as string[]
    };

    for (const record of batch) {
      try {
        const success = await this.syncRecord(record);
        
        if (success) {
          await db.markAsSynced(record.id);
          result.synced++;
        } else {
          const retryCount = await db.incrementRetryCount(record.id);
          
          if (retryCount >= MAX_RETRY_COUNT) {
            result.errors.push(`Record ${record.presetId} failed after ${MAX_RETRY_COUNT} retries`);
          }
          
          result.failed++;
        }
      } catch (error) {
        console.error(`Error syncing record ${record.presetId}:`, error);
        result.errors.push(error instanceof Error ? error.message : 'Unknown error');
        result.failed++;
      }
    }

    return result;
  }

  private async syncRecord(record: SyncRecord): Promise<boolean> {
    const delay = RETRY_DELAY_BASE * Math.pow(2, record.retryCount);
    await new Promise(resolve => setTimeout(resolve, delay));

    const url = `${this.config.apiBaseUrl}/presets/sync`;
    
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.config.authToken && {
            'Authorization': `Bearer ${this.config.authToken}`
          })
        },
        body: JSON.stringify({
          action: record.action,
          presetId: record.presetId,
          data: record.data,
          timestamp: record.timestamp
        })
      });

      if (!response.ok) {
        console.error(`Sync request failed with status: ${response.status}`);
        return false;
      }

      const result = await response.json();
      return result.success ?? true;

    } catch (error) {
      console.error('Network error during sync:', error);
      return false;
    }
  }

  private async fetchServerChanges(since: number | null): Promise<DesignPreset[]> {
    const url = `${this.config.apiBaseUrl}/presets/changes?since=${since || 0}`;
    
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(this.config.authToken && {
            'Authorization': `Bearer ${this.config.authToken}`
          })
        }
      });

      if (!response.ok) {
        console.error(`Failed to fetch server changes: ${response.status}`);
        return [];
      }

      const data = await response.json();
      return data.changes || [];

    } catch (error) {
      console.error('Network error fetching server changes:', error);
      return [];
    }
  }

  async uploadPreset(preset: DesignPreset): Promise<boolean> {
    const url = `${this.config.apiBaseUrl}/presets`;
    
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.config.authToken && {
            'Authorization': `Bearer ${this.config.authToken}`
          })
        },
        body: JSON.stringify(preset)
      });

      return response.ok;

    } catch (error) {
      console.error('Network error uploading preset:', error);
      return false;
    }
  }

  async downloadPreset(presetId: string): Promise<DesignPreset | null> {
    const url = `${this.config.apiBaseUrl}/presets/${presetId}`;
    
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(this.config.authToken && {
            'Authorization': `Bearer ${this.config.authToken}`
          })
        }
      });

      if (!response.ok) {
        return null;
      }

      return await response.json();

    } catch (error) {
      console.error('Network error downloading preset:', error);
      return null;
    }
  }

  async forceFullSync(): Promise<SyncResult> {
    await db.clearSyncedRecords();
    return this.sync();
  }

  async getPendingCount(): Promise<number> {
    await db.initialize();
    const syncQueue = await db.getSyncQueue();
    return syncQueue.length;
  }

  async canSync(): Promise<boolean> {
    try {
      const url = `${this.config.apiBaseUrl}/health`;
      const response = await fetch(url, {
        method: 'GET',
        signal: AbortSignal.timeout(5000)
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  }
}

export const syncService = new SyncService();
