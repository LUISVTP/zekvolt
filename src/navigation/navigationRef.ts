// ─── src/navigation/navigationRef.ts ──────────────────────────────────
// Referencia global para cambiar de pestaña desde el tutorial.

import { createNavigationContainerRef } from '@react-navigation/native';

export type MainTabName = 'Home' | 'Appliances' | 'Scan' | 'Meter' | 'Settings';

export const navigationRef = createNavigationContainerRef();

export function navigateToTab(name: MainTabName) {
  if (navigationRef.isReady()) {
    (navigationRef.navigate as unknown as (tab: string) => void)(name);
  }
}
