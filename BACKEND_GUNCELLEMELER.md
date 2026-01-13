# Backend Güncellemeleri Gerekli

## 1. Oy Verme Endpoint'i Güncelleme

`MobilApiController.java` dosyasındaki `oyVer` metodunu şu şekilde güncelleyin:

```java
@PostMapping("/oy-ver/{secenekId}")
public ResponseEntity<?> oyVer(@PathVariable Long secenekId, @RequestParam(required = false) Long kullaniciId) {
    Kullanici k = null;
    if (kullaniciId != null) {
        k = kullaniciService.kullaniciIdIleBul(kullaniciId);
    }
    
    boolean sonuc = anketService.oyVer(secenekId, k);
    if (sonuc) {
        return ResponseEntity.ok(Map.of("success", true, "message", "Oyunuz kaydedildi!"));
    } else {
        return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Hata oluştu veya zaten oy kullandınız."));
    }
}
```

## 2. Admin Panel Endpoint'leri Ekleme

`MobilApiController.java` dosyasına şu endpoint'leri ekleyin:

```java
// Admin istatistikleri
@GetMapping("/admin/stats")
public ResponseEntity<?> adminStats() {
    long toplamUye = kullaniciRepository.count();
    long toplamAnket = anketRepository.count();
    long toplamOy = oyRepository.count();
    return ResponseEntity.ok(Map.of(
        "toplamUye", toplamUye,
        "toplamAnket", toplamAnket,
        "toplamOy", toplamOy
    ));
}

// Tüm üyeler
@GetMapping("/admin/uyeler")
public ResponseEntity<?> adminUyeler() {
    List<Kullanici> tumUyeler = kullaniciRepository.findAll();
    List<Map<String, Object>> uyeListesi = tumUyeler.stream()
        .map(u -> {
            Map<String, Object> uyeMap = new HashMap<>();
            uyeMap.put("id", u.getId());
            uyeMap.put("kullaniciAdi", u.getKullaniciAdi());
            uyeMap.put("email", u.getEmail());
            uyeMap.put("kayitTarihi", u.getKayitTarihi() != null ? u.getKayitTarihi().toString() : "");
            uyeMap.put("rol", u.getRol());
            uyeMap.put("premiumMu", u.isPremiumMu());
            return uyeMap;
        })
        .collect(Collectors.toList());
    return ResponseEntity.ok(uyeListesi);
}

// Kategori dağılımı
@GetMapping("/admin/kategoriler")
public ResponseEntity<?> adminKategoriler() {
    List<Anket> tumAnketler = anketRepository.findAllByAktifTrue();
    Map<String, Long> kategoriMap = tumAnketler.stream()
        .collect(Collectors.groupingBy(
            a -> a.getKategori() != null ? a.getKategori() : "Genel",
            Collectors.counting()
        ));
    
    List<Map<String, Object>> kategoriListesi = kategoriMap.entrySet().stream()
        .map(e -> Map.of("kategori", e.getKey(), "sayi", e.getValue().intValue()))
        .collect(Collectors.toList());
    
    return ResponseEntity.ok(kategoriListesi);
}
```

## 3. Premium Değiştirme Endpoint'i

`MobilApiController.java` dosyasına şu endpoint'i ekleyin:

```java
@GetMapping("/admin/premium-degistir/{id}")
public ResponseEntity<?> premiumDegistir(@PathVariable Long id) {
    Kullanici uye = kullaniciRepository.findById(id).orElse(null);
    if (uye != null) {
        uye.setPremiumMu(!uye.isPremiumMu());
        kullaniciRepository.save(uye);
        return ResponseEntity.ok(Map.of("success", true, "message", "Premium durumu güncellendi."));
    }
    return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Kullanıcı bulunamadı."));
}
```
