import { useSafeAreaInsets } from 'react-native-safe-area-context';
import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StyleSheet, Platform, View } from 'react-native';
import { PEOPLE_EXPERIENCE_CHROME } from '@promorang/shared';

import { Colors as DesignColors } from '@/constants/DesignTokens';
import { useColorScheme } from '@/components/useColorScheme';
import { AppHeader } from '@/components/AppHeader';
import { useReduceTransparency } from '@/hooks/useReduceTransparency';

function TabBarIcon(props: {
  name: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
}) {
  return <Ionicons size={24} style={{ marginBottom: -3 }} {...props} />;
}

export default function TabLayout() {
  const bottom = Math.max(10, useSafeAreaInsets().bottom);
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const reduceTransparency = useReduceTransparency();

  return (
    <Tabs backBehavior="history"
      screenOptions={{
        tabBarActiveTintColor: DesignColors.primary,
        tabBarInactiveTintColor: DesignColors.gray[300],
        tabBarHideOnKeyboard: true,
        headerShown: true,
        header: ({ options }) => <AppHeader title={options.title} />,
        headerStyle: {
          backgroundColor: isDark ? DesignColors.black : DesignColors.white,
          borderBottomWidth: 0,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTitleStyle: {
          fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif-medium',
          fontWeight: 'bold',
          fontSize: 18,
          color: isDark ? DesignColors.white : DesignColors.black,
        },
        tabBarStyle: {
          backgroundColor: reduceTransparency ? DesignColors.black : DesignColors.darkGlass,
          position: 'absolute',
          elevation: 0,
          height: 60 + bottom,
          paddingBottom: bottom,
          paddingTop: 8,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: DesignColors.border,
        },
        tabBarBackground: () => reduceTransparency ? null : (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: DesignColors.darkGlass }]} />
        ),
      }}>
      <Tabs.Screen name="index" options={{
        title: 'Home', headerShown: false,
        tabBarIcon: ({ color }) => <TabBarIcon name="home" color={color} />,
      }} />
      <Tabs.Screen name="people" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="discover" options={{
        title: 'Discover',
        tabBarIcon: ({ color }) => <TabBarIcon name="search" color={color} />,
      }} />
      <Tabs.Screen name="shop" options={{ href: null }} />
      <Tabs.Screen name="propose" options={{ href: null }} />
      <Tabs.Screen
        name="post"
        options={{
          title: 'Ask / Post',
          tabBarAccessibilityLabel: 'Ask or post',
          tabBarIcon: () => (
            <Ionicons name="add-circle" size={34} color={DesignColors.primary} />
          ),
        }}
      />
      <Tabs.Screen name="rewards" options={{ href: null }} />
      <Tabs.Screen name="dashboard" options={{ href: null }} />
      <Tabs.Screen name="earn" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="promoshare" options={{ href: null }} />
      <Tabs.Screen
        name="card"
        options={{
          title: PEOPLE_EXPERIENCE_CHROME.card.label,
          headerTitle: 'PromoCard',
          headerShown: false,
          tabBarAccessibilityLabel: `${PEOPLE_EXPERIENCE_CHROME.card.label}: ${PEOPLE_EXPERIENCE_CHROME.card.humanQuestion}`,
          tabBarIcon: ({ color }) => <TabBarIcon name="card" color={color} />,
        }}
      />
      <Tabs.Screen name="vault" options={{
        title: 'Vault',
        tabBarIcon: ({ color }) => <TabBarIcon name="grid" color={color} />,
      }} />
    </Tabs>
  );
}
