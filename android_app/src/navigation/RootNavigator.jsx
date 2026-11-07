import React, { useState, useEffect } from 'react';
import { View, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTranslation } from 'react-i18next';
import { PreferencesStorage } from '../storage/preferencesStorage';

import LoginScreen from '../screens/LoginScreen';
import DashboardScreen from '../screens/DashboardScreen';
import AlertDetailsScreen from '../screens/AlertDetailsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ServerConfigScreen from '../screens/ServerConfigScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

export const navigationRef = React.createRef();

function MainTabs({ onLogout }) {
  const { t } = useTranslation();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#2563EB',
        tabBarInactiveTintColor: '#64748B',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E2E8F0',
          height: 60,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: t('dashboard.title'),
          tabBarIcon: ({ color, focused }) => (
            <Text style={{ fontSize: focused ? 22 : 18 }}>🚨</Text>
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        options={{
          tabBarLabel: t('settings.title'),
          tabBarIcon: ({ color, focused }) => (
            <Text style={{ fontSize: focused ? 22 : 18 }}>⚙️</Text>
          ),
        }}
      >
        {(props) => <SettingsScreen {...props} onLogout={onLogout} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const [isAuthenticated, setIsAuthenticated] = useState(null);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = await PreferencesStorage.getAuthToken();
    setIsAuthenticated(!!token);
  };

  if (isAuthenticated === null) {
    return null; // Splash / loading
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        {!isAuthenticated ? (
          <>
            <Stack.Screen name="Login">
              {(props) => (
                <LoginScreen {...props} onLoginSuccess={() => setIsAuthenticated(true)} />
              )}
            </Stack.Screen>
            <Stack.Screen
              name="ServerConfig"
              component={ServerConfigScreen}
              options={{
                headerShown: true,
                title: 'Server Settings',
                headerStyle: { backgroundColor: '#FFFFFF' },
                headerTintColor: '#0F172A',
                headerShadowVisible: false,
              }}
            />
          </>
        ) : (
          <>
            <Stack.Screen name="MainTabs">
              {() => <MainTabs onLogout={() => setIsAuthenticated(false)} />}
            </Stack.Screen>
            <Stack.Screen
              name="AlertDetails"
              component={AlertDetailsScreen}
              options={{
                headerShown: true,
                title: 'Alert Details',
                headerStyle: { backgroundColor: '#FFFFFF' },
                headerTintColor: '#0F172A',
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="ServerConfig"
              component={ServerConfigScreen}
              options={{
                headerShown: true,
                title: 'Server Settings',
                headerStyle: { backgroundColor: '#FFFFFF' },
                headerTintColor: '#0F172A',
                headerShadowVisible: false,
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

