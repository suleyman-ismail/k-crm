# K CRM — Kadnar Group B2B İhracat CRM

Kadnar Group (`kadnargroup.com`) için özel geliştirilmiş, **GitHub Pages (PWA)** + **Google Drive / Apps Script** tabanlı, aylık **$0** maliyetli B2B CRM uygulaması.

## Özellikler
- **Marka & Mobil Uygulama (PWA):** Kadnar Group renkleri (`#F39211` / `#1D1D1D` / `#FFFFFF`), küçük `crm` yazılı resmi Kadnar uygulama ikonu, iOS/Android ana ekrana eklenebilir yapı, otomatik güncelleme ve "Neler Yeni?" kartı.
- **Müşteri Profili & Süreç:** İsim, telefon (**tek tık WhatsApp**), e-posta, ülke/şehir/tam adres, aşamalar (`Yeni Müşteri → Teklif Hazırlanıyor → Teklif Gönderildi → Kabul/Red → Üretimde → Teslim Edildi → [Montajda] → Tamamlandı`).
- **Müşteri Notları & Çalışma Alanı:** Müşteri Notları, Müşteri Dosyaları (`PDF / DWG / DXF / Görsel`, uygulama içi DWG/DXF görüntüleyici dahil) ve Teklif & Belgelerimiz ayrı sekmelerde; renklendirme, başa tutturma (pin) ve her belge üzerinde yorum baloncuğu.
- **Alış / Satış, Birim Seçimi & PDF Ön Teklif:** `m² / m³ / Adet` birim seçimi, `EUR / USD / TRY` kur çevirisi, yetkisiz personele sunucu tarafında gizlenen alış maliyeti, tek tıkla `v1/v2` revizyonlu **TR/EN Kadnar Group PDF Ön Teklif** üretimi.
- **Lojistik, Ödeme & Ekip Görevleri:** Lojistik sorumluluğu (`Müşteriye Ait / Kadnar Group'a Ait / Ortak FOB`), `40ft HC` konteyner / TIR adedi, tahsilat dilimleri ve ekip üyelerine bildirimli görev atama.
- **Müşteri Bazlı Ekip Sohbeti:** Müşteri profilinde sağ alt köşede her zaman sabit ekip sohbeti butonu.
- **Hedefli Ekip Takvimi & Yönetim Günlüğü:** Kimlerin göreceği seçilebilen takvim bildirimleri, toplantı tutanakları ve kronolojik **Tutanak Geçmişi**.
- **Arka Plan Drive Yedeği & Kapalı Ekran Push:** Google Apps Script `Code.gs` ile her gece 03:00 otomatik Google Drive yedeği ve VAPID Web Push bildirimi.

## Google Drive / Apps Script Arka Uç Kurulumu (5 Dakika)
1. [script.google.com](https://script.google.com) üzerinde yeni proje açın (**K CRM Backend**).
2. `gas/Code.gs` dosyasının içeriğini yapıştırıp kaydedin.
3. İlk kurulum için `setupKCRM('admin', '<GucluParola_EnAz8Karakter>', 'Ad Soyad', 'export@kadnargroup.com')` fonksiyonunu 1 kez çalıştırın ve Drive/Sheets izinlerini onaylayın *(varsayılan şifre yoktur; en az 8 karakter zorunludur)*.
4. **Deploy → New deployment → Web app** seçin (`Execute as: Me`, `Who has access: Anyone`) ve çıkan `/exec` bağlantısını kopyalayın.
5. Çıkan Web App URL'sini K CRM giriş ekranındaki **"Google Drive Sunucu Bağlantısı"** alanına (veya GitHub Repository Variables `VITE_GAS_API_URL` + `VITE_VAPID_PUBLIC_KEY` alanlarına) kaydedin.

## Yerel Geliştirme ve Doğrulama
```bash
npm install
npm run typecheck
npm run lint
npm run test
npm run build
```
