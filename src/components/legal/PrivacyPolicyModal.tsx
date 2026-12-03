// ─── src/components/legal/PrivacyPolicyModal.tsx ──────────────────────
// Política de privacidad y tratamiento de datos (Ley 1581 de 2012).

import React from 'react';
import { Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/ui/AppText';
import Icon from '@/components/icons/Icon';
import { useTheme } from '@/styles/theme';

interface PrivacyPolicyModalProps {
  visible: boolean;
  onClose: () => void;
}

const SECTIONS: { title: string; body: string }[] = [
  {
    title: 'Responsable',
    body:
      'Zekvolt es un proyecto académico de regulación eléctrica residencial. El equipo de desarrollo actúa como responsable del tratamiento de los datos descritos en esta política.',
  },
  {
    title: 'Datos que tratamos',
    body:
      'Correo electrónico, departamento o ciudad, estrato socioeconómico, empresa distribuidora, electrodomésticos registrados (nombre, horas de uso y cantidad) y lecturas del medidor que decidas guardar.',
  },
  {
    title: 'Para qué los usamos',
    body:
      'Calcular tu consumo mensual, estimar la factura en pesos, mostrarte el ranking de aparatos y darte consejos de ahorro. No usamos tus datos para publicidad ni los vendemos a terceros.',
  },
  {
    title: 'Fotos enviadas a la IA',
    body:
      'Cuando escaneas la etiqueta de un electrodoméstico, la imagen se envía a NVIDIA NIM únicamente para identificar el aparato y leer su potencia. La foto no se guarda en la aplicación ni en la base de datos; se descarta al terminar el análisis.',
  },
  {
    title: 'Seguridad',
    body:
      'La información se almacena en Supabase con Row Level Security (RLS): cada usuario solo puede consultar y modificar sus propios datos. La comunicación se hace por HTTPS y las credenciales se gestionan como variables de entorno.',
  },
  {
    title: 'Tus derechos',
    body:
      'De acuerdo con la Ley 1581 de 2012, puedes conocer, actualizar, rectificar y suprimir tus datos, así como revocar la autorización. Puedes hacerlo desde Ajustes o eliminando tu cuenta.',
  },
  {
    title: 'Conservación',
    body:
      'Conservamos tus datos mientras mantengas la cuenta. Si la eliminas, se borran el perfil y los electrodomésticos asociados.',
  },
];

export function PrivacyPolicyModal({ visible, onClose }: PrivacyPolicyModalProps) {
  const { theme } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: theme.overlay, justifyContent: 'flex-end' }}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Cerrar política de privacidad"
        />
        <View
          accessibilityViewIsModal
          style={{
            height: '88%',
            backgroundColor: theme.surface,
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            paddingHorizontal: 20,
            paddingTop: 14,
            paddingBottom: 20,
          }}
        >
          <View style={{ alignItems: 'center', paddingBottom: 12 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: theme.border }} />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <Text style={{ flex: 1, fontSize: 19, fontWeight: '800', color: theme.text }}>
              Política de privacidad
            </Text>
            <TouchableOpacity
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              hitSlop={8}
              style={{ padding: 8 }}
            >
              <Icon name="x" size={20} color={theme.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
            <Text style={{ fontSize: 12, color: theme.textMuted, marginBottom: 16 }}>
              Tratamiento de datos personales conforme a la Ley 1581 de 2012.
            </Text>

            {SECTIONS.map(section => (
              <View key={section.title} style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: theme.cyan, marginBottom: 4 }}>
                  {section.title}
                </Text>
                <Text style={{ fontSize: 13, color: theme.text, lineHeight: 20 }}>{section.body}</Text>
              </View>
            ))}

            <Text style={{ fontSize: 12, color: theme.textMuted, lineHeight: 18 }}>
              Al marcar la casilla de aceptación autorizas el tratamiento de tus datos para las finalidades
              descritas. Puedes retirar tu consentimiento en cualquier momento.
            </Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export default PrivacyPolicyModal;
