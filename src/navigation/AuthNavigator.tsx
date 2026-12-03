// ─── src/navigation/AuthNavigator.tsx ────────────────────────────────────
// Navegador de autenticación (Login, Register, Setup)

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import LoginScreen from '@/screens/auth/LoginScreen';
import RegisterScreen from '@/screens/auth/RegisterScreen';
import SetupScreen from '@/screens/auth/SetupScreen';
import SplashScreen from '@/screens/auth/SplashScreen';
import VerifyEmailScreen from '@/screens/auth/VerifyEmailScreen';
import type { AuthStackParamList } from '@/types';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();

function SplashRoute({ navigation }: NativeStackScreenProps<AuthStackParamList, 'Splash'>) {
  return <SplashScreen onDone={() => navigation.replace('Login')} />;
}

interface AuthNavigatorProps {
  initialRouteName?: 'Splash' | 'Login' | 'Setup';
  userId?: string;
  onSetupComplete?: (userId: string) => void;
  onAuthenticated?: (userId: string) => void;
}

export function AuthNavigator({ initialRouteName = 'Splash', userId, onSetupComplete, onAuthenticated }: AuthNavigatorProps) {
  return (
    <AuthStack.Navigator initialRouteName={initialRouteName} screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Splash" component={SplashRoute} />
      <AuthStack.Screen name="Login">
        {(props: NativeStackScreenProps<AuthStackParamList, 'Login'>) => (
          <LoginScreen {...props} onAuthenticated={onAuthenticated} />
        )}
      </AuthStack.Screen>
      <AuthStack.Screen name="Register">
        {(props: NativeStackScreenProps<AuthStackParamList, 'Register'>) => (
          <RegisterScreen {...props} onAuthenticated={onAuthenticated} />
        )}
      </AuthStack.Screen>
      <AuthStack.Screen name="VerifyEmail">
        {(props: NativeStackScreenProps<AuthStackParamList, 'VerifyEmail'>) => (
          <VerifyEmailScreen {...props} onAuthenticated={onAuthenticated} />
        )}
      </AuthStack.Screen>
      <AuthStack.Screen name="Setup">
        {(props: NativeStackScreenProps<AuthStackParamList, 'Setup'>) => (
          <SetupScreen
            {...props}
            userId={props.route.params?.userId ?? userId}
            onSetupComplete={onSetupComplete}
          />
        )}
      </AuthStack.Screen>
    </AuthStack.Navigator>
  );
}

export default AuthNavigator;