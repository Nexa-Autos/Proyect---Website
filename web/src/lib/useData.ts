import { useEffect, useState } from 'react';

interface State<T> {
  data: T | undefined;
  failed: boolean;
}

/** Carga datos del servicio; `key` cambia cuando hay que volver a pedirlos. */
export function useData<T>(load: () => Promise<T>, key = ''): State<T> & { loading: boolean } {
  const [state, setState] = useState<State<T> & { key?: string }>({
    data: undefined,
    failed: false,
  });

  useEffect(() => {
    let active = true;
    load().then(
      (data) => active && setState({ data, failed: false, key }),
      () => active && setState({ data: undefined, failed: true, key }),
    );
    return () => {
      active = false;
    };
    // `load` se recrea en cada render: la clave es lo que manda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const loading = state.key !== key;
  return { data: loading ? undefined : state.data, failed: !loading && state.failed, loading };
}
