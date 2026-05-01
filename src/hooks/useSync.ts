import { useCallback, useEffect, useState } from 'react';
import { syncService, type SyncConfig, type SyncResult, type SyncStatus } from '@/lib/syncService';
import { db, type DatabaseStats } from '@/lib/indexedDB';
import type { DesignPreset } from '@/types';

export function useSync() {
  const [status, setStatus] = useState<SyncStatus>({
    isSyncing: false,
    lastSyncTime: null,
    pendingCount: 0
  });
  const [stats, setStats] = useState<DatabaseStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = syncService.subscribe((newStatus) => {
      setStatus(newStatus);
    });

    syncService.getStatus();

    loadStats();

    return unsubscribe;
  }, []);

  const loadStats = useCallback(async () => {
    try {
      const dbStats = await db.getStats();
      setStats(dbStats);
    } catch (e) {
      console.error('Failed to load stats:', e);
    }
  }, []);

  const sync = useCallback(async (): Promise<SyncResult> => {
    setError(null);
    try {
      const result = await syncService.sync();
      await loadStats();
      return result;
    } catch (e) {
      const errorMsg = e instanceof Error ? e.message : 'Sync failed';
      setError(errorMsg);
      return {
        success: false,
        synced: 0,
        failed: 0,
        errors: [errorMsg]
      };
    }
  }, [loadStats]);

  const startAutoSync = useCallback(() => {
    syncService.startAutoSync().catch(console.error);
  }, []);

  const stopAutoSync = useCallback(() => {
    syncService.stopAutoSync();
  }, []);

  const forceFullSync = useCallback(async (): Promise<SyncResult> => {
    setError(null);
    try {
      const result = await syncService.forceFullSync();
      await loadStats();
      return result;
    } catch (e) {
      const errorMsg = e instanceof Error ? e.message : 'Force sync failed';
      setError(errorMsg);
      return {
        success: false,
        synced: 0,
        failed: 0,
        errors: [errorMsg]
      };
    }
  }, [loadStats]);

  const configure = useCallback((config: Partial<SyncConfig>) => {
    syncService.configure(config);
  }, []);

  const savePreset = useCallback(async (preset: DesignPreset): Promise<DesignPreset> => {
    const saved = await db.savePreset(preset);
    await loadStats();
    return saved;
  }, [loadStats]);

  const getPreset = useCallback(async (id: string): Promise<DesignPreset | undefined> => {
    return db.getPreset(id);
  }, []);

  const getAllPresets = useCallback(async (): Promise<DesignPreset[]> => {
    return db.getAllPresets();
  }, []);

  const deletePreset = useCallback(async (id: string): Promise<boolean> => {
    const success = await db.deletePreset(id);
    if (success) {
      await loadStats();
    }
    return success;
  }, [loadStats]);

  const searchPresets = useCallback(async (query: string): Promise<DesignPreset[]> => {
    return db.searchPresets(query);
  }, []);

  return {
    status,
    stats,
    error,
    sync,
    startAutoSync,
    stopAutoSync,
    forceFullSync,
    configure,
    savePreset,
    getPreset,
    getAllPresets,
    deletePreset,
    searchPresets,
    loadStats
  };
}
