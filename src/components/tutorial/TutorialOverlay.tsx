// ─── src/components/tutorial/TutorialOverlay.tsx ──────────────────────
// Recorrido guiado: resalta cada pestaña de la app y explica su función.
// Se muestra la primera vez que el usuario entra y desde Ajustes.

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/AppText';
import { Button } from '@/components/ui';
import Icon, { IconName } from '@/components/icons/Icon';
import { navigateToTab, type MainTabName } from '@/navigation/navigationRef';
import { useTheme } from '@/styles/theme';

const STORAGE_KEY = 'zekvolt/tutorial/completed';
const TAB_BAR_HEIGHT = 70;
const TAB_COUNT = 5;

interface TourStep {
  icon: IconName;
  tab?: MainTabName;
  title: string;
  description: string;
}

const STEPS: TourStep[] = [
  {
    icon: 'bolt',
    title: 'Bienvenido a Zekvolt',
    description:
      'Te voy a mostrar los apartados de la app uno por uno. Puedes salir cuando quieras y repetirlo desde Ajustes.',
  },
  {
    icon: 'activity',
    tab: 'Home',
    title: 'Inicio',
    description:
      'Aquí ves tu factura estimada, el consumo diario y mensual, y los aparatos que más consumen. Con "Ver gráficas" ves la distribución del consumo.',
  },
  {
    icon: 'grid',
    tab: 'Appliances',
    title: 'Aparatos',
    description:
      'Agrega tus electrodomésticos con el botón "+ Agregar", por categoría, manualmente o buscando el modelo. También puedes ajustar horas y cantidad, o eliminarlos.',
  },
  {
    icon: 'camera',
    tab: 'Scan',
    title: 'Escanear',
    description:
      'Toma una foto de la etiqueta del aparato y la inteligencia artificial leerá su potencia. Si no se lee, te dará un valor estimado y podrás corregirlo.',
  },
  {
    icon: 'zap',
    tab: 'Meter',
    title: 'Medidor',
    description:
      'Registra la lectura de tu medidor eléctrico. La app la compara con la anterior para mostrarte cuánto consumiste y cuánto costó.',
  },
  {
    icon: 'settings',
    tab: 'Settings',
    title: 'Ajustes',
    description:
      'Edita tu perfil, cambia el tema, el tamaño del texto, el alto contraste y repite este recorrido cuando quieras.',
  },
  {
    icon: 'check',
    title: 'Todo listo',
    description:
      'Ya conoces la app. Empieza agregando tu primer electrodoméstico o escaneando uno con la cámara.',
  },
];

const TAB_INDEX: Record<MainTabName, number> = {
  Home: 0,
  Appliances: 1,
  Scan: 2,
  Meter: 3,
  Settings: 4,
};

interface TutorialContextValue {
  openTutorial: () => void;
  closeTutorial: () => void;
  showTutorialIfNeeded: (userId?: string) => Promise<void>;
  isVisible: boolean;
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

  const value = { openTutorial, closeTutorial, showTutorialIfNeeded, isVisible: visible };

  return (
    <TutorialContext.Provider value={value}>
      {children}
      <TourOverlay visible={visible} step={step} onStepChange={setStep} onClose={closeTutorial} />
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

function TourOverlay({
  visible,
  step,
  onStepChange,
  onClose,
}: {
  visible: boolean;
  step: number;
  onStepChange: (step: number) => void;
  onClose: () => void;
}) {
  const { theme } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const tabIndex = current.tab !== undefined ? TAB_INDEX[current.tab] : null;

  // Cambiar a la pestaña del paso para que el usuario vea el apartado real
  useEffect(() => {
    if (visible && current.tab) {
      // Pequeño retardo para que la app esté montada al abrir el tutorial
      const timer = setTimeout(() => navigateToTab(current.tab as MainTabName), 150);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [visible, step, current.tab]);

  if (!visible) return null;

  const tabWidth = width / TAB_COUNT;
  const highlight =
    tabIndex !== null
      ? {
          x: tabIndex * tabWidth + 4,
          y: height - TAB_BAR_HEIGHT - insets.bottom + 4,
          width: tabWidth - 8,
          height: TAB_BAR_HEIGHT + insets.bottom - 8,
        }
      : null;

  const next = () => {
    if (isLast) {
      navigateToTab('Appliances');
      onClose();
    } else {
      onStepChange(step + 1);
    }
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      {/* Fondo oscuro con hueco sobre la pestaña activa */}
      {highlight ? (
        <>
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: highlight.y, backgroundColor: 'rgba(0,0,0,0.78)' }} />
          <View style={{ position: 'absolute', top: highlight.y + highlight.height, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.78)' }} />
          <View style={{ position: 'absolute', top: highlight.y, left: 0, width: highlight.x, height: highlight.height, backgroundColor: 'rgba(0,0,0,0.78)' }} />
          <View style={{ position: 'absolute', top: highlight.y, left: highlight.x + highlight.width, right: 0, height: highlight.height, backgroundColor: 'rgba(0,0,0,0.78)' }} />
          <View
            style={{
              position: 'absolute',
              top: highlight.y - 2,
              left: highlight.x - 2,
              width: highlight.width + 4,
              height: highlight.height + 4,
              borderRadius: 12,
              borderWidth: 2,
              borderColor: theme.cyan,
            }}
          />
        </>
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.78)' }]} />
      )}

      {/* Tarjeta del paso */}
      <View
        style={
          highlight
            ? {
                position: 'absolute',
                left: 16,
                right: 16,
                bottom: TAB_BAR_HEIGHT + insets.bottom + 16,
                maxHeight: height * 0.62,
              }
            : { flex: 1, justifyContent: 'center', padding: 24 }
        }
      >
        <View
          accessibilityViewIsModal
          style={{
            backgroundColor: theme.surface,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: theme.border,
            padding: 20,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text accessibilityLiveRegion="polite" style={{ fontSize: 12, color: theme.textMuted }}>
              Paso {step + 1} de {STEPS.length}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Omitir tutorial"
              hitSlop={8}
              style={{ padding: 4 }}
            >
              <Text style={{ fontSize: 13, fontWeight: '600', color: theme.textMuted }}>Omitir</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ marginTop: 12 }} showsVerticalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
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
          </ScrollView>

          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 16 }}>
            {STEPS.map((_, index) => (
              <View
                key={index}
                style={{
                  width: index === step ? 18 : 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: index === step ? theme.cyan : theme.border,
                }}
              />
            ))}
          </View>

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
            {step > 0 && (
              <Button
                variant="ghost"
                onPress={() => onStepChange(step - 1)}
                fullWidth={false}
                accessibilityLabel="Paso anterior"
                style={{ flex: 1, paddingVertical: 12 }}
              >
                <Text style={{ color: theme.cyan, fontSize: 15, fontWeight: '700' }}>Anterior</Text>
              </Button>
            )}
            <Button
              onPress={next}
              fullWidth={false}
              accessibilityLabel={isLast ? 'Ir a Aparatos' : 'Siguiente paso'}
              style={{ flex: 2, paddingVertical: 12 }}
            >
              <Text style={{ color: theme.bg, fontSize: 15, fontWeight: '700' }}>
                {isLast ? 'Ir a Aparatos' : 'Siguiente'}
              </Text>
            </Button>
          </View>
        </View>
      </View>
    </View>
  );
}

export default TutorialProvider;
