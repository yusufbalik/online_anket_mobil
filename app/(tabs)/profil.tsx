import { FontAwesome } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AnketOzet, API_URL, COLORS, ProfilVerisi } from '../../constants/api';
import { useAuth } from '../../context/AuthContext';

// RankCard Bileşeni
interface RankCardProps {
  title: string;
  minXp: number;
  icon: string;
  color: string;
  currentXp: number;
}

const RankCard = ({ title, minXp, icon, color, currentXp }: RankCardProps) => {
  const isUnlocked = currentXp >= minXp;
  return (
    <View style={[styles.rankCard, { opacity: isUnlocked ? 1 : 0.5, borderColor: isUnlocked ? color : COLORS.border }]}>
      {!isUnlocked && (<View style={styles.lockOverlay}><FontAwesome name="lock" size={14} color={COLORS.textMuted} /></View>)}
      <FontAwesome name={icon as any} size={28} color={isUnlocked ? color : COLORS.border} style={{ marginBottom: 8 }} />
      <Text style={styles.rankName}>{title}</Text>
      <View style={styles.rankXpBadge}><Text style={styles.rankXp}>{minXp} XP +</Text></View>
    </View>
  );
};

export default function ProfileScreen() {
  const router = useRouter();
  const { kullaniciId, logout } = useAuth();
  const [profil, setProfil] = useState<ProfilVerisi | null>(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [yenileniyor, setYenileniyor] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (kullaniciId) {
        profilGetir();
      }
    }, [kullaniciId])
  );

  const profilGetir = async () => {
    if (!kullaniciId) return;
    if (!profil) setYukleniyor(true);
    
    try {
      const response = await fetch(`${API_URL}/profil-bilgisi/${kullaniciId}`);
      if (response.ok) {
        const data: ProfilVerisi = await response.json();
        setProfil(data);
      } else if (response.status === 404) {
        await cikisYapIslemi();
      }
    } catch (error) {
      console.error('Profil Hatası:', error);
    } finally {
      setYukleniyor(false);
      setYenileniyor(false);
    }
  };

  const onRefresh = () => {
    setYenileniyor(true);
    profilGetir();
  };

  const anketSil = (anketId: number) => {
    Alert.alert(
      "Anketi Sil",
      "Bu anketi silmek istediğine emin misin?",
      [
        { text: "Vazgeç", style: "cancel" },
        { 
          text: "Sil", 
          style: "destructive", 
          onPress: async () => {
            const eskiProfil = profil;
            if (profil) {
                const yeniListe = profil.anketler.filter(a => a.id !== anketId);
                setProfil({ ...profil, anketler: yeniListe });
            }

            try {
              const response = await fetch(`${API_URL}/anket-sil/${anketId}?kullaniciId=${kullaniciId}`, { method: 'POST' });
              const json = await response.json();
              
              if (!json.success) {
                Alert.alert("Hata", "Silinemedi.");
                if (eskiProfil) setProfil(eskiProfil);
              }
            } catch (e) {
              Alert.alert("Hata", "Bağlantı hatası.");
              if (eskiProfil) setProfil(eskiProfil);
            }
          } 
        }
      ]
    );
  };

  const cikisYapIslemi = async () => {
    try { await logout(); } catch (e) { console.error(e); }
  };

  const cikisYap = () => {
    Alert.alert('Çıkış', 'Çıkmak istediğine emin misin?', [{ text: 'Hayır', style: 'cancel' }, { text: 'Evet', style: 'destructive', onPress: cikisYapIslemi }]);
  };

  const anketDetayGit = (anketId: number) => {
    router.push({ pathname: '/anket-detay', params: { id: anketId } });
  };

  if (yukleniyor && !profil) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!profil) return null;

  const xpLevels = [{ min: 0, max: 50 }, { min: 50, max: 200 }, { min: 200, max: 500 }, { min: 500, max: 1000 }];
  const currentLevel = xpLevels.find((l) => profil.puan >= l.min && profil.puan < l.max) || xpLevels[3];
  const progress = ((profil.puan - currentLevel.min) / (currentLevel.max - currentLevel.min)) * 100;

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={styles.scrollContent}
      refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={onRefresh} tintColor={COLORS.primary} />}
    >
      
      {/* Header */}
      <View style={styles.headerCard}>
        <View style={styles.avatarContainer}>
          <View style={[styles.avatarBox, profil.rol === 'ROLE_ADMIN' && styles.avatarAdmin, profil.premium && styles.avatarPremium]}>
            <FontAwesome name={profil.rol === 'ROLE_ADMIN' ? "user-secret" : profil.premium ? "star" : "user"} size={40} color={profil.rol === 'ROLE_ADMIN' ? COLORS.error : profil.premium ? "#F2994A" : COLORS.textSecondary} />
          </View>
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.username}>{profil.username}</Text>
          <Text style={styles.email}>{profil.email}</Text>
          
          {/* ✅ DEĞİŞİKLİK 1: Admin ise Rütbe Badge'i GİZLE */}
          {profil.rol !== 'ROLE_ADMIN' && (
            <View style={[styles.rutbeBadge, { backgroundColor: profil.rutbeRenk || COLORS.textMuted }]}>
                <Text style={styles.rutbeText}>{profil.rutbe}</Text>
            </View>
          )}

          {/* Admin Etiketi */}
          {profil.rol === 'ROLE_ADMIN' && (
             <View style={styles.adminTag}>
                <FontAwesome name="shield" size={12} color={COLORS.error} />
                <Text style={styles.adminText}>Yönetici</Text>
             </View>
          )}
        </View>
      </View>

      {/* ✅ DEĞİŞİKLİK 2: Admin ise XP Kartını GİZLE */}
      {profil.rol !== 'ROLE_ADMIN' && (
        <View style={styles.xpCard}>
            <View style={styles.xpHeader}><Text style={styles.xpTitle}>Deneyim Puanı</Text><Text style={styles.xpValue}>{profil.puan} XP</Text></View>
            <View style={styles.xpBarContainer}><View style={[styles.xpBar, { width: `${Math.min(progress, 100)}%` }]} /></View>
        </View>
      )}

      {/* ✅ DEĞİŞİKLİK 3: Admin ise Rütbe Yolculuğunu GİZLE (Zaten vardı, korundu) */}
      {profil.rol !== 'ROLE_ADMIN' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🏆 Rütbe Yolculuğu</Text>
          <View style={styles.rankGrid}>
            <RankCard title="Çaylak" minXp={0} icon="leaf" color="#64748b" currentXp={profil.puan} />
            <RankCard title="Deneyimli" minXp={50} icon="certificate" color="#3b82f6" currentXp={profil.puan} />
            <RankCard title="Usta" minXp={200} icon="star" color="#f59e0b" currentXp={profil.puan} />
            <RankCard title="Titanium" minXp={500} icon="diamond" color="#06b6d4" currentXp={profil.puan} />
          </View>
        </View>
      )}

      {/* Admin/Premium Butonları */}
      {profil.rol === 'ROLE_ADMIN' ? (
        <TouchableOpacity style={styles.adminButton} onPress={() => router.push({ pathname: '/admin-panel' as any })}>
          <FontAwesome name="shield" size={18} color={COLORS.error} />
          <Text style={styles.adminButtonText}>Admin Paneli</Text>
          <FontAwesome name="chevron-right" size={14} color={COLORS.error} />
        </TouchableOpacity>
      ) : !profil.premium && (
        <TouchableOpacity style={styles.premiumButton} onPress={() => router.push({ pathname: '/premium' as any })}>
          <FontAwesome name="star" size={18} color="#F2994A" />
          <Text style={styles.premiumButtonText}>Premium Üye Ol</Text>
          <FontAwesome name="chevron-right" size={14} color="#F2994A" />
        </TouchableOpacity>
      )}

      {/* ANKETLERİM LİSTESİ */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>📝 Anketlerim</Text>
            <View style={styles.anketCount}><Text style={styles.anketCountText}>{profil.anketler?.length || 0}</Text></View>
        </View>
        
        {profil.anketler && profil.anketler.length > 0 ? (
          profil.anketler.map((anket: AnketOzet) => (
            <View key={anket.id} style={styles.anketItemContainer}>
                
                {/* SOL: Tıklayınca Detaya Git */}
                <TouchableOpacity style={styles.anketItemLeft} onPress={() => anketDetayGit(anket.id)} activeOpacity={0.7}>
                    <Text style={styles.anketBaslik} numberOfLines={1}>{anket.baslik}</Text>
                    <View style={styles.anketMeta}>
                        <Text style={styles.anketMetaText}>{anket.kategori || 'Genel'}</Text>
                        <Text style={[styles.anketMetaText, { color: COLORS.primary, marginLeft: 10 }]}>{anket.toplamOy} Oy</Text>
                    </View>
                </TouchableOpacity>

                {/* SAĞ: Silme Butonu */}
                <TouchableOpacity style={styles.deleteButton} onPress={() => anketSil(anket.id)}>
                    <FontAwesome name="trash" size={18} color={COLORS.error} />
                </TouchableOpacity>

            </View>
          ))
        ) : (
          <View style={styles.emptyBox}>
            <FontAwesome name="folder-open-o" size={40} color={COLORS.border} />
            <Text style={styles.emptyTitle}>Henüz anket yok</Text>
          </View>
        )}
      </View>

      <TouchableOpacity style={styles.cikisButon} onPress={cikisYap}><Text style={styles.cikisYazi}>Çıkış Yap</Text></TouchableOpacity>
      <View style={{height: 40}}/>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 20, paddingTop: 60 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  
  // Header
  headerCard: { backgroundColor: COLORS.cardBg, borderRadius: 20, padding: 20, flexDirection: 'row', alignItems: 'center', marginBottom: 20, elevation: 3, shadowColor: '#000', shadowOffset: {width:0, height:2}, shadowOpacity:0.1, shadowRadius:4 },
  avatarContainer: { marginRight: 15 },
  avatarBox: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#f3f4f6', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb' },
  avatarAdmin: { borderColor: COLORS.error, backgroundColor: '#fef2f2' },
  avatarPremium: { borderColor: '#F2994A', backgroundColor: '#fffbeb' },
  userInfo: { flex: 1 },
  username: { fontSize: 20, fontWeight: '800', color: COLORS.textPrimary },
  email: { fontSize: 13, color: COLORS.textMuted },
  rutbeBadge: { backgroundColor: '#e5e7eb', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginTop: 6 },
  rutbeText: { fontSize: 10, fontWeight: '700', color: COLORS.textPrimary, textTransform: 'uppercase' },
  adminTag: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
  adminText: { color: COLORS.error, fontSize: 11, fontWeight: '700' },

  // XP
  xpCard: { backgroundColor: COLORS.cardBg, borderRadius: 16, padding: 16, marginBottom: 24, borderWidth: 1, borderColor: '#e2e8f0' },
  xpHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  xpTitle: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  xpValue: { fontSize: 16, fontWeight: '800', color: COLORS.primary },
  xpBarContainer: { height: 8, backgroundColor: '#f3f4f6', borderRadius: 4, overflow: 'hidden' },
  xpBar: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 4 },

  // Bölümler
  section: { marginBottom: 24 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  anketCount: { backgroundColor: COLORS.primary, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  anketCountText: { color: 'white', fontWeight: '700', fontSize: 12 },

  // Anket Listesi
  anketItemContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.cardBg,
    borderRadius: 12,
    marginBottom: 10,
    overflow: 'hidden',
    height: 70, 
    elevation: 2,
    shadowColor: '#000', shadowOffset: {width:0, height:1}, shadowOpacity:0.05, shadowRadius:3
  },
  anketItemLeft: {
    flex: 1,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  anketBaslik: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  anketMeta: { flexDirection: 'row' },
  anketMetaText: { fontSize: 12, color: COLORS.textMuted, fontWeight: '500' },
  
  deleteButton: {
    width: 60,
    backgroundColor: '#fee2e2',
    justifyContent: 'center',
    alignItems: 'center',
    borderLeftWidth: 1,
    borderLeftColor: '#fca5a5'
  },

  // Butonlar
  adminButton: { flexDirection: 'row', backgroundColor: '#fee2e2', padding: 15, borderRadius: 12, alignItems: 'center', marginBottom: 20 },
  adminButtonText: { flex: 1, marginLeft: 10, color: COLORS.error, fontWeight: '700' },
  premiumButton: { flexDirection: 'row', backgroundColor: '#fffbeb', padding: 15, borderRadius: 12, alignItems: 'center', marginBottom: 20, borderWidth: 1, borderColor: '#fcd34d' },
  premiumButtonText: { flex: 1, marginLeft: 10, color: '#b45309', fontWeight: '700' },
  cikisButon: { backgroundColor: '#ef4444', padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  cikisYazi: { color: 'white', fontWeight: '700', fontSize: 16 },

  // Boş Durum
  emptyBox: { alignItems: 'center', padding: 20 },
  emptyTitle: { fontSize: 16, color: COLORS.textSecondary, marginTop: 10, fontWeight: '600' },
  
  // Rank Grid
  rankGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  rankCard: { width: '48%', backgroundColor: COLORS.cardBg, padding: 12, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  lockOverlay: { position: 'absolute', top: 5, right: 5 },
  rankName: { fontWeight: '700', marginTop: 5, color: COLORS.textPrimary },
  rankXpBadge: { backgroundColor: '#f3f4f6', paddingHorizontal: 6, borderRadius: 4, marginTop: 4 },
  rankXp: { fontSize: 10, color: COLORS.textSecondary }
});