import { Slot, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { COLORS } from '../constants/api';
import { AuthProvider, useAuth } from '../context/AuthContext';

function RootLayoutNav() {
  const { kullaniciId, isLoading } = useAuth();
  const segments = useSegments(); 
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    // TypeScript için güvenli hale getiriyoruz
    const currentSegments = segments as string[];

    const inTabsGroup = currentSegments[0] === '(tabs)';
    
    // ✅ DÜZELTİLEN KISIM BURASI:
    // Artık hem 'login' hem de 'register' sayfaları HALKA AÇIK kabul ediliyor.
    const inPublicGroup = currentSegments[0] === 'login' || currentSegments[0] === 'register';

    if (!kullaniciId) {
      // Kullanıcı giriş yapmamışsa
      // Eğer halka açık bir yerde (Login veya Register) değilse, Login'e at.
      if (!inPublicGroup) {
        router.replace('/login');
      }
    } else if (kullaniciId) {
      // Kullanıcı giriş yapmışsa
      // Eğer halka açık bir yerdeyse (Login veya Register), onu içeri (Tablara) al.
      if (inPublicGroup) {
        router.replace('/(tabs)');
      }
    }
  }, [kullaniciId, isLoading, segments]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f1f5f9' }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Slot />
    </>
  );
}

 export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
} 