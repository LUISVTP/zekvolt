// ─── src/navigation/RootNavigator.tsx ─────────────────────────────────────
// Navegador raíz que maneja el estado de autenticación

import { showAppAlert } from '@/components/ui/AppAlert';
import React, { useState, useEffect, useCallback } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaView, StatusBar } from 'react-native';
import { useTheme } from '@/styles/theme';
import { useTutorial } from '@/components/tutorial/TutorialOverlay';
import { getSession, onAuthChange, signOut } from '@/services/auth.service';
import { getProfile, updateProfile } from '@/services/profile.service';
import { addAppliance, getAppliances, removeAppliance } from '@/services/appliance.service';
import type { Profile, Appliance, Session } from '@/types';
import AuthNavigator from './AuthNavigator';
import MainTabNavigator from './MainTabNavigator';
import { navigationRef } from './navigationRef';

// Navega al onboarding cuando el contenedor aún no está montado.
function goToSetup(userId: string, attempt = 0) {
  if (navigationRef.isReady()) {
    try {
      (navigationRef.reset as unknown as (state: object) => void)({
        index: 0,
        routes: [{ name: 'Setup', params: { userId } }],
      });
      return;
    } catch {
      // se reintenta abajo
    }
  }
  if (attempt < 6) {
    setTimeout(() => goToSetup(userId, attempt + 1), 150);
  }
}

function RootNavigatorInner() {
  const { dark: darkMode } = useTheme();
  const { showTutorialIfNeeded } = useTutorial();

  const [screen, setScreen] = useState<'splash' | 'auth' | 'main'>('splash');
  const [authInitial, setAuthInitial] = useState<'Login' | 'Setup'>('Login');
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [authKey, setAuthKey] = useState(0);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [appliances, setAppliances] = useState<Appliance[]>([]);
  const [initializing, setInitializing] = useState(true);

  const loadUserData = useCallback(async (userId: string) => {
    try {
      const { data: profileData, error: profileError } = await getProfile(userId);
      if (profileError) throw profileError;

      if (profileData) {
        setProfile(profileData);
        const { data: appData, error: appError } = await getAppliances(userId);
        if (appError) throw appError;
        setAppliances(appData || []);
        setScreen('main');
      } else {
        // Sin perfil: el usuario necesita completar el onboarding (Setup)
        setAuthInitial('Setup');
        setPendingUserId(userId);
        setAuthKey(key => key + 1);
        setScreen('auth');
        goToSetup(userId);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
      setAuthInitial('Login');
      setAuthKey(key => key + 1);
      setScreen('auth');
    }
  }, []);

  // Cargar sesión al iniciar
  // Mostrar el tutorial la primera vez que se entra a la app
  useEffect(() => {
    if (screen === 'main') {
      showTutorialIfNeeded(session?.user.id);
    }
  }, [screen, session, showTutorialIfNeeded]);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      const { data, error } = await getSession();
      if (!mounted) return;

      if (error) {
        console.error('Error getting session:', error);
      }

      if (data) {
        setSession(data);
        await loadUserData(data.user.id);
      } else {
        setAuthInitial('Login');
        setAuthKey(key => key + 1);
        setScreen('auth');
      }
      setInitializing(false);
    };

    init();

    // Escuchar cambios de autenticación.
    // El callback debe ser síncrono: hacer consultas a Supabase dentro de él
    // puede bloquear el cambio de sesión. Por eso loadUserData se difiere.
    const { data: { subscription } } = onAuthChange((event, newSession) => {
      if (!mounted) return;
      setSession(newSession);

      if (event === 'SIGNED_OUT') {
        setProfile(null);
        setAppliances([]);
        setAuthInitial('Login');
        setAuthKey(key => key + 1);
        setScreen('auth');
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleLogout = useCallback(async () => {
    await signOut();
  }, []);

  const handleAddAppliance = useCallback(async (applianceData: { name: string; hours: number; qty: number }) => {
    if (!session?.user.id) return false;
    const { error } = await addAppliance(session.user.id, applianceData);
    if (error) {
      showAppAlert('No se pudo agregar', error.message);
      return false;
    }
    await loadUserData(session.user.id);
    return true;
  }, [session, loadUserData]);

  const handleRemoveAppliance = useCallback(async (applianceId: string) => {
    if (!session?.user.id) return;
    const { error } = await removeAppliance(applianceId);
    if (error) {
      showAppAlert('No se pudo eliminar', error.message);
      return;
    }
    await loadUserData(session.user.id);
  }, [session, loadUserData]);

  const handleUpdateProfile = useCallback(async (data: { city: string; estrato: number; company: string }) => {
    if (!session?.user.id) {
      throw new Error('No hay una sesión activa.');
    }
    const { data: updated, error } = await updateProfile(session.user.id, data);
    if (error) throw error;
    if (updated) setProfile(updated);
  }, [session]);

  // ─── Render según estado ──────────────────────────────────────────────
  if (screen === 'splash') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#0a0c0e' }}>
        {/* Splash se renderiza dentro del AuthNavigator */}
      </SafeAreaView>
    );
  }

  return (
    <NavigationContainer ref={navigationRef}>
      {screen === 'auth' ? (
        <AuthNavigator
          key={`auth-${authKey}`}
          initialRouteName={authInitial}
          userId={pendingUserId ?? undefined}
          onSetupComplete={uid => loadUserData(uid)}
          onAuthenticated={loadUserData}
        />
      ) : (
        <>
          <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />
          <MainTabNavigator
            userId={session?.user.id!}
            userEmail={session?.user.email!}
            profile={profile!}
            appliances={appliances}
            onAddAppliance={handleAddAppliance}
            onRemoveAppliance={handleRemoveAppliance}
            onLogout={handleLogout}
            onUpdateProfile={handleUpdateProfile}
          />
        </>
      )}
    </NavigationContainer>
  );
}

export default function RootNavigator() {
  return <RootNavigatorInner />;
}
