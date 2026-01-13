import { FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker'; // ✅ EKLENDİ
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { API_URL, COLORS } from '../../constants/api';
import { useAuth } from '../../context/AuthContext';

// Kategori seçenekleri
const KATEGORILER = ['Teknoloji', 'Spor', 'Eğlence', 'Siyaset', 'Eğitim', 'Sağlık','Yemek', 'Genel'];

interface SecenekItem {
  metin: string;
  resim: string;
}

export default function EkleScreen() {
  const router = useRouter();
  const { kullaniciId } = useAuth();
  
  const [kontrolEdiliyor, setKontrolEdiliyor] = useState(true);
  const [yetkiVar, setYetkiVar] = useState(false);

  const [baslik, setBaslik] = useState('');
  const [aciklama, setAciklama] = useState('');
  const [kategori, setKategori] = useState('Genel');
  
  // ✅ YENİ: Tarih State'leri
  const [bitisTarihi, setBitisTarihi] = useState<Date | null>(null);
  const [tarihSeciciAcik, setTarihSeciciAcik] = useState(false);

  // State
  const [secenekler, setSecenekler] = useState<SecenekItem[]>([
    { metin: '', resim: '' }, 
    { metin: '', resim: '' }
  ]); 
  
  const [yukleniyor, setYukleniyor] = useState(false);
  const [kategoriAcik, setKategoriAcik] = useState(false);

  // AI State
  const [aiModalAcik, setAiModalAcik] = useState(false);
  const [aiKonu, setAiKonu] = useState('');
  const [aiYukleniyor, setAiYukleniyor] = useState(false);

  useFocusEffect(
    useCallback(() => {
      yetkiKontroluYap();
    }, [kullaniciId])
  );

  const yetkiKontroluYap = async () => {
    if (!kullaniciId) {
        setYetkiVar(false);
        setKontrolEdiliyor(false);
        return;
    }
    setKontrolEdiliyor(true);
    try {
        const response = await fetch(`${API_URL}/profil-bilgisi/${kullaniciId}`);
        const data = await response.json();
        if (response.ok) {
            if (data.premium || data.rol === 'ROLE_ADMIN') {
                setYetkiVar(true);
            } else {
                setYetkiVar(false);
            }
        }
    } catch (e) {
        setYetkiVar(false); 
    } finally {
        setKontrolEdiliyor(false);
    }
  };

  // ✅ TARİH DEĞİŞİMİ
  const onDateChange = (event: any, selectedDate?: Date) => {
    setTarihSeciciAcik(false); // iOS dışındaysa kapat
    if (selectedDate) {
        // Geçmiş tarih kontrolü
        if (selectedDate < new Date()) {
            Alert.alert("Hata", "Geçmiş bir tarih seçemezsiniz.");
            return;
        }
        setBitisTarihi(selectedDate);
    }
  };

  const yapayZekayaSor = async () => {
    if (!aiKonu.trim()) {
        Alert.alert("Konu Gerekli", "Lütfen bir konu yazın...");
        return;
    }

    setAiYukleniyor(true);
    try {
        const response = await fetch(`${API_URL}/ai-oner?konu=${encodeURIComponent(aiKonu)}`);
        const json = await response.json();

        if (response.ok && json.success && json.oneri) {
            const metin = json.oneri;
            const parcalar = metin.split("||");

            if (parcalar.length >= 5) {
                setBaslik(parcalar[0].replace("Soru:", "").trim());
                
                const yeniSecenekler: SecenekItem[] = [
                    { metin: parcalar[1].replace("A:", "").trim(), resim: '' },
                    { metin: parcalar[2].replace("B:", "").trim(), resim: '' },
                    { metin: parcalar[3].replace("C:", "").trim(), resim: '' },
                    { metin: parcalar[4].replace("D:", "").trim(), resim: '' }
                ];
                setSecenekler(yeniSecenekler);
                
                setAiModalAcik(false);
                setAiKonu('');
                Alert.alert("Başarılı ✨", "Yapay zeka anketini oluşturdu!");
            } else {
                Alert.alert("Hata", "Yapay zeka formatı hatalı döndü.");
            }
        } else {
            Alert.alert("Hata", "Yapay zeka şu an cevap veremiyor.");
        }
    } catch (error) {
        Alert.alert("Bağlantı Hatası", "Yapay zeka servisine ulaşılamadı.");
    } finally {
        setAiYukleniyor(false);
    }
  };

  const secenekEkle = () => {
    if (secenekler.length >= 6) { Alert.alert('Limit', 'En fazla 6 seçenek ekleyebilirsiniz.'); return; }
    setSecenekler([...secenekler, { metin: '', resim: '' }]);
  };

  const secenekSil = (index: number) => {
    if (secenekler.length <= 2) { Alert.alert('Uyarı', 'En az 2 seçenek olmalıdır.'); return; }
    const yeniSecenekler = secenekler.filter((_, i) => i !== index);
    setSecenekler(yeniSecenekler);
  };

  const secenekGuncelle = (index: number, alan: keyof SecenekItem, deger: string) => {
    const yeniSecenekler = [...secenekler];
    yeniSecenekler[index] = { ...yeniSecenekler[index], [alan]: deger };
    setSecenekler(yeniSecenekler);
  };

  const formuTemizle = () => {
    setBaslik('');
    setAciklama('');
    setKategori('Genel');
    setBitisTarihi(null); // Tarihi temizle
    setSecenekler([{ metin: '', resim: '' }, { metin: '', resim: '' }]);
  };

  const anketOlustur = async () => {
    if (!baslik.trim()) { Alert.alert('Eksik Bilgi', 'Lütfen anket başlığını girin.'); return; }
    
    const gecerliSecenekler = secenekler.filter((s) => s.metin.trim() !== '');
    if (gecerliSecenekler.length < 2) { Alert.alert('Eksik Bilgi', 'En az 2 geçerli seçenek metni girmelisiniz.'); return; }

    setYukleniyor(true);
    try {
      const metinListesi = gecerliSecenekler.map(s => s.metin.trim());
      const resimListesi = gecerliSecenekler.map(s => s.resim.trim());

      // ✅ TARİHİ STRING FORMATINA ÇEVİR (YYYY-MM-DD)
      let tarihStr = "";
      if (bitisTarihi) {
          tarihStr = bitisTarihi.toISOString().split('T')[0];
      }

      const response = await fetch(`${API_URL}/anket-olustur`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          baslik: baslik.trim(),
          aciklama: aciklama.trim(),
          kategori,
          secenekler: metinListesi,
          secenekResimleri: resimListesi,
          olusturanId: parseInt(kullaniciId!),
          bitisTarihiStr: tarihStr // ✅ Tarihi gönderiyoruz
        }),
      });

      const json = await response.json();

      if (response.ok && json.success) {
        Alert.alert('Başarılı! 🎉', 'Anketiniz oluşturuldu.', [
          { text: 'Tamam', onPress: () => { formuTemizle(); router.push('/(tabs)'); } },
        ]);
      } else if (response.status === 403) {
         Alert.alert("Yetki Hatası", "Anket oluşturmak için Premium üye olmalısınız.");
         setYetkiVar(false);
      } else {
        Alert.alert('Hata', json.message || 'Anket oluşturulamadı.');
      }
    } catch (error) {
      console.error('Anket Oluşturma Hatası:', error);
      Alert.alert('Bağlantı Hatası', 'Sunucuya bağlanılamadı.');
    } finally {
      setYukleniyor(false);
    }
  };

  if (kontrolEdiliyor) return (<View style={styles.centerContainer}><ActivityIndicator size="large" color={COLORS.primary} /></View>);

  if (!yetkiVar) {
      return (
          <View style={styles.kilitliContainer}>
              <View style={styles.kilitliIconBox}><FontAwesome5 name="crown" size={60} color="#F2994A" /></View>
              <Text style={styles.kilitliTitle}>Sadece Premium!</Text>
              <Text style={styles.kilitliDesc}>Kendi anketini oluşturmak ve dünyayla paylaşmak için Premium üye olmalısın.</Text>
              <TouchableOpacity style={styles.btnPremium} onPress={() => router.push('/premium')}><Text style={styles.btnText}>Premium'a Geç 🚀</Text></TouchableOpacity>
              <TouchableOpacity style={styles.btnGeri} onPress={() => router.replace('/(tabs)')}><Text style={styles.btnGeriText}>Vazgeç</Text></TouchableOpacity>
          </View>
      );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      
      <View style={styles.header}>
        <View>
            <Text style={styles.headerTitle}>Yeni Anket</Text>
            <Text style={styles.headerSubtitle}>Fikrini paylaş!</Text>
        </View>
        <TouchableOpacity style={styles.aiHeaderButton} onPress={() => setAiModalAcik(true)}>
            <MaterialCommunityIcons name="robot-happy" size={24} color="white" />
            <Text style={styles.aiHeaderButtonText}>AI Asistan</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Başlık */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}><FontAwesome5 name="question-circle" size={14} color={COLORS.primary} /> Anket Sorusu *</Text>
          <TextInput style={styles.input} placeholder="Örn: En iyi programlama dili hangisi?" placeholderTextColor={COLORS.textMuted} value={baslik} onChangeText={setBaslik} maxLength={200} />
          <Text style={styles.charCount}>{baslik.length}/200</Text>
        </View>

        {/* ✅ BİTİŞ TARİHİ SEÇİCİ */}
        <View style={styles.inputGroup}>
            <Text style={styles.label}><FontAwesome5 name="calendar-alt" size={14} color={COLORS.textSecondary} /> Bitiş Tarihi (Opsiyonel)</Text>
            <TouchableOpacity 
                style={styles.datePickerButton} 
                onPress={() => setTarihSeciciAcik(true)}
            >
                <Text style={[styles.dateText, !bitisTarihi && {color: COLORS.textMuted}]}>
                    {bitisTarihi ? bitisTarihi.toLocaleDateString('tr-TR') : "Tarih seçin (Süresiz)"}
                </Text>
                <FontAwesome5 name="calendar" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>
            
            {tarihSeciciAcik && (
                <DateTimePicker
                    value={bitisTarihi || new Date()}
                    mode="date"
                    display="default"
                    minimumDate={new Date()} // Geçmiş tarih seçilemez
                    onChange={onDateChange}
                />
            )}
        </View>

        {/* Açıklama */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}><FontAwesome5 name="align-left" size={14} color={COLORS.textSecondary} /> Açıklama (Opsiyonel)</Text>
          <TextInput style={[styles.input, styles.textArea]} placeholder="Anketiniz hakkında ek bilgi..." placeholderTextColor={COLORS.textMuted} value={aciklama} onChangeText={setAciklama} multiline numberOfLines={3} maxLength={500} />
        </View>

        {/* Kategori */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}><FontAwesome5 name="tag" size={14} color={COLORS.textSecondary} /> Kategori</Text>
          <TouchableOpacity style={styles.kategoriSelector} onPress={() => setKategoriAcik(!kategoriAcik)}>
            <Text style={styles.kategoriText}>{kategori}</Text>
            <FontAwesome5 name={kategoriAcik ? 'chevron-up' : 'chevron-down'} size={14} color={COLORS.textSecondary} />
          </TouchableOpacity>
          {kategoriAcik && (
            <View style={styles.kategoriDropdown}>
              {KATEGORILER.map((k) => (
                <TouchableOpacity key={k} style={[styles.kategoriOption, kategori === k && styles.kategoriOptionActive]} onPress={() => { setKategori(k); setKategoriAcik(false); }}>
                  <Text style={[styles.kategoriOptionText, kategori === k && styles.kategoriOptionTextActive]}>{k}</Text>
                  {kategori === k && <FontAwesome5 name="check" size={14} color={COLORS.primary} />}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Seçenekler */}
        <View style={styles.inputGroup}>
          <View style={styles.secenekHeader}>
            <Text style={styles.label}><FontAwesome5 name="list-ul" size={14} color={COLORS.primary} /> Seçenekler *</Text>
            <TouchableOpacity style={styles.ekleButon} onPress={secenekEkle}>
              <FontAwesome5 name="plus" size={12} color={COLORS.primary} />
              <Text style={styles.ekleButonText}>Ekle</Text>
            </TouchableOpacity>
          </View>
          
          {secenekler.map((secenek, index) => (
            <View key={index} style={styles.secenekKart}>
              <View style={styles.secenekNumaraBadge}><Text style={styles.secenekNumaraText}>{String.fromCharCode(65 + index)}</Text></View>
              
              <TextInput 
                style={styles.secenekInput} 
                placeholder={`Seçenek ${index + 1} Metni`} 
                placeholderTextColor={COLORS.textMuted} 
                value={secenek.metin} 
                onChangeText={(text) => secenekGuncelle(index, 'metin', text)} 
                maxLength={100} 
              />

              <View style={styles.resimInputRow}>
                 <FontAwesome5 name="image" size={16} color={COLORS.textMuted} style={{marginRight: 8}}/>
                 <TextInput 
                    style={styles.secenekResimInput} 
                    placeholder="Resim URL (Opsiyonel)" 
                    placeholderTextColor={COLORS.textMuted} 
                    value={secenek.resim} 
                    onChangeText={(text) => secenekGuncelle(index, 'resim', text)} 
                    autoCapitalize="none"
                 />
                 
                 {secenek.resim && secenek.resim.startsWith('http') ? (
                    <Image 
                        source={{uri: secenek.resim}} 
                        style={styles.resimPreview} 
                        resizeMode="cover"
                    />
                 ) : null}
              </View>

              {secenekler.length > 2 && (
                <TouchableOpacity style={styles.silButonAbs} onPress={() => secenekSil(index)}>
                  <FontAwesome5 name="times" size={12} color="white" />
                </TouchableOpacity>
              )}
            </View>
          ))}
          <Text style={styles.secenekInfo}>{secenekler.length}/6 seçenek • En az 2 seçenek gerekli</Text>
        </View>

        <TouchableOpacity style={[styles.olusturButon, yukleniyor && styles.olusturButonDisabled]} onPress={anketOlustur} disabled={yukleniyor} activeOpacity={0.8}>
          {yukleniyor ? <ActivityIndicator color="white" /> : <><FontAwesome5 name="check-circle" size={20} color="white" /><Text style={styles.olusturButonText}>Anketi Oluştur</Text></>}
        </TouchableOpacity>

        <TouchableOpacity style={styles.temizleButon} onPress={formuTemizle}>
          <FontAwesome5 name="eraser" size={16} color={COLORS.textSecondary} />
          <Text style={styles.temizleButonText}>Formu Temizle</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* AI MODAL */}
      <Modal visible={aiModalAcik} transparent animationType="fade" onRequestClose={() => setAiModalAcik(false)}>
        <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                    <MaterialCommunityIcons name="robot-happy" size={32} color="#8b5cf6" />
                    <Text style={styles.modalTitle}>Yapay Zekaya Sor</Text>
                </View>
                <Text style={styles.modalDesc}>Hangi konuda anket oluşturmak istiyorsun?</Text>
                <TextInput style={styles.aiInput} placeholder="Örn: Futbol, Teknoloji, Yemek..." placeholderTextColor="#94a3b8" value={aiKonu} onChangeText={setAiKonu} />
                <TouchableOpacity style={[styles.aiSubmitButton, aiYukleniyor && {opacity: 0.7}]} onPress={yapayZekayaSor} disabled={aiYukleniyor}>
                    {aiYukleniyor ? <ActivityIndicator color="white" /> : <Text style={styles.aiSubmitText}>Bana Soru Öner 🪄</Text>}
                </TouchableOpacity>
                <TouchableOpacity style={styles.modalCloseButton} onPress={() => setAiModalAcik(false)} disabled={aiYukleniyor}>
                    <Text style={styles.modalCloseText}>Kapat</Text>
                </TouchableOpacity>
            </View>
        </View>
      </Modal>

    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  kilitliContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40, backgroundColor: COLORS.background },
  kilitliIconBox: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#fff7ed', justifyContent: 'center', alignItems: 'center', marginBottom: 24, borderWidth: 2, borderColor: '#F2994A' },
  kilitliTitle: { fontSize: 24, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 12 },
  kilitliDesc: { fontSize: 16, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 32, lineHeight: 24 },
  btnPremium: { width: '100%', backgroundColor: COLORS.primary, padding: 16, borderRadius: 16, alignItems: 'center', shadowColor: COLORS.primary, shadowOffset: {width:0, height:4}, shadowOpacity:0.3, shadowRadius:8, elevation:5 },
  btnText: { color: 'white', fontSize: 16, fontWeight: '700' },
  btnGeri: { marginTop: 16, padding: 10 },
  btnGeriText: { color: COLORS.textMuted, fontSize: 14, fontWeight: '600' },
  
  header: { paddingTop: 60, paddingBottom: 20, paddingHorizontal: 20, backgroundColor: COLORS.cardBg, borderBottomWidth: 1, borderBottomColor: COLORS.border, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 28, fontWeight: '800', color: COLORS.textPrimary, letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 14, color: COLORS.primary, fontWeight: '600', marginTop: 2 },
  aiHeaderButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#8b5cf6', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, gap: 6, shadowColor: "#8b5cf6", shadowOffset: {width:0, height:4}, shadowOpacity:0.3, shadowRadius:5, elevation: 4 },
  aiHeaderButtonText: { color: 'white', fontWeight: '700', fontSize: 12 },
  
  scrollView: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 100 },
  inputGroup: { marginBottom: 24 },
  label: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 10 },
  input: { backgroundColor: COLORS.cardBg, borderRadius: 14, padding: 16, fontSize: 15, color: COLORS.textPrimary, borderWidth: 1, borderColor: COLORS.border },
  
  // ✅ DATE PICKER BUTTON STİLİ
  datePickerButton: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.cardBg, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: COLORS.border },
  dateText: { fontSize: 15, color: COLORS.textPrimary },

  textArea: { minHeight: 100, textAlignVertical: 'top' },
  charCount: { fontSize: 11, color: COLORS.textMuted, textAlign: 'right', marginTop: 6 },
  
  kategoriSelector: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.cardBg, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: COLORS.border },
  kategoriText: { fontSize: 15, color: COLORS.textPrimary, fontWeight: '500' },
  kategoriDropdown: { backgroundColor: COLORS.cardBg, borderRadius: 14, marginTop: 8, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden' },
  kategoriOption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  kategoriOptionActive: { backgroundColor: COLORS.primaryLight },
  kategoriOptionText: { fontSize: 14, color: COLORS.textPrimary },
  kategoriOptionTextActive: { color: COLORS.primary, fontWeight: '600' },
  
  secenekHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  ekleButon: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primaryLight, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, gap: 6 },
  ekleButonText: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  
  secenekKart: { backgroundColor: COLORS.cardBg, borderRadius: 16, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border, position: 'relative' },
  secenekNumaraBadge: { position: 'absolute', top: -10, left: 10, backgroundColor: COLORS.secondary, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, zIndex: 1 },
  secenekNumaraText: { color: 'white', fontSize: 10, fontWeight: '800' },
  
  secenekInput: { backgroundColor: '#f8fafc', borderRadius: 10, padding: 12, fontSize: 14, color: COLORS.textPrimary, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 8 },
  
  resimInputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', borderRadius: 10, paddingHorizontal: 10, borderWidth: 1, borderColor: '#e2e8f0' },
  secenekResimInput: { flex: 1, paddingVertical: 12, fontSize: 13, color: COLORS.textPrimary },
  resimPreview: { width: 50, height: 50, borderRadius: 8, marginLeft: 10, backgroundColor: '#cbd5e1' },
  
  silButonAbs: { position: 'absolute', top: -8, right: -8, width: 24, height: 24, backgroundColor: COLORS.error, borderRadius: 12, justifyContent: 'center', alignItems: 'center', zIndex: 2 },
  
  secenekInfo: { fontSize: 12, color: COLORS.textMuted, marginTop: 8, textAlign: 'center' },
  olusturButon: { flexDirection: 'row', backgroundColor: COLORS.primary, paddingVertical: 18, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 10, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  olusturButonDisabled: { opacity: 0.7 },
  olusturButonText: { color: 'white', fontSize: 17, fontWeight: '700' },
  temizleButon: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, gap: 8, marginTop: 12 },
  temizleButonText: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '600' },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', backgroundColor: COLORS.cardBg, borderRadius: 24, padding: 24, alignItems: 'center', shadowColor: "#000", shadowOffset: {width:0,height:10}, shadowOpacity:0.25, shadowRadius:3.84, elevation: 5 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#8b5cf6' },
  modalDesc: { textAlign: 'center', color: COLORS.textSecondary, marginBottom: 20 },
  aiInput: { width: '100%', backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, padding: 16, fontSize: 16, color: COLORS.textPrimary, marginBottom: 20 },
  aiSubmitButton: { width: '100%', backgroundColor: '#8b5cf6', padding: 16, borderRadius: 14, alignItems: 'center', marginBottom: 12 },
  aiSubmitText: { color: 'white', fontWeight: '700', fontSize: 16 },
  modalCloseButton: { padding: 10 },
  modalCloseText: { color: COLORS.textMuted, fontWeight: '600' }
});