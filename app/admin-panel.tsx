import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Dimensions, // ✅ EKLENDİ: Ekran genişliği için
    FlatList,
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
// ✅ EKLENDİ: Grafik Kütüphanesi
import { LineChart, PieChart } from 'react-native-chart-kit';
import { API_URL, COLORS } from '../constants/api';
import { useAuth } from '../context/AuthContext';

// Veri Tipleri
interface AdminStats { toplamUye: number; toplamAnket: number; toplamOy: number; }
interface Uye { id: number; kullaniciAdi: string; email: string; kayitTarihi: string; rol: string; premiumMu: boolean; }
interface AdminData { stats: AdminStats; uyeler: Uye[]; uyeArtisTrendi: number[]; kategoriDagilimi: { kategori: string; sayi: number }[]; }

export default function AdminPanelScreen() {
  const router = useRouter();
  const { kullaniciId } = useAuth();
  const [adminData, setAdminData] = useState<AdminData | null>(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const screenWidth = Dimensions.get("window").width; // ✅ Ekran Genişliği

  // State'ler
  const [duyuruMetni, setDuyuruMetni] = useState('');
  const [duyuruGonderiliyor, setDuyuruGonderiliyor] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [seciliUyeId, setSeciliUyeId] = useState<number | null>(null);
  const [iptalSebebi, setIptalSebebi] = useState('');
  const [islemYapiliyor, setIslemYapiliyor] = useState(false);

  useEffect(() => {
    if (kullaniciId) adminVerileriGetir();
  }, [kullaniciId]);

  const adminVerileriGetir = async () => {
    setYukleniyor(true);
    try {
      // 1. İstatistikler
      const statsRes = await fetch(`${API_URL}/admin/stats`);
      const stats = await statsRes.json();

      // 2. Üyeler
      const uyelerRes = await fetch(`${API_URL}/admin/uyeler`);
      const uyelerData = await uyelerRes.json();

      // 3. Kategoriler
      const katRes = await fetch(`${API_URL}/admin/kategoriler`);
      const katData = await katRes.json();

      // Trend Hesapla
      const hesaplaTrend = (uyeler: any[]) => {
        const trend = [0,0,0,0,0,0,0];
        const bugun = new Date();
        uyeler.forEach(u => {
            if(u.kayitTarihi) {
                const diff = Math.floor((bugun.getTime() - new Date(u.kayitTarihi).getTime()) / (86400000));
                if(diff >= 0 && diff < 7) trend[6-diff]++;
            }
        });
        return trend;
      };

      setAdminData({
        stats: stats || { toplamUye: 0, toplamAnket: 0, toplamOy: 0 },
        uyeler: Array.isArray(uyelerData) ? uyelerData.reverse() : [],
        uyeArtisTrendi: Array.isArray(uyelerData) ? hesaplaTrend(uyelerData) : [0,0,0,0,0,0,0],
        kategoriDagilimi: Array.isArray(katData) ? katData : []
      });

    } catch (error) {
      console.error(error);
      Alert.alert("Hata", "Veriler yüklenemedi.");
    } finally {
      setYukleniyor(false);
    }
  };

  // --- DUYURU GÖNDER ---
  const duyuruGonder = async () => {
    if(!duyuruMetni.trim()) return Alert.alert("Uyarı", "Boş duyuru gönderilemez.");
    setDuyuruGonderiliyor(true);
    try {
        const response = await fetch(`${API_URL}/admin/duyuru-gonder`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ mesaj: duyuruMetni })
        });
        if(response.ok) {
            Alert.alert("Başarılı", "Duyuru gönderildi.");
            setDuyuruMetni('');
        } else {
            Alert.alert("Hata", "Gönderilemedi.");
        }
    } catch(e) {
        Alert.alert("Hata", "Bağlantı sorunu.");
    } finally {
        setDuyuruGonderiliyor(false);
    }
  };

  // --- PREMIUM İŞLEMLERİ ---
  const butonIslemi = (uye: Uye) => {
    if (uye.premiumMu) {
        setSeciliUyeId(uye.id);
        setIptalSebebi('');
        setModalVisible(true);
    } else {
        premiumIstegiGonder(uye.id, null);
    }
  };

  const premiumIstegiGonder = async (id: number, sebep: string | null) => {
    setIslemYapiliyor(true);
    try {
        const response = await fetch(`${API_URL}/admin/premium-degistir`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ id: id, sebep: sebep })
        });
        
        const json = await response.json();
        
        if(response.ok && json.success) {
            Alert.alert("Başarılı", json.message || "İşlem tamam.");
            setModalVisible(false);
            adminVerileriGetir(); // Listeyi yenile
        } else {
            Alert.alert("Hata", json.message || "İşlem başarısız.");
        }
    } catch(e) {
        Alert.alert("Hata", "Sunucu hatası.");
    } finally {
        setIslemYapiliyor(false);
    }
  };

  // ✅ YARDIMCI FONKSİYON: Son 7 günü etiket olarak oluştur
  const getSon7GunLabels = () => {
    const gunler = ['Pz', 'Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct'];
    const labels = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        labels.push(gunler[d.getDay()]);
    }
    return labels;
  };

  // ✅ YARDIMCI FONKSİYON: Pasta Grafiği Verisi Hazırla
  const getPieData = () => {
    const renkler = ['#3b82f6', '#10b981', '#ef4444', '#f59e0b', '#8b5cf6', '#ec4899'];
    return adminData?.kategoriDagilimi.map((k, index) => ({
        name: k.kategori,
        population: k.sayi,
        color: renkler[index % renkler.length],
        legendFontColor: "#cbd5e1",
        legendFontSize: 12
    })) || [];
  };

  const renderUye = ({ item }: { item: Uye }) => {
    const isMe = String(item.kullaniciAdi) === String(kullaniciId) || String(item.id) === String(kullaniciId);
    return (
        <View style={styles.uyeRow}>
            <View style={styles.uyeInfo}>
                <View style={{flexDirection:'row', alignItems:'center', gap:8}}>
                    <Text style={styles.uyeAdi}>{item.kullaniciAdi}</Text>
                    {item.premiumMu && <View style={styles.badgePre}><Text style={styles.badgeText}>PREMIUM</Text></View>}
                    {item.rol === 'ROLE_ADMIN' && <View style={styles.badgeAdm}><Text style={styles.badgeTextAdm}>ADMIN</Text></View>}
                </View>
                <Text style={styles.uyeEmail}>{item.email}</Text>
            </View>
            {!isMe && (
                <TouchableOpacity 
                    style={[styles.btnAction, item.premiumMu ? styles.btnRevoke : styles.btnMake]}
                    onPress={() => butonIslemi(item)}
                >
                    <FontAwesome5 name={item.premiumMu ? "ban" : "crown"} size={12} color={item.premiumMu ? "#ef4444" : "#10b981"} />
                    <Text style={[styles.btnActionText, item.premiumMu ? {color:'#ef4444'} : {color:'#10b981'}]}>
                        {item.premiumMu ? "İptal Et" : "Premium Yap"}
                    </Text>
                </TouchableOpacity>
            )}
        </View>
    );
  };

  if (yukleniyor) return <View style={styles.center}><ActivityIndicator size="large" color={COLORS.primary} /></View>;

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}><FontAwesome5 name="arrow-left" size={20} color="white"/></TouchableOpacity>
            <Text style={styles.headerTitle}>Yönetim Paneli</Text>
            <View style={{width:40}}/>
        </View>

        <ScrollView style={{flex:1}} contentContainerStyle={{padding:20}}>
            
            {/* DUYURU KUTUSU */}
            <View style={styles.duyuruBox}>
                <Text style={styles.boxTitle}><FontAwesome5 name="bullhorn" size={14}/> Duyuru Gönder</Text>
                <View style={{flexDirection:'row', gap:10, marginTop:10}}>
                    <TextInput 
                        style={styles.inputDuyuru} 
                        placeholder="Herkese mesaj gönder..." 
                        placeholderTextColor="#cbd5e1"
                        value={duyuruMetni}
                        onChangeText={setDuyuruMetni}
                    />
                    <TouchableOpacity style={styles.btnGonder} onPress={duyuruGonder} disabled={duyuruGonderiliyor}>
                        {duyuruGonderiliyor ? <ActivityIndicator color="#8b5cf6"/> : <FontAwesome5 name="paper-plane" size={16} color="#8b5cf6"/>}
                    </TouchableOpacity>
                </View>
            </View>

            {/* İSTATİSTİKLER */}
            <View style={styles.statsRow}>
                <View style={styles.statCard}><Text style={styles.statVal}>{adminData?.stats.toplamUye}</Text><Text style={styles.statLbl}>Üye</Text></View>
                <View style={styles.statCard}><Text style={styles.statVal}>{adminData?.stats.toplamAnket}</Text><Text style={styles.statLbl}>Anket</Text></View>
                <View style={styles.statCard}><Text style={styles.statVal}>{adminData?.stats.toplamOy}</Text><Text style={styles.statLbl}>Oy</Text></View>
            </View>

            {/* ✅ YENİ: GRAFİKLER BÖLÜMÜ */}
            <Text style={styles.sectionTitle}>Analizler</Text>
            
            {/* 1. ÜYE ARTIŞ TRENDİ (LINE CHART) */}
            <View style={styles.chartBox}>
                <View style={styles.chartHeader}>
                    <FontAwesome5 name="chart-line" size={14} color="#f97316" />
                    <Text style={styles.chartTitle}> Üye Artış Trendi (Son 7 Gün)</Text>
                </View>
                <LineChart
                    data={{
                        labels: getSon7GunLabels(),
                        datasets: [{ data: adminData?.uyeArtisTrendi || [0,0,0,0,0,0,0] }]
                    }}
                    width={screenWidth - 60} // Paddingleri çıkarıyoruz
                    height={200}
                    yAxisLabel=""
                    yAxisSuffix=""
                    chartConfig={{
                        backgroundColor: "#1e293b",
                        backgroundGradientFrom: "#1e293b",
                        backgroundGradientTo: "#1e293b",
                        decimalPlaces: 0,
                        color: (opacity = 1) => `rgba(249, 115, 22, ${opacity})`, // Turuncu
                        labelColor: (opacity = 1) => `rgba(203, 213, 225, ${opacity})`,
                        style: { borderRadius: 16 },
                        propsForDots: { r: "4", strokeWidth: "2", stroke: "#f97316" }
                    }}
                    bezier
                    style={{ marginVertical: 8, borderRadius: 16 }}
                />
            </View>

            {/* 2. KATEGORİ DAĞILIMI (PIE CHART) */}
            <View style={styles.chartBox}>
                <View style={styles.chartHeader}>
                    <FontAwesome5 name="chart-pie" size={14} color="#3b82f6" />
                    <Text style={styles.chartTitle}> Kategori Dağılımı</Text>
                </View>
                <PieChart
                    data={getPieData()}
                    width={screenWidth - 60}
                    height={200}
                    chartConfig={{
                        color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                    }}
                    accessor={"population"}
                    backgroundColor={"transparent"}
                    paddingLeft={"15"}
                    center={[10, 0]}
                    absolute
                />
            </View>

            {/* ÜYE LİSTESİ */}
            <View style={styles.listBox}>
                <View style={styles.listHeader}>
                    <Text style={styles.listTitle}>Son Üyeler</Text>
                    <TouchableOpacity onPress={adminVerileriGetir}><FontAwesome5 name="sync" size={14} color={COLORS.primary}/></TouchableOpacity>
                </View>
                <FlatList 
                    data={adminData?.uyeler} 
                    renderItem={renderUye} 
                    keyExtractor={item => item.id.toString()}
                    scrollEnabled={false}
                />
            </View>
        </ScrollView>

        {/* İPTAL MODALI */}
        <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={() => setModalVisible(false)}>
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <Text style={styles.modalTitle}>Premium İptali</Text>
                    <Text style={styles.modalSub}>Lütfen bir sebep belirtin:</Text>
                    <TextInput 
                        style={styles.modalInput} 
                        placeholder="Örn: Ödeme sorunu..." 
                        placeholderTextColor="#64748b"
                        multiline value={iptalSebebi} onChangeText={setIptalSebebi}
                    />
                    <View style={styles.modalBtns}>
                        <TouchableOpacity style={styles.btnCancel} onPress={() => setModalVisible(false)}><Text style={{color:'white'}}>Vazgeç</Text></TouchableOpacity>
                        <TouchableOpacity style={styles.btnConfirm} onPress={() => seciliUyeId && premiumIstegiGonder(seciliUyeId, iptalSebebi)}>
                            {islemYapiliyor ? <ActivityIndicator color="white"/> : <Text style={{color:'white', fontWeight:'bold'}}>İptal Et</Text>}
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>

    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#0f172a' },
    center: { flex:1, justifyContent:'center', alignItems:'center', backgroundColor:'#0f172a' },
    header: { paddingTop: 50, paddingBottom: 15, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderColor: '#334155' },
    backBtn: { width: 40, height: 40, justifyContent:'center', alignItems:'center' },
    headerTitle: { color: 'white', fontSize: 18, fontWeight: '700' },
    
    duyuruBox: { backgroundColor: '#8b5cf6', padding: 15, borderRadius: 16, marginBottom: 20 },
    boxTitle: { color:'white', fontWeight:'700', fontSize:14 },
    inputDuyuru: { flex:1, backgroundColor:'rgba(0,0,0,0.2)', borderRadius:10, padding:10, color:'white' },
    btnGonder: { width:44, height:44, backgroundColor:'white', borderRadius:10, justifyContent:'center', alignItems:'center' },

    statsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
    statCard: { flex: 1, backgroundColor: '#1e293b', padding: 15, borderRadius: 12, alignItems: 'center', borderWidth:1, borderColor:'#334155' },
    statVal: { color: 'white', fontSize: 20, fontWeight: '800' },
    statLbl: { color: '#94a3b8', fontSize: 10, marginTop: 2 },

    // ✅ YENİ: GRAFİK STİLLERİ
    sectionTitle: { color: '#e2e8f0', fontSize: 16, fontWeight: '800', marginBottom: 15, marginTop: 5 },
    chartBox: { backgroundColor: '#1e293b', borderRadius: 16, borderWidth: 1, borderColor: '#334155', padding: 15, marginBottom: 20 },
    chartHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    chartTitle: { color: '#e2e8f0', fontSize: 14, fontWeight: '700', marginLeft: 5 },

    listBox: { backgroundColor: '#1e293b', borderRadius: 16, borderWidth: 1, borderColor: '#334155', overflow: 'hidden' },
    listHeader: { padding: 15, borderBottomWidth: 1, borderColor: '#334155', flexDirection: 'row', justifyContent: 'space-between' },
    listTitle: { color: '#e2e8f0', fontWeight: '700' },
    
    uyeRow: { padding: 15, borderBottomWidth: 1, borderColor: '#334155', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    uyeInfo: { flex: 1 },
    uyeAdi: { color: 'white', fontWeight: '600', fontSize: 14 },
    uyeEmail: { color: '#94a3b8', fontSize: 11 },
    
    badgePre: { backgroundColor: '#F2994A', paddingHorizontal: 6, borderRadius: 4, marginLeft: 6 },
    badgeAdm: { backgroundColor: '#334155', paddingHorizontal: 6, borderRadius: 4, marginLeft: 6 },
    badgeText: { color: 'white', fontSize: 8, fontWeight: '800' },
    badgeTextAdm: { color: COLORS.primary, fontSize: 8, fontWeight: '800' },

    btnAction: { flexDirection: 'row', alignItems: 'center', padding: 8, borderRadius: 8, gap: 5 },
    btnMake: { backgroundColor: 'rgba(16, 185, 129, 0.1)', borderWidth: 1, borderColor: 'rgba(16, 185, 129, 0.2)' },
    btnRevoke: { backgroundColor: 'rgba(239, 68, 68, 0.1)', borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.2)' },
    btnActionText: { fontSize: 10, fontWeight: '700' },

    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 30 },
    modalContent: { backgroundColor: '#1e293b', padding: 20, borderRadius: 16, borderWidth: 1, borderColor: '#334155' },
    modalTitle: { color: 'white', fontSize: 18, fontWeight: '700', marginBottom: 5 },
    modalSub: { color: '#94a3b8', marginBottom: 15, fontSize: 12 },
    modalInput: { backgroundColor: '#0f172a', color: 'white', padding: 10, borderRadius: 10, minHeight: 80, textAlignVertical: 'top', borderWidth:1, borderColor:'#334155', marginBottom: 20 },
    modalBtns: { flexDirection: 'row', gap: 10 },
    btnCancel: { flex: 1, padding: 12, borderRadius: 10, backgroundColor: '#334155', alignItems: 'center' },
    btnConfirm: { flex: 1, padding: 12, borderRadius: 10, backgroundColor: '#ef4444', alignItems: 'center' }
});