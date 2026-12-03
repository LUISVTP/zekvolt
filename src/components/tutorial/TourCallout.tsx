// ─── src/components/tutorial/TourCallout.tsx ──────────────────────────
// Viñetas del tutorial dentro de cada pantalla, junto a sus botones.

import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/ui/AppText';
import { Button } from '@/components/ui';
import Icon from '@/components/icons/Icon';
import { useTourSection, type TourSection } from '@/components/tutorial/TutorialOverlay';
import { useTheme } from '@/styles/theme';

interface TourCalloutProps {
  section: Exclude<TourSection, 'welcome' | 'final'>;
}

export function TourCallout({ section }: TourCalloutProps) {
  const { theme } = useTheme();
  const tour = useTourSection(section);

  if (!tour.active) return null;

  const { step, total, icon, title, bullets, next, previous, close, isLastInline } = tour;

  return (
    <View
      accessible
      accessibilityLabel={`Tutorial, paso ${step + 1} de ${total}: ${title}`}
      style={{
        backgroundColor: theme.card,
        borderWidth: 1,
        borderColor: theme.cyanMid,
        borderRadius: 14,
        padding: 14,
        marginBottom: 14,
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
          <Icon name={icon} size={16} color={theme.cyan} />
          <Text accessibilityLiveRegion="polite" style={{ fontSize: 12, fontWeight: '700', color: theme.cyan }}>
            Paso {step + 1} de {total} · {title}
          </Text>
        </View>
        <TouchableOpacity
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Omitir tutorial"
          hitSlop={8}
          style={{ padding: 4 }}
        >
          <Text style={{ fontSize: 12, color: theme.textMuted }}>Omitir</Text>
        </TouchableOpacity>
      </View>

      {(bullets ?? []).map((bullet, index) => (
        <View key={index} style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          <Text style={{ color: theme.cyan, fontSize: 13, lineHeight: 19 }}>•</Text>
          <Text style={{ flex: 1, color: theme.text, fontSize: 13, lineHeight: 19 }}>{bullet}</Text>
        </View>
      ))}

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        {step > 0 && (
          <Button
            variant="ghost"
            onPress={previous}
            fullWidth={false}
            accessibilityLabel="Paso anterior"
            style={{ flex: 1, paddingVertical: 9 }}
          >
            <Text style={{ color: theme.cyan, fontSize: 13, fontWeight: '700' }}>Anterior</Text>
          </Button>
        )}
        <Button
          onPress={next}
          fullWidth={false}
          accessibilityLabel="Siguiente paso"
          style={{ flex: 2, paddingVertical: 9 }}
        >
          <Text style={{ color: theme.bg, fontSize: 13, fontWeight: '700' }}>
            {isLastInline ? 'Finalizar' : 'Siguiente'}
          </Text>
        </Button>
      </View>
    </View>
  );
}

export default TourCallout;
