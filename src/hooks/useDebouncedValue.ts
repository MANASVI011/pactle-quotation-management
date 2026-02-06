import { useEffect, useState } from 'react';

/**
 * Simple debounced value hook for search inputs and filters.
 * Delays updates until the user stops typing for the given delay.
 */
export function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const handle = setTimeout(() => {
      setDebounced(value);
    }, delay);

    return () => clearTimeout(handle);
  }, [value, delay]);

  return debounced;
}

