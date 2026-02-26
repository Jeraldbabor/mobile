import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, View, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/context/auth';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { user } = useAuth();
  const isDark = colorScheme === 'dark';
  const activeColor = Colors[colorScheme ?? 'light'].tint;
  const inactiveColor = isDark ? '#94A3B8' : '#94A3B8';

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: activeColor,
        tabBarInactiveTintColor: inactiveColor,
        headerShown: false,
        tabBarShowLabel: false,
        tabBarButton: HapticTab,
        tabBarBackground: () => (
          <BlurView
            tint={isDark ? 'dark' : 'light'}
            intensity={80}
            style={StyleSheet.absoluteFill}
          />
        ),
        tabBarStyle: {
          position: 'absolute',
          bottom: Platform.OS === 'ios' ? 32 : 24,
          left: 24,
          right: 24,
          elevation: 0,
          backgroundColor: isDark ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.9)',
          borderRadius: 40,
          height: 64,
          paddingHorizontal: 8,
          borderWidth: 1,
          borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 16 },
          shadowOpacity: isDark ? 0.3 : 0.1,
          shadowRadius: 32,
          overflow: 'hidden', // to contain the blur view within the borderRadius
        },
        tabBarItemStyle: {
          paddingTop: Platform.OS === 'ios' ? 16 : 0,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <View style={{ alignItems: 'center', justifyContent: 'center' }}>
              <IconSymbol size={26} name="house.fill" color={color} />
              {focused && <View style={{ position: 'absolute', bottom: -12, width: 4, height: 4, borderRadius: 2, backgroundColor: color }} />}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Notifications',
          tabBarIcon: ({ color, focused }) => (
            <View style={{ alignItems: 'center', justifyContent: 'center' }}>
              <IconSymbol size={26} name="bell.fill" color={color} />
              {focused && <View style={{ position: 'absolute', bottom: -12, width: 4, height: 4, borderRadius: 2, backgroundColor: color }} />}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="attendance"
        options={{
          title: 'Attendance',
          tabBarIcon: ({ color, focused }) => (
            <View style={{ alignItems: 'center', justifyContent: 'center' }}>
              <IconSymbol size={26} name="list.clipboard.fill" color={color} />
              {focused && <View style={{ position: 'absolute', bottom: -12, width: 4, height: 4, borderRadius: 2, backgroundColor: color }} />}
            </View>
          ),
          // Only show for teacher/principal roles
          href: (user?.role === 'teacher' || user?.role === 'principal') ? '/attendance' : null,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <View style={{ alignItems: 'center', justifyContent: 'center' }}>
              <IconSymbol size={26} name="person.fill" color={color} />
              {focused && <View style={{ position: 'absolute', bottom: -12, width: 4, height: 4, borderRadius: 2, backgroundColor: color }} />}
            </View>
          ),
        }}
      />
      {/* Hide the explore tab */}
      <Tabs.Screen name="explore" options={{ href: null }} />
    </Tabs>
  );
}
