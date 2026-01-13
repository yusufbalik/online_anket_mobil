// =====================================================
// 📡 API YAPILANDIRMASI VE TÜR TANIMLARI
// Backend: Spring Boot - MobilApiController
// =====================================================

export const API_BASE_URL = "https://conductorial-joyce-heliometric.ngrok-free.dev";
export const API_URL = `${API_BASE_URL}/api/mobil`;

export interface AnketOzet {
  id: number;
  baslik: string;
  kategori: string;
  toplamOy: number;
  bitisTarihi?: string | null; // ✅ EKLENDİ
}

export interface Secenek {
  id: number;
  metin: string;
  oySayisi: number;
  resimUrl?: string | null;
}

export interface Yorum {
  id: number;
  kullaniciAdi: string;
  icerik: string;
  tarih: string;
}

// ✅ GÜNCELLENDİ: olusturanId eklendi
export interface AnketDetay {
  id: number;
  baslik: string;
  aciklama: string;
  toplamOy: number;
  secenekler: Secenek[];
  yorumlar: Yorum[];
  olusturanId: number;
  bitisTarihi?: string | null; // ✅ EKLENDİ
}

export interface ProfilVerisi {
  username: string;
  email: string;
  puan: number;
  rutbe: string;
  rutbeRenk: string;
  premium: boolean;
  rol: string;
  anketler: AnketOzet[];
}

export interface LoginIstegi {
  username: string;
  password: string;
}

export interface LoginYaniti {
  success: boolean;
  id?: number;
  username?: string;
  rol?: string;
  premium?: boolean;
  message?: string;
}

export interface OyYaniti {
  success: boolean;
  message: string;
}

export interface YeniAnketIstegi {
  baslik: string;
  aciklama: string;
  kategori: string;
  secenekler: string[];
  olusturanId: number;
}

export const COLORS = {
  primary: '#f97316',      
  primaryLight: '#fff7ed', 
  secondary: '#0f172a',    
  background: '#f1f5f9',   
  cardBg: '#ffffff',       
  textPrimary: '#0f172a',  
  textSecondary: '#64748b',
  textMuted: '#94a3b8',    
  border: '#e2e8f0',       
  success: '#22c55e',      
  error: '#ef4444',        
  warning: '#f59e0b',      
};