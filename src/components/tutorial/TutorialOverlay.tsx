// ─── src/components/tutorial/TutorialOverlay.tsx ──────────────────────
// Tutorial por pasos. Cada pantalla muestra sus propias viñetas junto a los
// botones (TourCallout); aquí viven el estado y las tarjetas de inicio/fin.

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Text } from '@/components/ui/AppText';
import { Button } from '@/components/ui';
import Icon, { IconName } from '@/components/icons/Icon';
import { navigateToTab, type MainTabName } from '@/navigation/navigationRef';
import { useTheme } from '@/styles/theme';

const STORAGE_KEY = 'zekvolt/tutorial/completed';

export type TourSection =
  | 'welcome'
  | 'home'
  | 'appliances'
  | 'scan'
  | 'meter'
  | 'settings'
  | 'final';

export interface TourStep {
  section: TourSection;
  tab?: MainTabName;
  icon: IconName;
  title: string;
  description?: string;
  bullets?: string[];
}

export const TOUR_STEPS: TourStep[] = [
  {
    section: 'welcome',
    icon: 'bolt',
    title: 'Bienvenido a Zekvolt',
    description:
      'Te muestro cada apartado con sus botones. Puedes salir cuando quieras y repetirlo desde Ajustes → Ver tutorial.',
  },
  {
    section: 'home',
    tab: 'Home',
    icon: 'activity',
    title: 'Inicio',
    bullets: [
      'Tu factura estimada, el consumo diario y el mensual.',
      '"Ver gráficas" abre la distribución por aparato.',
      'El ranking marca el aparato de mayor consumo.',
    ],
  },
  {
    section: 'appliances',
    tab: 'Appliances',
    icon: 'grid',
    title: 'Aparatos',
    bullets: [
      '"+ Agregar" abre el catálogo, el registro manual o la búsqueda por modelo.',
      'Cada tarjeta muestra kWh y costo del aparato.',
      'El ícono de basurero elimina el aparato.',
    ],
  },
  {
    section: 'scan',
    tab: 'Scan',
    icon: 'camera',
    title: 'Escanear',
    bullets: [
      '"Tomar foto" abre la cámara para la etiqueta del aparato.',
      '"Galería" elige una imagen que ya tengas.',
      '"Analizar" usa la IA para leer la potencia.',
    ],
  },
  {
    section: 'meter',
    tab: 'Meter',
    icon: 'zap',
    title: 'Medidor',
    bullets: [
      'Escribe la lectura que muestra tu medidor.',
      '"Guardar lectura" la compara con la anterior.',
      'Verás el consumo y el costo del período.',
    ],
  },
  {
    section: 'settings',
    tab: 'Settings',
    icon: 'settings',
    title: 'Ajustes',
    bullets: [
      'El interruptor cambia entre tema claro y oscuro.',
      '"Tamaño del texto" y "Alto contraste" mejoran la lectura.',
      '"Ver tutorial" repite este recorrido cuando quieras.',
    ],
  },
  {
    section: 'final',
    icon: 'check',
    title: 'Todo listo',
    description:
      'Ya conoces la app. Empieza agregando tu primer electrodoméstico o escaneando uno con la cámara.',
  },
];

interface TutorialContextValue {
  isVisible: boolean;
  step: number;
  total: number;
  current: TourStep;
  next: () => void;
  previous: () => void;
  closeTutorial: () => void;
  openTutorial: () => void;
  showTutorialIfNeeded: (userId?: string) => Promise<void>;
}

const TutorialContext = createContext<TutorialContextValue | null>(null);

