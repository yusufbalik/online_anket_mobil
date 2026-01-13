import { FontAwesome5 } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { AnketOzet, API_URL, COLORS } from '../../constants/api';
import { useAuth } from '../../context/AuthContext';

// Bildirim Arayüzü
interface Bildirim {
  id: number;
  icerik: string;
  tarih: string;
  okunduMu: boolean;
}

export default function HomeScreen() {
  const router = useRouter();
  const { kullaniciId } = useAuth(); 
  
  const [anketler, setAnketler] = useState<AnketOzet[]>([]);
  const [filtrelenmisAnketler, setFiltrelenmisAnketler] = useState<AnketOzet[]>([]);
  const [bildirimler, setBildirimler] = useState<Bildirim[]>([]); 
  
  const [yukleniyor, setYukleniyor] = useState(true);
  const [yenileniyor, setYenileniyor] = useState(false);
  const [aramaMetni, setAramaMetni] = useState('');
  const [seciliKategori, setSeciliKategori] = useState<string | null>(null);

  const kategoriler = ['Tümü', 'Teknoloji', 'Spor', 'Sinema', 'Yemek','Siyaset','Sağlık','Eğlence', 'Genel'];

  useFocusEffect(
    useCallback(() => {
      verileriGetir();
    }, [kullaniciId]) 
  );

  useFocusEffect(
    useCallback(() => {
      let sonuc = anketler;

      if (seciliKategori && seciliKategori !== 'Tümü') {
        sonuc = sonuc.filter(
          (a) => a.kategori?.toLowerCase() === seciliKategori.toLowerCase()
        );
      }

      if (aramaMetni.trim()) {
        sonuc = sonuc.filter((a) =>
          a.baslik.toLowerCase().includes(aramaMetni.toLowerCase())
        );
      }

      setFiltrelenmisAnketler(sonuc);
    }, [anketler, aramaMetni, seciliKategori])
  );

  const verileriGetir = async () => {
    if (anketler.length === 0) setYukleniyor(true);
    await Promise.all([anketleriGetir(), bildirimleriGetir()]);
    setYukleniyor(false);
    setYenileniyor(false);
  };

  const anketleriGetir = async () => {
    try {
      const response = await fetch(`${API_URL}/anketler`);
      if (response.ok) {
        const json: AnketOzet[] = await response.json();
        setAnketler(json);
        setFiltrelenmisAnketler(json);
      }
    } catch (error) {
      console.error('Anket hatası:', error);
    }
  };

  const bildirimleriGetir = async () => {
    if (!kullaniciId) return;
    try {
      const response = await fetch(`${API_URL}/bildirimler/${kullaniciId}`);
      if (response.ok) {
        const data = await response.json();
        setBildirimler(data);
      }
    } catch (error) {
      console.error('Bildirim hatası:', error);
    }
  };

  const bildirimSil = async (id: number) => {
    try {
      setBildirimler(prev => prev.filter(b => b.id !== id));
      await fetch(`${API_URL}/bildirim-sil/${id}?kullaniciId=${kullaniciId}`, { method: 'POST' });
    } catch (error) {
      console.error("Silme hatası", error);
    }
  };

  // ✅ TARİH HESAPLAMA FONKSİYONU
  const kalanSureHesapla = (tarihStr?: string | null) => {
    if (!tarihStr) return null; // Süresiz ise gösterme

    const bitis = new Date(tarihStr);
    const bugun = new Date();
    
    // Sadece gün farkını almak için saatleri sıfırla
    bitis.setHours(0, 0, 0, 0);
    bugun.setHours(0, 0, 0, 0);

    const farkMs = bitis.getTime() - bugun.getTime();
    const gun = Math.ceil(farkMs / (1000 * 60 * 60 * 24));

    if (gun < 0) return { text: 'Sona Erdi', color: '#ef4444', icon: 'times-circle' };
    if (gun === 0) return { text: 'Bugün Son', color: '#f97316', icon: 'exclamation-circle' };
    return { text: `${gun} Gün Kaldı`, color: '#10b981', icon: 'clock' };
  };

  const anketKarti = ({ item }: { item: AnketOzet }) => {
    const getKategoriRenk = (kategori: string) => {
      switch (kategori?.toLowerCase()) {
        case 'teknoloji': return '#3b82f6';
        case 'spor': return '#10b981';
        case 'sinema': return '#ef4444';
        case 'yemek': return '#f59e0b';
        default: return COLORS.primary;
      }
    };

    // ✅ Her kart için süreyi hesapla
    const sureDurumu = kalanSureHesapla(item.bitisTarihi);

    return (
      <TouchableOpacity
        style={styles.kart}
        onPress={() => router.push({ pathname: '/anket-detay', params: { id: item.id } })}
        activeOpacity={0.7}
      >
        <View style={[styles.kartUstCizgi, { backgroundColor: getKategoriRenk(item.kategori || 'Genel') }]} />

        <View style={styles.kartIcerik}>
          <View style={styles.kartUst}>
            <View style={styles.kategoriBadge}>
              <FontAwesome5 name="tag" size={10} color={COLORS.textSecondary} />
              <Text style={styles.kategoriText}>{item.kategori || 'GENEL'}</Text>
            </View>
            {item.toplamOy > 10 && (
              <View style={styles.trendBadge}>
                <FontAwesome5 name="fire" size={10} color="white" />
                <Text style={styles.trendText}> TREND</Text>
              </View>
            )}
          </View>

          <Text style={styles.soruBaslik} numberOfLines={2}>
            {item.baslik}
          </Text>

          {/* ✅ KALAN SÜRE ROZETİ (Buraya eklendi) */}
          {sureDurumu && (
             <View style={[styles.sureBadge, { backgroundColor: sureDurumu.color + '15', borderColor: sureDurumu.color + '40' }]}>
                 <FontAwesome5 name={sureDurumu.icon} size={11} color={sureDurumu.color} />
                 <Text style={[styles.sureText, { color: sureDurumu.color }]}>{sureDurumu.text}</Text>
             </View>
          )}

          <View style={styles.kartAlt}>
            <View style={styles.oyContainer}>
              <FontAwesome5 name="chart-bar" size={14} color={COLORS.primary} />
              <Text style={styles.oySayisi}>{item.toplamOy} Oy</Text>
            </View>

            <View style={styles.inceleButon}>
              <Text style={styles.inceleYazi}>İncele</Text>
              <FontAwesome5 name="arrow-right" size={12} color="white" />
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <View style={styles.headerBrand}>
            <FontAwesome5 name="poll" size={20} color={COLORS.primary} />
            <Text style={styles.headerTitle}>ANKET DÜNYASI</Text>
          </View>
          <Text style={styles.headerSubtitle}>Senin Fikrin, Senin Dünyan</Text>
        </View>
        <TouchableOpacity 
            style={styles.refreshButton} 
            onPress={() => { setYenileniyor(true); verileriGetir(); }}
        >
          <FontAwesome5 name="sync" size={18} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Arama Kutusu */}
      <View style={styles.aramaContainer}>
        <FontAwesome5 name="search" size={16} color={COLORS.textMuted} />
        <TextInput
          style={styles.aramaInput}
          placeholder="Anket ara..."
          placeholderTextColor={COLORS.textMuted}
          value={aramaMetni}
          onChangeText={setAramaMetni}
        />
        {aramaMetni.length > 0 && (
          <TouchableOpacity onPress={() => setAramaMetni('')}>
            <FontAwesome5 name="times-circle" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Kategori Filtreleri */}
      <View style={styles.kategoriContainer}>
        <FlatList
          data={kategoriler}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.kategoriList}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.kategoriChip,
                (seciliKategori === item || (item === 'Tümü' && !seciliKategori)) &&
                  styles.kategoriChipActive,
              ]}
              onPress={() => setSeciliKategori(item === 'Tümü' ? null : item)}
            >
              <Text
                style={[
                  styles.kategoriChipText,
                  (seciliKategori === item || (item === 'Tümü' && !seciliKategori)) &&
                    styles.kategoriChipTextActive,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Liste ve Bildirimler */}
      {yukleniyor && !yenileniyor ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Yükleniyor...</Text>
        </View>
      ) : (
        <FlatList
          data={filtrelenmisAnketler}
          keyExtractor={(item) => item.id.toString()}
          renderItem={anketKarti}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={yenileniyor}
              onRefresh={() => { setYenileniyor(true); verileriGetir(); }}
              tintColor={COLORS.primary}
            />
          }
          ListHeaderComponent={
            <>
              {bildirimler.length > 0 && (
                <View style={styles.bildirimSection}>
                    <View style={styles.bildirimHeader}>
                        <Text style={styles.bildirimTitle}>BİLDİRİMLER</Text>
                        <View style={styles.badgeCount}>
                            <Text style={styles.badgeText}>{bildirimler.length}</Text>
                        </View>
                    </View>
                    
                    {bildirimler.map((b) => (
                        <View key={b.id} style={[styles.bildirimCard, !b.okunduMu && styles.bildirimUnread]}>
                            <View style={styles.bildirimIcon}>
                                <FontAwesome5 name="bell" size={14} color={b.okunduMu ? '#cbd5e1' : '#f97316'} />
                            </View>
                            <View style={styles.bildirimContent}>
                                <Text style={styles.bildirimText}>{b.icerik}</Text>
                                <Text style={styles.bildirimDate}>
                                    {new Date(b.tarih).toLocaleDateString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                                </Text>
                            </View>
                            <TouchableOpacity onPress={() => bildirimSil(b.id)} style={styles.bildirimDelete}>
                                <FontAwesome5 name="trash" size={14} color="#ef4444" />
                            </TouchableOpacity>
                        </View>
                    ))}
                    
                    <Text style={styles.sectionDividerTitle}>SON ANKETLER</Text>
                </View>
              )}
            </>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <FontAwesome5 name="inbox" size={60} color={COLORS.border} />
              <Text style={styles.emptyTitle}>Anket Bulunamadı</Text>
              <Text style={styles.emptyText}>
                {aramaMetni || seciliKategori
                  ? 'Arama kriterlerinize uygun anket yok.'
                  : 'Henüz hiç anket oluşturulmamış.'}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    paddingTop: 60, paddingBottom: 20, paddingHorizontal: 20,
    backgroundColor: COLORS.cardBg, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  headerBrand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: COLORS.primary, letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 11, color: COLORS.textMuted, fontWeight: '500', marginTop: 2 },
  refreshButton: { width: 44, height: 44, backgroundColor: COLORS.primaryLight, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },

  aramaContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255, 255, 255, 0.7)',
    marginHorizontal: 20, marginTop: 16, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16,
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.5)', gap: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 20, elevation: 2,
  },
  aramaInput: { flex: 1, fontSize: 15, color: COLORS.textPrimary },

  kategoriContainer: { marginTop: 16 },
  kategoriList: { paddingHorizontal: 20, gap: 8 },
  kategoriChip: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: COLORS.cardBg, borderRadius: 20, borderWidth: 1, borderColor: COLORS.border },
  kategoriChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  kategoriChipText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  kategoriChipTextActive: { color: 'white' },

  bildirimSection: { marginBottom: 10 },
  bildirimHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, marginTop: 5 },
  bildirimTitle: { fontSize: 11, fontWeight: '800', color: '#94a3b8', letterSpacing: 0.5 },
  badgeCount: { backgroundColor: '#ef4444', paddingHorizontal: 6, borderRadius: 10, marginLeft: 6, paddingVertical: 1 },
  badgeText: { color: 'white', fontSize: 10, fontWeight: '700' },
  bildirimCard: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: 'white', padding: 12, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: '#e2e8f0' },
  bildirimUnread: { backgroundColor: '#fff7ed', borderLeftWidth: 3, borderLeftColor: '#f97316' },
  bildirimIcon: { marginTop: 2, marginRight: 10 },
  bildirimContent: { flex: 1 },
  bildirimText: { fontSize: 13, color: '#334155', fontWeight: '500', lineHeight: 18 },
  bildirimDate: { fontSize: 10, color: '#94a3b8', marginTop: 4 },
  bildirimDelete: { padding: 5 },
  sectionDividerTitle: { fontSize: 11, fontWeight: '800', color: '#94a3b8', marginTop: 15, marginBottom: 5, letterSpacing: 0.5 },

  listContainer: { padding: 20, paddingBottom: 100 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: COLORS.textSecondary, fontSize: 14 },

  kart: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)', borderRadius: 20, marginBottom: 16, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.05, shadowRadius: 32, elevation: 4,
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.6)',
  },
  kartUstCizgi: { height: 5, width: '100%' },
  kartIcerik: { padding: 20 },
  kartUst: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  kategoriBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.background, paddingVertical: 5, paddingHorizontal: 10, borderRadius: 8, gap: 5 },
  kategoriText: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary, textTransform: 'uppercase' },
  trendBadge: { backgroundColor: COLORS.primary, paddingVertical: 5, paddingHorizontal: 10, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 4 },
  trendText: { fontSize: 10, fontWeight: '800', color: 'white', textTransform: 'uppercase' },
  soruBaslik: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary, lineHeight: 24, marginBottom: 12 },
  
  // ✅ YENİ STİLLER (SÜRE ROZETİ İÇİN)
  sureBadge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, gap: 6, marginBottom: 16, borderWidth: 1 },
  sureText: { fontSize: 11, fontWeight: '700' },

  kartAlt: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: COLORS.background, paddingTop: 16 },
  oyContainer: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  oySayisi: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  inceleButon: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.secondary, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, gap: 6 },
  inceleYazi: { color: 'white', fontSize: 13, fontWeight: '700' },

  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textSecondary, marginTop: 16 },
  emptyText: { fontSize: 14, color: COLORS.textMuted, marginTop: 8, textAlign: 'center' },
 });