import { FontAwesome5 } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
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
import { PieChart } from 'react-native-chart-kit';
import { API_URL, COLORS } from '../constants/api';
import { useAuth } from '../context/AuthContext';

const { width } = Dimensions.get('window');

interface Secenek { id: number; metin: string; oySayisi: number; resimUrl?: string; }
interface Yorum { id: number; kullaniciAdi: string; icerik: string; tarih: string; }
interface AnketDetay { id: number; baslik: string; aciklama: string; kategori: string; toplamOy: number; secenekler: Secenek[]; yorumlar: Yorum[]; olusturanId: number; bitisTarihi?: string | null; }

export default function AnketDetayScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { kullaniciId } = useAuth();

  const [anket, setAnket] = useState<AnketDetay | null>(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [yorumMetni, setYorumMetni] = useState('');
  const [yorumGonderiliyor, setYorumGonderiliyor] = useState(false);
  const [kalanZaman, setKalanZaman] = useState<string>('');
  
  const [zenModuAcik, setZenModuAcik] = useState(false);
  const [grafikAcik, setGrafikAcik] = useState(false);

  const [silmeYetkisi, setSilmeYetkisi] = useState(false);

  useEffect(() => { detayGetir(); }, [id]);

  // ✅ YETKİ KONTROLÜ (GÜNCELLENDİ)
  useEffect(() => {
    const yetkiKontrol = async () => {
        if (!anket || !kullaniciId) return;

        try {
            // Profil bilgisini çekip Rol kontrolü yapıyoruz
            const response = await fetch(`${API_URL}/profil-bilgisi/${kullaniciId}`);
            if (response.ok) {
                const profil = await response.json();
                const isAdmin = profil.rol === 'ROLE_ADMIN';
                const isSahibi = String(anket.olusturanId) === String(kullaniciId);

                // Admin ise VEYA Sahibi ise yetki ver
                if (isAdmin || isSahibi) {
                    setSilmeYetkisi(true);
                }
            }
        } catch (e) {
            console.error("Yetki kontrol hatası", e);
        }
    };
    
    yetkiKontrol();
  }, [anket, kullaniciId]);

  // ... (Canlı Sayaç Kodu Aynen Kalıyor) ...
  useEffect(() => {
    if (!anket?.bitisTarihi) return;
    const interval = setInterval(() => {
      const simdi = new Date().getTime();
      const bitis = new Date(anket.bitisTarihi!).getTime();
      const fark = bitis - simdi;
      if (fark < 0) {
        setKalanZaman("Süre Doldu");
        clearInterval(interval);
      } else {
        const gun = Math.floor(fark / (1000 * 60 * 60 * 24));
        const saat = Math.floor((fark % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const dakika = Math.floor((fark % (1000 * 60 * 60)) / (1000 * 60));
        setKalanZaman(`${gun}g ${saat}s ${dakika}dk`);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [anket]);

  const detayGetir = async () => {
    try {
      const response = await fetch(`${API_URL}/anket/${id}`);
      if (response.ok) {
        const data = await response.json();
        setAnket(data);
      } else {
        Alert.alert("Hata", "Anket bulunamadı.");
        router.back();
      }
    } catch (e) { console.error(e); } finally { setYukleniyor(false); }
  };

  const oyVer = async (secenekId: number) => {
    if (!kullaniciId) { Alert.alert("Giriş Yapmalısın", "Oy vermek için giriş yap."); return; }
    try {
      const response = await fetch(`${API_URL}/oy-ver/${secenekId}?kullaniciId=${kullaniciId}`, { method: 'POST' });
      const json = await response.json();
      if (response.ok && json.success) {
        Alert.alert("Başarılı", "Oyunuz kaydedildi!");
        detayGetir(); 
      } else {
        Alert.alert("Uyarı", json.message || "Oy verilemedi.");
      }
    } catch (e) { Alert.alert("Hata", "Bağlantı hatası."); }
  };

  // ✅ SİLME FONKSİYONU (BACKEND DESTEĞİ İLE)
  const anketSil = () => {
    Alert.alert("Sil", "Bu anketi silmek istediğine emin misin?", [
        { text: "Vazgeç", style: "cancel" },
        { text: "Sil", style: 'destructive', onPress: async () => {
            try {
                // Backend'de hem ID hem Kullanıcı ID gönderiyoruz, yetki kontrolü orada da var
                const response = await fetch(`${API_URL}/anket-sil/${id}?kullaniciId=${kullaniciId}`, { method: 'POST' });
                const json = await response.json();
                
                if (response.ok) {
                    Alert.alert("Başarılı", "Anket silindi.");
                    router.back(); 
                } else {
                    Alert.alert("Hata", json.message || "Silinemedi.");
                }
            } catch(e) { Alert.alert("Hata", "Bağlantı sorunu"); }
        }}
    ]);
  };

  const yorumYap = async () => {
    if (!yorumMetni.trim()) return;
    if (!kullaniciId) { Alert.alert("Hata", "Giriş yapmalısınız."); return; }
    setYorumGonderiliyor(true);
    try {
      const response = await fetch(`${API_URL}/yorum-yap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ anketId: id, kullaniciId: parseInt(kullaniciId), icerik: yorumMetni })
      });
      if (response.ok) { setYorumMetni(''); detayGetir(); }
    } catch (e) { console.error(e); } finally { setYorumGonderiliyor(false); }
  };

  const chartData = anket?.secenekler.map((s, index) => {
    const renkler = ["#f87171", "#60a5fa", "#34d399", "#fbbf24", "#a78bfa", "#f472b6"];
    return {
        name: s.metin,
        population: s.oySayisi,
        color: renkler[index % renkler.length],
        legendFontColor: "#7F7F7F",
        legendFontSize: 12
    };
  }) || [];

  const renderCardContent = () => (
    <View style={styles.zenCard}>
        <View style={styles.cardHeaderRow}>
            <View style={styles.kategoriPill}>
                <Text style={styles.kategoriText}>{anket?.kategori ? anket.kategori.toUpperCase() : 'GENEL'}</Text>
            </View>
            
            {/* ✅ SİLME BUTONU (YETKİ VARSA GÖSTER) */}
            {silmeYetkisi && (
                <TouchableOpacity style={styles.deleteCircle} onPress={anketSil}>
                    <FontAwesome5 name="trash-alt" size={14} color="#ef4444" />
                </TouchableOpacity>
            )}
        </View>

        <View style={styles.titleSection}>
            <Text style={styles.soruBaslik}>{anket?.baslik}</Text>
            <View style={styles.actionIconsRow}>
                <TouchableOpacity style={styles.iconButton}>
                    <FontAwesome5 name="share-alt" size={16} color="#94a3b8" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.iconButton} onPress={() => setZenModuAcik(!zenModuAcik)}>
                    <FontAwesome5 name={zenModuAcik ? "sun" : "moon"} size={16} color="#94a3b8" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.iconButton} onPress={() => setGrafikAcik(true)}>
                    <FontAwesome5 name="chart-pie" size={16} color="#94a3b8" />
                </TouchableOpacity>
            </View>
        </View>

        <View style={styles.seceneklerListesi}>
            {anket?.secenekler.map((s) => (
                <TouchableOpacity key={s.id} style={styles.secenekRow} onPress={() => oyVer(s.id)} activeOpacity={0.7}>
                    {s.resimUrl ? (
                        <Image source={{ uri: s.resimUrl }} style={styles.secenekResim} contentFit="cover" />
                    ) : (
                        <View style={styles.secenekNoImage}><FontAwesome5 name="poll-h" size={18} color="#64748b" /></View>
                    )}
                    <Text style={styles.secenekMetin} numberOfLines={2}>{s.metin}</Text>
                    <Text style={styles.oySayisiText}>{s.oySayisi}</Text>
                </TouchableOpacity>
            ))}
        </View>

        <View style={styles.cardFooter}>
            <View style={styles.footerItem}>
                <FontAwesome5 name="chart-bar" size={14} color="#64748b" />
                <Text style={styles.footerText}>{anket?.toplamOy} Oy</Text>
            </View>
            <Text style={[styles.timerText, { color: kalanZaman ? '#ef4444' : '#10b981' }]}>
                {kalanZaman ? kalanZaman : 'Süresiz'}
            </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.yorumBolumu}>
            <Text style={styles.yorumBaslik}>Yorumlar</Text>
            <View style={styles.yorumInputRow}>
                <TextInput style={styles.yorumInput} placeholder="Bir yorum yaz..." value={yorumMetni} onChangeText={setYorumMetni} />
                <TouchableOpacity style={styles.gonderBtn} onPress={yorumYap} disabled={yorumGonderiliyor}>
                      {yorumGonderiliyor ? <ActivityIndicator color="#fff" size="small"/> : <FontAwesome5 name="paper-plane" size={14} color="white" />}
                </TouchableOpacity>
            </View>
        </View>
    </View>
  );

  const renderBrandingFooter = () => (
      <View style={styles.brandingContainer}>
          <View style={styles.brandingContent}>
              <View style={styles.brandingLeft}>
                  <Text style={styles.brandTitle}>ANKET DÜNYASI</Text>
                  <Text style={styles.brandYear}>Since 1980</Text>
              </View>
              <View style={styles.brandingCenter}>
                    <Text style={styles.brandSignature}>Designed by MYBEAMD</Text>
                    <FontAwesome5 name="pen-nib" size={10} color="#64748b" style={{marginTop:2}} />
              </View>
              <View style={styles.brandingIcons}>
                  <TouchableOpacity style={styles.socialIconBg}><FontAwesome5 name="github" size={14} color="#0f172a" /></TouchableOpacity>
                  <TouchableOpacity style={styles.socialIconBg}><FontAwesome5 name="twitter" size={14} color="#0f172a" /></TouchableOpacity>
                  <TouchableOpacity style={styles.socialIconBg}><FontAwesome5 name="instagram" size={14} color="#0f172a" /></TouchableOpacity>
              </View>
          </View>
      </View>
  );

  if (yukleniyor) return <View style={styles.center}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
  if (!anket) return null;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{flex:1}}>
        <View style={styles.darkBackground}>
            
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
                    <FontAwesome5 name="arrow-left" size={20} color="#cbd5e1" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Anket Detayı</Text>
                <TouchableOpacity onPress={() => setZenModuAcik(true)} style={styles.headerBtn}>
                    <FontAwesome5 name="moon" size={22} color="#fbbf24" solid />
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {renderCardContent()}
                {renderBrandingFooter()}
                <View style={{height: 50}} /> 
            </ScrollView>

            <Modal animationType="fade" transparent={true} visible={zenModuAcik} onRequestClose={() => setZenModuAcik(false)}>
                <View style={styles.modalOverlay}>
                    <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setZenModuAcik(false)} />
                    <View style={styles.zenContainer}>
                        {renderCardContent()}
                        <TouchableOpacity style={styles.closeZenBtn} onPress={() => setZenModuAcik(false)}>
                            <FontAwesome5 name="times" size={20} color="#fff" />
                            <Text style={{color:'#fff', fontWeight:'600'}}>Zen Modundan Çık</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            <Modal animationType="slide" transparent={true} visible={grafikAcik} onRequestClose={() => setGrafikAcik(false)}>
                <View style={styles.modalOverlay}>
                    <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setGrafikAcik(false)} />
                    <View style={styles.chartCard}>
                        <View style={styles.chartHeader}>
                            <Text style={styles.chartTitle}>Sonuç Analizi</Text>
                            <TouchableOpacity onPress={() => setGrafikAcik(false)}>
                                <FontAwesome5 name="times" size={18} color="#64748b" />
                            </TouchableOpacity>
                        </View>
                        
                        {anket.toplamOy > 0 ? (
                            <PieChart
                                data={chartData}
                                width={width * 0.8}
                                height={220}
                                chartConfig={{ color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})` }}
                                accessor={"population"}
                                backgroundColor={"transparent"}
                                paddingLeft={"15"}
                                center={[10, 0]}
                                absolute
                            />
                        ) : (
                            <View style={styles.noDataContainer}>
                                <FontAwesome5 name="chart-pie" size={40} color="#e2e8f0" />
                                <Text style={styles.noDataText}>Henüz oy kullanılmadı.</Text>
                            </View>
                        )}
                    </View>
                </View>
            </Modal>

        </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' },
  darkBackground: { flex: 1, backgroundColor: '#f1f5f9' },
  header: { paddingTop: 50, paddingBottom: 15, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#0f172a' },
  headerBtn: { padding: 10 },
  headerTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  scrollContent: { padding: 20, alignItems: 'center' },

  zenCard: { width: '100%', backgroundColor: '#ffffff', borderRadius: 20, padding: 20, shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  kategoriPill: { backgroundColor: '#f3f4f6', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  kategoriText: { fontSize: 12, fontWeight: '800', color: '#4b5563', letterSpacing: 0.5 },
  deleteCircle: { backgroundColor: '#fee2e2', width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  titleSection: { marginBottom: 20 },
  soruBaslik: { fontSize: 18, fontWeight: '800', color: '#1e293b', marginBottom: 10, lineHeight: 26 },
  actionIconsRow: { flexDirection: 'row', gap: 15 },
  iconButton: { padding: 5 },
  seceneklerListesi: { gap: 12, marginBottom: 24 },
  secenekRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 8, borderWidth: 1, borderColor: '#e2e8f0' },
  secenekResim: { width: 48, height: 48, borderRadius: 10, marginRight: 12 },
  secenekNoImage: { width: 48, height: 48, borderRadius: 10, marginRight: 12, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center' },
  secenekMetin: { flex: 1, fontSize: 14, fontWeight: '600', color: '#334155' },
  oySayisiText: { fontSize: 14, fontWeight: '700', color: '#1e293b', marginRight: 8 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  footerItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  footerText: { fontSize: 13, fontWeight: '600', color: '#64748b' },
  timerText: { fontSize: 13, fontWeight: '700' },
  divider: { height: 1, backgroundColor: '#f1f5f9', marginBottom: 20 },
  yorumBolumu: {},
  yorumBaslik: { fontSize: 13, fontWeight: '700', color: '#94a3b8', marginBottom: 12 },
  yorumInputRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#f8fafc', padding: 6, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  yorumInput: { flex: 1, paddingHorizontal: 10, height: 40, fontSize: 14, color: '#334155' },
  gonderBtn: { width: 40, height: 40, backgroundColor: '#1e293b', borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(15, 23, 42, 0.85)' },
  modalBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  zenContainer: { width: width * 0.9, maxWidth: 400 },
  closeZenBtn: { marginTop: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 10 },

  chartCard: { width: width * 0.9, backgroundColor: '#fff', borderRadius: 20, padding: 20, alignItems: 'center' },
  chartHeader: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  chartTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  noDataContainer: { padding: 40, alignItems: 'center', gap: 10 },
  noDataText: { color: '#94a3b8', fontSize: 14 },

  brandingContainer: { width: '100%', marginTop: 30, backgroundColor: '#cbd5e1', borderTopLeftRadius: 20, borderBottomRightRadius: 20, padding: 15, elevation: 2 },
  brandingContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brandingLeft: { flexDirection: 'column' },
  brandTitle: { fontSize: 14, fontWeight: '900', color: '#0f172a' },
  brandYear: { fontSize: 11, fontWeight: 'bold', color: '#d97706', fontStyle: 'italic' },
  brandingCenter: { alignItems: 'center' },
  brandSignature: { fontSize: 10, color: '#475569', fontStyle: 'italic', fontWeight: '500' },
  brandingIcons: { flexDirection: 'row', gap: 8 },
  socialIconBg: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' }
});