export function TutorialProvider({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);
  const [storageKey, setStorageKey] = useState(STORAGE_KEY);

  const openTutorial = useCallback(() => {
    setStep(0);
    setVisible(true);
  }, []);

  const closeTutorial = useCallback(() => {
    AsyncStorage.setItem(storageKey, 'true').catch(() => {});
    setVisible(false);
    setStep(0);
  }, [storageKey]);

  const showTutorialIfNeeded = useCallback(async (userId?: string) => {
    const key = userId ? `${STORAGE_KEY}/${userId}` : STORAGE_KEY;
    setStorageKey(key);
    try {
      const seen = await AsyncStorage.getItem(key);
      if (seen !== 'true') {
        setStep(0);
        setVisible(true);
      }
    } catch {
      setStep(0);
      setVisible(true);
    }
  }, []);

  const next = useCallback(() => {
    setStep(value => Math.min(value + 1, TOUR_STEPS.length - 1));
  }, []);

  const previous = useCallback(() => {
    setStep(value => Math.max(value - 1, 0));
  }, []);

  // Llevar al usuario a la pestaña del paso actual
  useEffect(() => {
    if (!visible) return;
    const currentTab = TOUR_STEPS[step]?.tab;
    if (currentTab) {
      const timer = setTimeout(() => navigateToTab(currentTab), 60);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [visible, step]);

  const value: TutorialContextValue = {
    isVisible: visible,
    step,
    total: TOUR_STEPS.length,
    current: TOUR_STEPS[step],
    next,
    previous,
    closeTutorial,
    openTutorial,
    showTutorialIfNeeded,
  };

  return (
    <TutorialContext.Provider value={value}>
      {children}
      <WelcomeAndFinalCards
        visible={visible}
        step={step}
        onNext={next}
        onClose={closeTutorial}
      />
    </TutorialContext.Provider>
  );
}

export function useTutorial(): TutorialContextValue {
  const context = useContext(TutorialContext);
  if (!context) {
    throw new Error('useTutorial debe usarse dentro de TutorialProvider');
  }
  return context;
}

/** Datos del paso actual para la pantalla indicada. */
export function useTourSection(section: Exclude<TourSection, 'welcome' | 'final'>) {
  const { isVisible, step, total, current, next, previous, closeTutorial } = useTutorial();

  return {
    active: isVisible && current.section === section,
    step,
    total,
    icon: current.icon,
    title: current.title,
    bullets: current.bullets,
    next,
    previous,
    close: closeTutorial,
    isLastInline: step === total - 2,
  };
}

function WelcomeAndFinalCards({
  visible,
  step,
  onNext,
  onClose,
}: {
  visible: boolean;
  step: number;
  onNext: () => void;
  onClose: () => void;
}) {
  const { theme } = useTheme();
  const current = TOUR_STEPS[step];

  if (!visible) return null;
  if (current.section !== 'welcome' && current.section !== 'final') return null;

  const isFinal = current.section === 'final';

  return (
    <View
      onStartShouldSetResponder={() => true}
      style={[StyleSheet.absoluteFill, { justifyContent: 'center', padding: 24 }]}
    >
      <View
        accessibilityViewIsModal
        style={{
          backgroundColor: theme.surface,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: theme.cyanMid,
          padding: 22,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text accessibilityLiveRegion="polite" style={{ fontSize: 11, color: theme.textMuted }}>
            Paso {step + 1} de {TOUR_STEPS.length}
          </Text>
          <TouchableOpacity
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Omitir tutorial"
            hitSlop={8}
            style={{ padding: 4 }}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textMuted }}>Omitir</Text>
          </TouchableOpacity>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 }}>
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: theme.cyanDim,
              borderWidth: 1,
              borderColor: theme.cyanMid,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name={current.icon} size={24} color={theme.cyan} />
          </View>
          <Text style={{ flex: 1, fontSize: 19, fontWeight: '800', color: theme.text }}>
            {current.title}
          </Text>
        </View>

        <Text style={{ fontSize: 14, color: theme.textMuted, lineHeight: 21, marginTop: 12 }}>
          {current.description}
        </Text>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
          <Button
            variant="ghost"
            onPress={onClose}
            fullWidth={false}
            accessibilityLabel="Cerrar tutorial"
            style={{ flex: 1, paddingVertical: 11 }}
          >
            <Text style={{ color: theme.cyan, fontSize: 14, fontWeight: '700' }}>
              {isFinal ? 'Cerrar' : 'Salir'}
            </Text>
          </Button>
          <Button
            onPress={() => {
              if (isFinal) {
                navigateToTab('Appliances');
                onClose();
              } else {
                onNext();
              }
            }}
            fullWidth={false}
            accessibilityLabel={isFinal ? 'Ir a Aparatos' : 'Siguiente paso'}
            style={{ flex: 2, paddingVertical: 11 }}
          >
            <Text style={{ color: theme.bg, fontSize: 14, fontWeight: '700' }}>
              {isFinal ? 'Ir a Aparatos' : 'Siguiente'}
            </Text>
          </Button>
        </View>
      </View>
    </View>
  );
}

export default TutorialProvider;
