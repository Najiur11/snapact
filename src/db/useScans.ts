import { useMemo, useSyncExternalStore } from 'react';

import { getScan, listScans, scansVersion, subscribeScans, type ListFilter, type Scan } from './scans';

/** Live list of scans: re-reads the database whenever any scan changes. */
export function useScans(filter: ListFilter): Scan[] {
  const version = useSyncExternalStore(subscribeScans, scansVersion);
  const key = JSON.stringify(filter);
  return useMemo(() => listScans({ ...(JSON.parse(key) as ListFilter), _v: version } as ListFilter), [key, version]);
}

/** Live single scan. */
export function useScan(id: string | undefined): Scan | null {
  const version = useSyncExternalStore(subscribeScans, scansVersion);
  return useMemo(() => (id && version >= 0 ? getScan(id) : null), [id, version]);
}
