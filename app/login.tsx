import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View
} from 'react-native';
import { API_URL } from '../constants/api';
import { useAuth } from '../context/AuthContext';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [yukleniyor, setYukleniyor] = useState(false);
  const [focusedInput, setFocusedInput] = useState<string | null>(null);

  const girisYap = async () => {
    // 1. Basit Validasyon
    if (!username || !password) {
      return Alert.alert("Eksik Bilgi", "Lütfen kullanıcı adı ve şifrenizi girin.");
    }

    console.log("Giriş işlemi başlatılıyor...", { username, API_URL });
    setYukleniyor(true);

    try {
      // 2. API İsteği
      const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      console.log("Sunucu yanıt durumu:", response.status);
      const textResponse = await response.text();
      console.log("Sunucu cevabı (raw):", textResponse);

      try {
        const json = JSON.parse(textResponse);
        
        if (response.ok && json.success) {
          console.log("Giriş başarılı! Context güncelleniyor...");
          
          // 3. Kritik Nokta: Context'i güncelle.
          // Yönlendirmeyi _layout.tsx dosyasındaki 'Trafik Polisi' yapacak.
          await login(json.id.toString());
          
        } else {
          Alert.alert("Giriş Başarısız", json.message || "Kullanıcı adı veya şifre hatalı!");
        }
      } catch (jsonError) {
        console.error("JSON Hatası:", jsonError);
        Alert.alert("Hata", "Sunucudan geçersiz veri geldi.");
      }
    } catch (error) {
      console.error("Bağlantı Hatası:", error);
      Alert.alert("Bağlantı Hatası", "Sunucuya ulaşılamıyor. İnternetinizi kontrol edin.");
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <View style={styles.loginKutusu}>
          {/* İkon Kutusu */}
          <View style={styles.iconBox}>
            <FontAwesome5 name="fingerprint" size={32} color="#f97316" />
          </View>

          {/* Başlıklar */}
          <Text style={styles.baslik}>Hoş Geldiniz</Text>
          <Text style={styles.altBaslik}>Devam etmek için giriş yapın.</Text>

          {/* Kullanıcı Adı Input */}
          <TextInput 
            style={[styles.input, focusedInput === 'username' && styles.inputFocused]}
            placeholder="Kullanıcı Adı" 
            placeholderTextColor="#94a3b8"
            value={username} 
            onChangeText={setUsername} 
            autoCapitalize="none"
            onFocus={() => setFocusedInput('username')}
            onBlur={() => setFocusedInput(null)}
          />

          {/* Şifre Input */}
          <TextInput 
            style={[styles.input, focusedInput === 'password' && styles.inputFocused]}
            placeholder="Şifre" 
            placeholderTextColor="#94a3b8"
            secureTextEntry 
            value={password} 
            onChangeText={setPassword}
            onFocus={() => setFocusedInput('password')}
            onBlur={() => setFocusedInput(null)}
          />

          {/* Giriş Butonu */}
          <TouchableOpacity 
            style={styles.button} 
            onPress={girisYap} 
            disabled={yukleniyor}
            activeOpacity={0.8}
          >
            {yukleniyor ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.buttonText}>GİRİŞ YAP</Text>
            )}
          </TouchableOpacity>

          {/* Kayıt Linki */}
          <TouchableOpacity 
            style={styles.kayitLinkContainer}
            onPress={() => router.push('/register')}
          >
             <Text style={styles.kayitLinkText}>Hesabın yok mu? <Text style={styles.kayitLinkBold}>Kayıt Ol</Text></Text>
          </TouchableOpacity>

        </View>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loginKutusu: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: 'white',
    padding: 32,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.1,
    shadowRadius: 25,
    elevation: 10,
  },
  iconBox: {
    width: 80,
    height: 80,
    backgroundColor: '#fff7ed',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  baslik: {
    color: '#0f172a',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 8,
  },
  altBaslik: {
    color: '#64748b',
    fontSize: 14,
    marginBottom: 32,
    fontWeight: '400',
  },
  input: {
    width: '100%',
    height: 50,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
    fontSize: 16,
    color: '#334155',
  },
  inputFocused: {
    borderColor: '#f97316',
    backgroundColor: '#fff',
  },
  button: {
    width: '100%',
    height: 50,
    backgroundColor: '#f97316',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    shadowColor: "#f97316",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 5,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  kayitLinkContainer: {
    marginTop: 24,
  },
  kayitLinkText: {
    color: '#64748b',
    fontSize: 14,
    fontWeight: '500',
  },
  kayitLinkBold: {
    color: '#f97316',
    fontWeight: '700',
  }
});