import { FontAwesome5 } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
// SafeAreaView uyarısı için doğrusu budur:
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { API_URL, COLORS } from '../constants/api';
import { useAuth } from '../context/AuthContext';

export default function OdemeScreen() {
  const router = useRouter();
  const { paketTipi } = useLocalSearchParams();
  const { kullaniciId } = useAuth(); // AuthContext'ten refresh fonksiyonun varsa buraya ekle
  
  const [yukleniyor, setYukleniyor] = useState(true);
  const [htmlIcerik, setHtmlIcerik] = useState<string | null>(null);

  const fiyat = paketTipi === 'Yıllık' ? '890' : '99';

  useEffect(() => {
    odemeBaslat();
  }, []);

  const odemeBaslat = async () => {
    try {
      const response = await fetch(`${API_URL}/odeme-baslat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kullaniciId: kullaniciId,
          paketTipi: paketTipi,
          fiyat: fiyat
        }),
      });

      const json = await response.json();

      if (response.ok && json.success) {
        const tamHtml = `
          <!DOCTYPE html>
          <html>
            <head>
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <style>body { display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; background: #f8fafc; }</style>
            </head>
            <body>
              <div id="iyzipay-checkout-form" class="responsive"></div>
              ${json.htmlContent} 
            </body>
          </html>
        `;
        setHtmlIcerik(tamHtml);
      } else {
        Alert.alert("Hata", json.message || "Ödeme başlatılamadı.");
        router.back();
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Hata", "Bağlantı sorunu.");
      router.back();
    } finally {
      setYukleniyor(false);
    }
  };

  const handleWebViewNavigation = (event: any) => {
    const url = event.url;
    
    // Başarılı URL yakalandığında
    if (url.includes('odeme-sonuc')) {
      Alert.alert(
        "Başarılı! 🎉", 
        "Ödemeniz alındı. Değişikliklerin görünmesi için lütfen uygulamayı yenileyin veya tekrar giriş yapın.", 
        [
          { 
            text: "Tamam", 
            onPress: () => {
              // Profil sayfasına atıp oradan yenilenmesini sağlayabiliriz
              // En sağlıklısı kullanıcıyı ana sayfaya yönlendirmek
              router.replace('/(tabs)'); 
            } 
          }
        ]
      );
    }
  };

  if (yukleniyor) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Ödeme sayfası hazırlanıyor...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <FontAwesome5 name="arrow-left" size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Güvenli Ödeme</Text>
        <View style={{ width: 40 }} />
      </View>

      {htmlIcerik ? (
        <WebView
          originWhitelist={['*']}
          source={{ html: htmlIcerik }}
          style={{ flex: 1 }}
          onNavigationStateChange={handleWebViewNavigation}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
          renderLoading={() => (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
          )}
        />
      ) : (
        <View style={styles.center}>
            <Text>Form yüklenemedi.</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    paddingTop: 10, paddingBottom: 15, paddingHorizontal: 20,
    backgroundColor: 'white', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderBottomWidth: 1, borderBottomColor: '#e2e8f0', zIndex: 10
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  backButton: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, color: '#64748b' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' }
});