import { FontAwesome } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS } from '../constants/api';
import { useAuth } from '../context/AuthContext';

export default function PremiumScreen() {
  const router = useRouter();
  const { kullaniciId } = useAuth();

  const planSec = (paketTipi: string) => {
    if (!kullaniciId) {
      router.push('/login');
      return;
    }
    router.push({ pathname: '/odeme', params: { paketTipi } });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <FontAwesome name="arrow-left" size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Premium Üyelik</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Başlık */}
      <View style={styles.titleSection}>
        <Text style={styles.pageTitle}>Kendine Uygun Planı Seç</Text>
        <Text style={styles.pageSubtitle}>
          Premium özelliklere erişerek sınırsız anket oluşturmaya başla.
        </Text>
      </View>

      {/* Plan Kartları */}
      <View style={styles.plansContainer}>
        {/* Aylık Plan */}
        <View style={[styles.planCard, styles.planCardMonthly]}>
          <View style={styles.planIconBox}>
            <FontAwesome name="calendar" size={28} color="#64748b" />
          </View>
          <Text style={styles.planName}>Aylık Plan</Text>
          <View style={styles.priceTag}>
            <Text style={styles.currency}>₺</Text>
            <Text style={styles.amount}>99</Text>
            <Text style={styles.period}>/ay</Text>
          </View>
          <View style={styles.featuresList}>
            <View style={styles.featureItem}>
              <FontAwesome name="check" size={16} color="#10b981" />
              <Text style={styles.featureText}>Sınırsız Anket Oluşturma</Text>
            </View>
            <View style={styles.featureItem}>
              <FontAwesome name="check" size={16} color="#10b981" />
              <Text style={styles.featureText}>Anlık Sonuç Takibi</Text>
            </View>
            <View style={styles.featureItem}>
              <FontAwesome name="check" size={16} color="#10b981" />
              <Text style={styles.featureText}>Tüm Kategoriler</Text>
            </View>
            <View style={[styles.featureItem, styles.featureDisabled]}>
              <FontAwesome name="times" size={16} color="#cbd5e1" />
              <Text style={styles.featureTextDisabled}>İndirim Avantajı</Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.selectButton, styles.selectButtonMonthly]}
            onPress={() => planSec('Aylık')}
          >
            <Text style={styles.selectButtonTextMonthly}>Planı Seç</Text>
          </TouchableOpacity>
        </View>

        {/* Yıllık Plan - Popüler */}
        <View style={[styles.planCard, styles.planCardYearly]}>
          <View style={styles.popularBadge}>
            <Text style={styles.popularBadgeText}>EN POPÜLER</Text>
          </View>
          <View style={[styles.planIconBox, styles.planIconBoxYearly]}>
            <FontAwesome name="rocket" size={28} color={COLORS.primary} />
          </View>
          <Text style={styles.planName}>Yıllık Plan</Text>
          <View style={styles.priceTag}>
            <Text style={styles.currency}>₺</Text>
            <Text style={styles.amount}>890</Text>
            <Text style={styles.period}>/yıl</Text>
          </View>
          <Text style={styles.discountText}>(2 Ay Bedava! 🎉)</Text>
          <View style={styles.featuresList}>
            <View style={styles.featureItem}>
              <FontAwesome name="check" size={16} color="#10b981" />
              <Text style={[styles.featureText, styles.featureTextBold]}>
                Sınırsız Anket Oluşturma
              </Text>
            </View>
            <View style={styles.featureItem}>
              <FontAwesome name="check" size={16} color="#10b981" />
              <Text style={[styles.featureText, styles.featureTextBold]}>
                Anlık Sonuç Takibi
              </Text>
            </View>
            <View style={styles.featureItem}>
              <FontAwesome name="check" size={16} color="#10b981" />
              <Text style={[styles.featureText, styles.featureTextBold]}>
                Tüm Kategoriler
              </Text>
            </View>
            <View style={styles.featureItem}>
              <FontAwesome name="check" size={16} color="#10b981" />
              <Text style={[styles.featureText, styles.featureTextBold]}>
                Öncelikli Destek
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.selectButton, styles.selectButtonYearly]}
            onPress={() => planSec('Yıllık')}
          >
            <Text style={styles.selectButtonTextYearly}>Yıllık Satın Al</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* İptal Linki */}
      <TouchableOpacity style={styles.cancelLink} onPress={() => router.back()}>
        <Text style={styles.cancelLinkText}>← Belki daha sonra</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: COLORS.cardBg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  titleSection: {
    padding: 20,
    alignItems: 'center',
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 10,
    textAlign: 'center',
  },
  pageSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 16,
    textAlign: 'center',
  },
  plansContainer: {
    padding: 20,
    gap: 20,
  },
  planCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 24,
    padding: 40,
    borderWidth: 2,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 30,
    elevation: 4,
  },
  planCardMonthly: {
    borderColor: COLORS.border,
  },
  planCardYearly: {
    borderColor: COLORS.primary,
    backgroundColor: '#fff7ed',
  },
  popularBadge: {
    position: 'absolute',
    top: -15,
    left: '50%',
    transform: [{ translateX: -60 }],
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 50,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 5,
  },
  popularBadgeText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 1,
  },
  planIconBox: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 24,
  },
  planIconBoxYearly: {
    backgroundColor: '#ffedd5',
  },
  planName: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 10,
  },
  priceTag: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    marginBottom: 30,
  },
  currency: {
    fontSize: 24,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: 8,
  },
  amount: {
    fontSize: 56,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  period: {
    fontSize: 18,
    color: COLORS.textMuted,
    fontWeight: '600',
    marginTop: 20,
  },
  discountText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: -20,
    marginBottom: 20,
  },
  featuresList: {
    marginBottom: 40,
    gap: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureDisabled: {
    opacity: 0.5,
  },
  featureText: {
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  featureTextBold: {
    fontWeight: '700',
  },
  featureTextDisabled: {
    textDecorationLine: 'line-through',
    color: COLORS.textMuted,
  },
  selectButton: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  selectButtonMonthly: {
    backgroundColor: COLORS.background,
  },
  selectButtonYearly: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 5,
  },
  selectButtonTextMonthly: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  selectButtonTextYearly: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
  },
  cancelLink: {
    padding: 20,
    alignItems: 'center',
  },
  cancelLinkText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
});
