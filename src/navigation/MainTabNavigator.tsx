// ─── src/navigation/MainTabNavigator.tsx ─────────────────────────────────
// Navegador principal con bottom tabs

import React from 'react';
import { BottomTabBar, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/styles/theme';
import Icon, { type IconName } from '@/components/icons/Icon';
import HomeScreen from '@/screens/main/HomeScreen';
import AppliancesScreen from '@/screens/main/AppliancesScreen';
import ScanScreen from '@/screens/main/ScanScreen';
import MeterScreen from '@/screens/main/MeterScreen';
import SettingsScreen from '@/screens/main/SettingsScreen';
import { useTourTarget } from '@/components/tutorial/TourTarget';

type MainTabParamList = {
  Home: undefined;
  Appliances: undefined;
  Scan: undefined;
  Meter: undefined;
  Settings: undefined;
};

const MainTab = createBottomTabNavigator<MainTabParamList>();

interface MainTabNavigatorProps {
  userId: string;
  userEmail: string;
  profile: any;
  appliances: any[];
  onAddAppliance: (data: { name: string; hours: number; qty: number }) => Promise<boolean>;
  onRemoveAppliance: (id: string) => Promise<void>;
  onLogout: () => void;
  onUpdateProfile: (profile: any) => void;
}

export function MainTabNavigator({
  userId,
  userEmail,
  profile,
  appliances,
  onAddAppliance,
  onRemoveAppliance,
  onLogout,
  onUpdateProfile,
}: MainTabNavigatorProps) {
  const { theme, dark: darkMode, fontScale } = useTheme();
  const tabBarRef = useTourTarget('tabbar');

  const tabLabels: Record<keyof MainTabParamList, string> = {
    Home: 'Inicio',
    Appliances: 'Aparatos',
    Scan: 'Escanear',
    Meter: 'Medidor',
    Settings: 'Ajustes',
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.bg }}>
    <MainTab.Navigator
      tabBar={props => (
        <View ref={tabBarRef} collapsable={false}>
          <BottomTabBar {...props} />
        </View>
      )}
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarLabel: tabLabels[route.name],
        tabBarAccessibilityLabel: tabLabels[route.name],
        tabBarActiveTintColor: theme.cyan,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopWidth: 1,
          borderTopColor: theme.border,
          paddingBottom: 8,
          height: 70,
        },
        tabBarLabelStyle: {
          fontSize: Math.round(10 * fontScale),
          fontWeight: '600' as const,
          marginTop: 2,
        },
        tabBarIcon: ({ focused, color }) => {
          const icons: Record<string, IconName> = {
            Home: 'activity',
            Appliances: 'grid',
            Scan: 'camera',
            Meter: 'zap',
            Settings: 'settings',
          };
          return <Icon name={icons[route.name] ?? 'activity'} size={focused ? 24 : 22} color={color} />;
        },
      })}
    >
      <MainTab.Screen
        name="Home">
        {() => <HomeScreen profile={profile} appliances={appliances} />}
      </MainTab.Screen>
      <MainTab.Screen
        name="Appliances">
        {() => <AppliancesScreen profile={profile} appliances={appliances} onAddAppliance={onAddAppliance} onRemoveAppliance={onRemoveAppliance} />}
      </MainTab.Screen>
      <MainTab.Screen
        name="Scan">
        {() => <ScanScreen profile={profile} onAddAppliance={onAddAppliance} />}
      </MainTab.Screen>
      <MainTab.Screen
        name="Meter">
        {() => <MeterScreen profile={profile} appliances={appliances} />}
      </MainTab.Screen>
      <MainTab.Screen
        name="Settings">
        {() => <SettingsScreen profile={profile} userEmail={userEmail} onLogout={onLogout} onUpdateProfile={onUpdateProfile} />}
      </MainTab.Screen>
    </MainTab.Navigator>
    </SafeAreaView>
  );
}

export default MainTabNavigator;
