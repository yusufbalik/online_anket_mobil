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

export default function RegisterScreen() {
  const router = useRouter();
  
  // HTML formundaki name alanlarına karşılık gelen state'ler
  const [kullaniciAdi, setKullaniciAdi] = useState('');
  const [email, setEmail] = useState('');
  const [sifre, setSifre] = useState('');
  
  const [yukleniyor, setYukleniyor] = useState(false);
  const [focusedInput, setFocusedInput] = useState<string | null>(null);

  const kayitOl = async () => {
    if (!kullaniciAdi || !email || !sifre) {
      return Alert.alert("Eksik Bilgi", "Lütfen tüm alanları doldurun.");
    }

    setYukleniyor(true);
    try {
      // Backend endpoint'ine HTML form yapısına uygun JSON gönderiyoruz
      const response = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          kullaniciAdi: kullaniciAdi, 
          email: email, 
          sifre: sifre 
        }),
      });

      const textResponse = await response.text();
      
      try {
        // Backend'den bazen düz metin, bazen JSON dönebilir, kontrol edelim
        const json = JSON.parse(textResponse);
        
        if (response.ok && json.success) {
          Alert.alert("Başarılı", "Hesabınız oluşturuldu! Giriş yapabilirsiniz.", [
            { text: "Tamam", onPress: () => router.replace('/login') }
          ]);
        } else {
          Alert.alert("Kayıt Başarısız", json.message || "Bir hata oluştu.");
        }
      } catch (e) {
        // Eğer JSON değilse ve response ok ise başarılı sayabiliriz (Backend yapına göre)
        if (response.ok) {
            Alert.alert("Başarılı", "Hesabınız oluşturuldu!", [
                { text: "Giriş Yap", onPress: () => router.replace('/login') }
            ]);
        } else {
            Alert.alert("Hata", textResponse || "Sunucu hatası.");
        }
      }
    } catch (error) {
      Alert.alert("Bağlantı Hatası", "Sunucuya ulaşılamıyor.");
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
        <View style={styles.registerKutusu}>
          {/* İkon Kutusu (HTML: .icon-box) */}
          <View style={styles.iconBox}>
            <FontAwesome5 name="user-plus" size={32} color="#f97316" />
          </View>

          {/* Başlıklar */}
          <Text style={styles.baslik}>Aramıza Katıl</Text>
          <Text style={styles.altBaslik}>Saniyeler içinde hesabını oluştur.</Text>

          {/* Kullanıcı Adı Input */}
          <TextInput 
            style={[styles.input, focusedInput === 'kullaniciAdi' && styles.inputFocused]}
            placeholder="Kullanıcı Adı" 
            placeholderTextColor="#94a3b8"
            value={kullaniciAdi} 
            onChangeText={setKullaniciAdi} 
            autoCapitalize="none"
            onFocus={() => setFocusedInput('kullaniciAdi')}
            onBlur={() => setFocusedInput(null)}
          />

          {/* Email Input */}
          <TextInput 
            style={[styles.input, focusedInput === 'email' && styles.inputFocused]}
            placeholder="E-posta Adresi" 
            placeholderTextColor="#94a3b8"
            value={email} 
            onChangeText={setEmail} 
            keyboardType="email-address"
            autoCapitalize="none"
            onFocus={() => setFocusedInput('email')}
            onBlur={() => setFocusedInput(null)}
          />

          {/* Şifre Input */}
          <TextInput 
            style={[styles.input, focusedInput === 'sifre' && styles.inputFocused]}
            placeholder="Güçlü Bir Şifre" 
            placeholderTextColor="#94a3b8"
            secureTextEntry 
            value={sifre} 
            onChangeText={setSifre}
            onFocus={() => setFocusedInput('sifre')}
            onBlur={() => setFocusedInput(null)}
          />

          {/* Kayıt Butonu */}
          <TouchableOpacity 
            style={styles.button} 
            onPress={kayitOl} 
            disabled={yukleniyor}
            activeOpacity={0.8}
          >
            {yukleniyor ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.buttonText}>HESAP OLUŞTUR</Text>
            )}
          </TouchableOpacity>

          {/* Giriş Linki */}
          <TouchableOpacity 
            style={styles.linkContainer}
            onPress={() => router.push('/login')}
          >
             <Text style={styles.linkText}>Zaten hesabın var mı? <Text style={styles.linkBold}>Giriş Yap</Text></Text>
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
  registerKutusu: {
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
  linkContainer: {
    marginTop: 24,
  },
  linkText: {
    color: '#64748b',
    fontSize: 14,
    fontWeight: '500',
  },
  linkBold: {
    color: '#f97316',
    fontWeight: '700',
  }
});