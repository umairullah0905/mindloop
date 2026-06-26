import { Tabs } from 'expo-router';
import React from 'react';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        headerShown: false,
        // ⬇️ This hides the bottom bar completely ⬇️
        tabBarStyle: { display: 'none' }, 
      }}>
      
      <Tabs.Screen
        name="index"
        options={{
          title: 'Revisions',
          // We don't need an icon since the bar is hidden
        }}
      />
    </Tabs>
  );
}