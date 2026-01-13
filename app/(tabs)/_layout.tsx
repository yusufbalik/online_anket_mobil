import { FontAwesome } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { COLORS } from '../../constants/api';

 export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabBarLabel,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Anketler',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? styles.activeIconContainer : undefined}>
              <FontAwesome name="home" size={22} color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="ekle"
        options={{
          title: 'Ekle',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.addButton, focused && styles.addButtonActive]}>
              <FontAwesome name="plus" size={24} color="white" />
            </View>
          ),
          tabBarLabel: () => null,
        }}
      />
      <Tabs.Screen
        name="profil"
        options={{
          title: 'Profilim',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? styles.activeIconContainer : undefined}>
              <FontAwesome name="user" size={22} color={color} />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: { backgroundColor: COLORS.cardBg, borderTopWidth: 1, borderTopColor: COLORS.border, paddingBottom: Platform.OS === 'ios' ? 24 : 8, paddingTop: 8, height: Platform.OS === 'ios' ? 88 : 65, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 8 },
  tabBarLabel: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  activeIconContainer: { backgroundColor: COLORS.primaryLight, padding: 8, borderRadius: 12 },
  addButton: { width: 56, height: 56, backgroundColor: COLORS.primary, borderRadius: 28, justifyContent: 'center', alignItems: 'center', marginBottom: Platform.OS === 'ios' ? 20 : 24, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 6 },
  addButtonActive: { backgroundColor: '#ea580c', transform: [{ scale: 1.05 }] },
});