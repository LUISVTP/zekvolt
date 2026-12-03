// ─── src/components/tutorial/TourTarget.tsx ───────────────────────────
// Registro de elementos que el tutorial puede resaltar. Cada pantalla marca
// sus botones con useTourTarget(id) y el recorrido mide su posición real.

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';

export interface TourRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

type AnyRef = React.RefObject<unknown>;

interface TourRegistryValue {
  register: (id: string, ref: AnyRef) => void;
  unregister: (id: string) => void;
  measure: (ids: string[]) => Promise<TourRect[]>;
}

const TourRegistryContext = createContext<TourRegistryValue | null>(null);

export function TourTargetProvider({ children }: { children: React.ReactNode }) {
  const refs = useRef<Record<string, AnyRef>>({});

  const register = useCallback((id: string, ref: AnyRef) => {
    refs.current[id] = ref;
  }, []);

  const unregister = useCallback((id: string) => {
    delete refs.current[id];
  }, []);

  const measure = useCallback((ids: string[]) => {
    return new Promise<TourRect[]>(resolve => {
      if (ids.length === 0) {
        resolve([]);
        return;
      }

      const found: { rect: TourRect; order: number }[] = [];
      let pending = ids.length;

      const finish = () => {
        pending -= 1;
        if (pending === 0) {
          resolve(
            found
              .sort((a, b) => a.order - b.order)
              .map(item => item.rect)
          );
        }
      };

      ids.forEach((id, order) => {
        const node = refs.current[id]?.current as
          | { measureInWindow?: (cb: (x: number, y: number, width: number, height: number) => void) => void }
          | null
          | undefined;

        if (!node?.measureInWindow) {
          finish();
          return;
        }

        try {
          node.measureInWindow((x, y, width, height) => {
            if (width > 0 && height > 0) {
              found.push({ rect: { x, y, width, height }, order });
            }
            finish();
          });
        } catch {
          finish();
        }
      });
    });
  }, []);

  const value = useMemo(() => ({ register, unregister, measure }), [register, unregister, measure]);

  return <TourRegistryContext.Provider value={value}>{children}</TourRegistryContext.Provider>;
}

export function useTourTargets(): TourRegistryValue {
  const context = useContext(TourRegistryContext);
  if (!context) {
    throw new Error('useTourTargets debe usarse dentro de TourTargetProvider');
  }
  return context;
}

/** Devuelve un ref que el tutorial usará para resaltar este elemento. */
export function useTourTarget(id: string) {
  const { register, unregister } = useTourTargets();
  const ref = useRef<any>(null);

  useEffect(() => {
    register(id, ref as AnyRef);
    return () => unregister(id);
  }, [id, register, unregister]);

  return ref;
}
