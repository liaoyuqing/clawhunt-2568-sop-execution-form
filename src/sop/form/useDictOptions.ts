import { useEffect, useState } from 'react';
import type { DictOption } from './types';
import { mockApi } from '../../api/mock/mockApi';

/**
 * Dictionary options are fetched once per code and reused by every renderer
 * instance (execution page and template preview share the same cache).
 */
const dictCache = new Map<string, DictOption[]>();

export function clearDictCache(): void {
  dictCache.clear();
}

export interface DictOptionsState {
  options: DictOption[];
  loading: boolean;
  error: string | null;
}

export function useDictOptions(code?: string): DictOptionsState {
  const [options, setOptions] = useState<DictOption[]>(() => (code ? dictCache.get(code) ?? [] : []));
  const [loading, setLoading] = useState<boolean>(Boolean(code && !dictCache.has(code)));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) {
      setOptions([]);
      setLoading(false);
      setError(null);
      return;
    }
    const cached = dictCache.get(code);
    if (cached) {
      setOptions(cached);
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    setError(null);
    mockApi
      .fetchDict(code)
      .then((list) => {
        dictCache.set(code, list);
        if (alive) setOptions(list);
      })
      .catch((err: unknown) => {
        if (alive) setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [code]);

  return { options, loading, error };
}
