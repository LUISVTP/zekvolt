// ─── src/components/tutorial/TutorialOverlay.tsx ──────────────────────
// Recorrido guiado: navega a cada pestaña, resalta sus botones y explica
// su función. Se muestra la primera vez y desde Ajustes.

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Defs, Mask, Rect } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/AppText';
import { Button } from '@/components/ui';
import Icon, { IconName } from '@/components/icons/Icon';
import { navigateToTab, type MainTabName } from '@/navigation/navigationRef';
import { useTourTargets, type TourRect } from '@/components/tutorial/TourTarget';
import { useTheme } from '@/styles/theme';

const STORAGE_KEY = 'zekvolt/tutorial/completed';
const TAB_COUNT = 5;

interface TourStep {
  icon: IconName;
  tab?: MainTabName;
  targets?: string[];
  title: string;
  description: string;
}

const STEPS: TourStep[] = [
  {
    icon: 'bolt',
    title: 'Bienvenido a Zekvolt',
    description:
      'Te muestro los apartados y los botones principales. Puedes salir cuando quieras y repetirlo desde Ajustes.',
  },
  {
    icon: 'activity',
    tab: 'Home',
    targets: ['home.charts'],
    title: 'Inicio',
    description:
      'Tu factura estimada, el consumo y los aparatos que más gastan. El botón resaltado abre las gráficas con el detalle por aparato.',
  },
  {
    icon: 'grid',
    tab: 'Appliances',
    targets: ['appliances.add'],
    title: 'Aparatos',
    description:
      'Con "+ Agregar" abres el catálogo para escoger un aparato, escribirlo manualmente o buscar su modelo. Desde cada tarjeta puedes eliminarlo.',
  },
  {
    icon: 'camera',
    tab: 'Scan',
    targets: ['scan.capture', 'scan.gallery'],
    title: 'Escanear',
    description:
      'Toma una foto de la etiqueta o elige una de tu galería. Después pulsa "Analizar" y la IA leerá la potencia.',
  },
  {
    icon: 'zap',
    tab: 'Meter',
    targets: ['meter.input', 'meter.save'],
    title: 'Medidor',
    description:
      'Escribe la lectura de tu medidor y pulsa "Guardar lectura". La app la compara con la anterior y muestra el consumo del período.',
  },
  {
    icon: 'settings',
    tab: 'Settings',
    targets: ['settings.theme', 'settings.accessibility', 'settings.tutorial'],
    title: 'Ajustes',
    description:
      'Cambia el tema, ajusta el tamaño del texto y el alto contraste, o repite este recorrido con "Ver tutorial".',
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
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { measure } = useTourTargets();

  const rootRef = useRef<React.ElementRef<typeof View>>(null);
  const [root, setRoot] = useState<TourRect | null>(null);
  const [measured, setMeasured] = useState<{ step: number; rects: Record<string, TourRect> }>({
    step: -1,
    rects: {},
  });

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const tabIndex = current.tab !== undefined ? TAB_INDEX[current.tab] : null;

  const measureRoot = useCallback(() => {
    rootRef.current?.measureInWindow((x, y, width, height) => {
      setRoot({ x, y, width, height });
    });
  }, []);

  // Navegar a la pestaña del paso y medir los objetivos
  useEffect(() => {
    if (!visible) return;

    const navigateTimer = setTimeout(() => {
      if (current.tab) navigateToTab(current.tab);
      measureRoot();
    }, 80);

    let cancelled = false;
    const measureTimer = setTimeout(() => {
      const ids = ['tabbar', ...(current.targets ?? [])];
      measure(ids).then(rects => {
        if (!cancelled) {
          measureRoot();
          setMeasured({ step, rects });
        }
      });
    }, 650);

    return () => {
      cancelled = true;
      clearTimeout(navigateTimer);
      clearTimeout(measureTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, step]);

  if (!visible) return null;

  const width = root?.width ?? window.width;
  const height = root?.height ?? window.height;
  const offsetX = root?.x ?? 0;
  const offsetY = root?.y ?? 0;

  const toLocal = (rect: TourRect): TourRect => ({
    x: rect.x - offsetX,
    y: rect.y - offsetY,
    width: rect.width,
    height: rect.height,
  });

  const rects = measured.step === step ? measured.rects : {};
  const tabBar = rects.tabbar ? toLocal(rects.tabbar) : null;

  const contentRects = (current.targets ?? [])
    .map(id => rects[id])
    .filter((rect): rect is TourRect => Boolean(rect))
    .map(toLocal);

  const tabRect: TourRect | null =
    tabBar && tabIndex !== null
      ? {
          x: tabBar.x + tabIndex * (tabBar.width / TAB_COUNT),
          y: tabBar.y,
          width: tabBar.width / TAB_COUNT,
          height: tabBar.height,
        }
      : null;

  const highlights = [...(tabRect ? [tabRect] : []), ...contentRects];

  const next = () => {
    if (isLast) {
      navigateToTab('Appliances');
      onClose();
    } else {
      onStepChange(step + 1);
    }
  };

  // Colocar la tarjeta donde haya más espacio libre, sin tapar los botones
  const spaceTop = contentRects.length ? Math.min(...contentRects.map(rect => rect.y)) : 0;
  const spaceBottom = contentRects.length
    ? height - Math.max(...contentRects.map(rect => rect.y + rect.height))
    : 0;
  const placeTop = contentRects.length > 0 && spaceTop > spaceBottom;

  const cardPosition = contentRects.length === 0
    ? { flex: 1, justifyContent: 'center' as const, padding: 24 }
    : placeTop
      ? {
          position: 'absolute' as const,
          top: Math.max(insets.top - offsetY, 0) + 10,
          left: 16,
          right: 16,
        }
      : {
          position: 'absolute' as const,
          bottom: tabRect ? height - tabRect.y + 10 : 90,
          left: 16,
          right: 16,
        };

  const maxCardHeight = Math.max(
    170,
    Math.min(
      height * 0.46,
      contentRects.length === 0 ? height * 0.6 : (placeTop ? spaceTop : spaceBottom) - 20
    )
  );

  return (
    <View ref={rootRef} collapsable={false} onLayout={measureRoot} style={StyleSheet.absoluteFill}>
      {/* Oscurecido con huecos en los elementos resaltados */}
      {highlights.length > 0 ? (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <Mask id="tourMask">
              <Rect x={0} y={0} width={width} height={height} fill="white" />
              {highlights.map((rect, index) => (
                <Rect
                  key={`hole-${index}`}
                  x={rect.x - 6}
                  y={rect.y - 6}
                  width={rect.width + 12}
                  height={rect.height + 12}
                  rx={12}
                  fill="black"
                />
              ))}
            </Mask>
          </Defs>
          <Rect
            x={0}
            y={0}
            width={width}
            height={height}
            fill="rgba(0,0,0,0.3)"
            mask="url(#tourMask)"
          />
          {highlights.map((rect, index) => (
            <Rect
              key={`border-${index}`}
              x={rect.x - 6}
              y={rect.y - 6}
              width={rect.width + 12}
              height={rect.height + 12}
              rx={12}
              fill="none"
              stroke={theme.cyan}
              strokeWidth={2}
            />
          ))}
        </Svg>
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)' }]} />
      )}

      {/* Bloquear toques en la app mientras dura el recorrido */}
      <View style={StyleSheet.absoluteFill} onStartShouldSetResponder={() => true} />

      {/* Tarjeta del paso */}
      <View style={cardPosition}>
        <View
          accessibilityViewIsModal
          style={{
            maxHeight: maxCardHeight,
            backgroundColor: theme.surface,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: theme.border,
            padding: 16,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text accessibilityLiveRegion="polite" style={{ fontSize: 11, color: theme.textMuted }}>
              Paso {step + 1} de {STEPS.length}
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

          <ScrollView style={{ marginTop: 10 }} showsVerticalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: theme.cyanDim,
                  borderWidth: 1,
                  borderColor: theme.cyanMid,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name={current.icon} size={20} color={theme.cyan} />
              </View>
              <Text style={{ flex: 1, fontSize: 17, fontWeight: '800', color: theme.text }}>
                {current.title}
              </Text>
            </View>

            <Text style={{ fontSize: 13, color: theme.textMuted, lineHeight: 19, marginTop: 10 }}>
              {current.description}
            </Text>
          </ScrollView>

          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 12 }}>
            {STEPS.map((_, index) => (
              <View
                key={index}
                style={{
                  width: index === step ? 16 : 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: index === step ? theme.cyan : theme.border,
                }}
              />
            ))}
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            {step > 0 && (
              <Button
                variant="ghost"
                onPress={() => onStepChange(step - 1)}
                fullWidth={false}
                accessibilityLabel="Paso anterior"
                style={{ flex: 1, paddingVertical: 10 }}
              >
                <Text style={{ color: theme.cyan, fontSize: 14, fontWeight: '700' }}>Anterior</Text>
              </Button>
            )}
            <Button
              onPress={next}
              fullWidth={false}
              accessibilityLabel={isLast ? 'Ir a Aparatos' : 'Siguiente paso'}
              style={{ flex: 2, paddingVertical: 10 }}
            >
              <Text style={{ color: theme.bg, fontSize: 14, fontWeight: '700' }}>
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
