import { DependencyList, useEffect, useState } from 'react';

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

export function useAsyncData<T>(
  factory: () => Promise<T>,
  dependencies: DependencyList,
) {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;

    setState((current) => ({
      data: current.data,
      loading: true,
      error: null,
    }));

    void factory()
      .then((data) => {
        if (!cancelled) {
          setState({ data, loading: false, error: null });
        }
      })
      .catch((error: Error) => {
        if (!cancelled) {
          setState({
            data: null,
            loading: false,
            error: error.message || 'Falha inesperada.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, dependencies);

  return state;
}
