// ─── src/screens/auth/VerifyEmailScreen.tsx ────────────────────────────
// Verificación por código de 6 dígitos (confirmación de correo y recuperación).

import React, { useState } from 'react';
import { ScrollView, TouchableOpacity, View, KeyboardAvoidingView, Platform } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text } from '@/components/ui/AppText';
import { Button, Input } from '@/components/ui';
import Icon from '@/components/icons/Icon';
import { showAppAlert } from '@/components/ui/AppAlert';
import { useTheme } from '@/styles/theme';
import {
  resendConfirmationEmail,
  sendPasswordResetEmail,
  updatePassword,
  verifyRecoveryOtp,
  verifySignupOtp,
} from '@/services/auth.service';
import { ZekvoltError } from '@/types';
import type { AuthStackParamList } from '@/types';

type VerifyEmailProps = NativeStackScreenProps<AuthStackParamList, 'VerifyEmail'> & {
  onAuthenticated?: (userId: string) => void;
};

export default function VerifyEmailScreen({ route, navigation, onAuthenticated }: VerifyEmailProps) {
  const { email, type } = route.params;
  const { theme } = useTheme();

  const isRecovery = type === 'recovery';

  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendDone, setResendDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const canSubmit = code.trim().length >= 6 && (!isRecovery || (password.length >= 6 && password === confirmPassword));

  const handleVerify = async () => {
    if (!canSubmit) {
      if (isRecovery && password.length < 6) {
        setErrorMsg('La nueva contraseña debe tener al menos 6 caracteres.');
      } else if (isRecovery && password !== confirmPassword) {
        setErrorMsg('Las contraseñas no coinciden.');
      } else {
        setErrorMsg('Escribe el código de 6 dígitos que enviamos a tu correo.');
      }
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      if (isRecovery) {
        const { data: recoveredUser, error: verifyError } = await verifyRecoveryOtp(email, code.trim());
        if (verifyError) throw verifyError;

        const { error: passwordError } = await updatePassword(password);
        if (passwordError) throw passwordError;

        if (recoveredUser?.id) {
          onAuthenticated?.(recoveredUser.id);
        }

        showAppAlert(
          'Contraseña actualizada',
          'Tu contraseña se cambió correctamente. Ya puedes usar Zekvolt con la nueva contraseña.'
        );
      } else {
        const { data: verifiedUser, error } = await verifySignupOtp(email, code.trim());
        if (error) throw error;
        if (verifiedUser?.id) {
          onAuthenticated?.(verifiedUser.id);
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof ZekvoltError ? err.message : 'No se pudo verificar el código.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setErrorMsg('');
    const { error } = isRecovery
      ? await sendPasswordResetEmail(email)
      : await resendConfirmationEmail(email);
    setResending(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setResendDone(true);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1, backgroundColor: theme.bg }}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: 50 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Volver"
            style={{
              backgroundColor: theme.card,
              borderWidth: 1,
              borderColor: theme.border,
              borderRadius: 10,
              padding: 8,
            }}
          >
            <Icon name="arrowLeft" size={18} color={theme.text} />
          </TouchableOpacity>
          <Text style={{ fontSize: 20, fontWeight: '700', color: theme.text }}>
            {isRecovery ? 'Recuperar contraseña' : 'Confirma tu correo'}
          </Text>
        </View>

        <Text style={{ fontSize: 14, color: theme.textMuted, lineHeight: 21, marginBottom: 24 }}>
          {isRecovery
            ? `Si ${email} está registrado, recibirás un código de 6 dígitos. Escríbelo junto con tu nueva contraseña.`
            : `Enviamos un código de 6 dígitos a ${email}. Escríbelo para activar tu cuenta.`}
        </Text>

        {errorMsg ? (
          <View
            style={{
              backgroundColor: theme.redDim,
              borderWidth: 1,
              borderColor: theme.redMid,
              borderRadius: 10,
              padding: 12,
              marginBottom: 16,
              flexDirection: 'row',
              gap: 8,
              alignItems: 'center',
            }}
          >
            <Icon name="info" size={15} color={theme.red} />
            <Text style={{ color: theme.red, fontSize: 13, flex: 1 }}>{errorMsg}</Text>
          </View>
        ) : null}

        <Input
          label="Código de verificación"
          icon="lock"
          type="numeric"
          value={code}
          onChange={setCode}
          placeholder="123456"
          maxLength={6}
          returnKeyType={isRecovery ? 'next' : 'go'}
          onSubmitEditing={isRecovery ? undefined : handleVerify}
        />

        {isRecovery && (
          <>
            <Input
              label="Nueva contraseña"
              icon="lock"
              type="password"
              value={password}
              onChange={setPassword}
              placeholder="Mín. 6 caracteres"
              returnKeyType="next"
            />
            <Input
              label="Confirmar contraseña"
              icon="lock"
              type="password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Repite la contraseña"
              returnKeyType="go"
              onSubmitEditing={handleVerify}
            />
          </>
        )}

        <Button onPress={handleVerify} disabled={loading} style={{ marginTop: 8 }}>
          {loading ? (
            <Text style={{ color: theme.bg, fontSize: 15, fontWeight: '700' }}>
              {isRecovery ? 'Cambiando contraseña...' : 'Verificando...'}
            </Text>
          ) : (
            <>
              <Icon name="check" size={18} color={theme.bg} />
              <Text style={{ color: theme.bg, fontSize: 15, fontWeight: '700' }}>
                {isRecovery ? 'Cambiar contraseña' : 'Verificar cuenta'}
              </Text>
            </>
          )}
        </Button>

        <TouchableOpacity
          onPress={handleResend}
          disabled={resending || resendDone}
          accessibilityRole="button"
          accessibilityLabel="Reenviar código"
          style={{ alignSelf: 'center', marginTop: 20, paddingVertical: 8 }}
        >
          <Text style={{ color: theme.cyan, fontSize: 13, fontWeight: '600' }}>
            {resendDone ? 'Código reenviado ✓' : resending ? 'Enviando...' : 'Reenviar código'}
          </Text>
        </TouchableOpacity>

        <Text style={{ fontSize: 12, color: theme.textSub, textAlign: 'center', marginTop: 16, lineHeight: 18 }}>
          El código expira en 1 hora. Si no lo encuentras, revisa la carpeta de spam o reenvíalo.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
