import type {
  CalendarEventType,
  CardColor,
  ChangelogRelease,
  CustomerCardColor,
  CustomerStage,
  CustomerTag,
  CustomerTagColor,
  LogisticsResponsibility,
  PricingUnit,
  ProductGroup,
  UserRole,
} from '@/types/crm';

export const APP_VERSION = '1.5.3';
export const GENERAL_CHAT_ID = '__team_general__';

export const PRICING_UNITS: Array<{ value: PricingUnit; label: string }> = [
  { value: 'm²', label: 'm²' },
  { value: 'm³', label: 'm³' },
  { value: 'Adet', label: 'Adet' },
];

export interface CustomerTagColorMeta {
  id: CustomerTagColor;
  label: string;
  dotColor: string;
  pillClass: string;
}

export const CUSTOMER_TAG_COLORS: CustomerTagColorMeta[] = [
  {
    id: 'orange',
    label: 'Turuncu',
    dotColor: '#F39211',
    pillClass:
      'bg-orange-100 text-orange-950 border-orange-300 dark:bg-orange-950/75 dark:text-orange-200 dark:border-orange-700',
  },
  {
    id: 'blue',
    label: 'Mavi',
    dotColor: '#2563EB',
    pillClass:
      'bg-blue-100 text-blue-950 border-blue-300 dark:bg-blue-950/80 dark:text-blue-200 dark:border-blue-500/60',
  },
  {
    id: 'emerald',
    label: 'Yeşil',
    dotColor: '#059669',
    pillClass:
      'bg-emerald-100 text-emerald-950 border-emerald-300 dark:bg-emerald-950/75 dark:text-emerald-200 dark:border-emerald-700',
  },
  {
    id: 'purple',
    label: 'Mor',
    dotColor: '#7C3AED',
    pillClass:
      'bg-purple-100 text-purple-950 border-purple-300 dark:bg-purple-950/75 dark:text-purple-200 dark:border-purple-700',
  },
  {
    id: 'rose',
    label: 'Kırmızı',
    dotColor: '#E11D48',
    pillClass:
      'bg-rose-100 text-rose-950 border-rose-300 dark:bg-rose-950/80 dark:text-rose-200 dark:border-rose-500/60',
  },
  {
    id: 'amber',
    label: 'Sarı',
    dotColor: '#D97706',
    pillClass:
      'bg-amber-100 text-amber-950 border-amber-300 dark:bg-amber-950/75 dark:text-amber-200 dark:border-amber-700',
  },
  {
    id: 'cyan',
    label: 'Turkuaz',
    dotColor: '#0891B2',
    pillClass:
      'bg-cyan-100 text-cyan-950 border-cyan-300 dark:bg-cyan-950/75 dark:text-cyan-200 dark:border-cyan-700',
  },
  {
    id: 'indigo',
    label: 'Lacivert',
    dotColor: '#4F46E5',
    pillClass:
      'bg-indigo-100 text-indigo-950 border-indigo-300 dark:bg-indigo-950/80 dark:text-indigo-200 dark:border-indigo-500/60',
  },
  {
    id: 'teal',
    label: 'Petrol',
    dotColor: '#0D9488',
    pillClass:
      'bg-teal-100 text-teal-950 border-teal-300 dark:bg-teal-950/75 dark:text-teal-200 dark:border-teal-700',
  },
  {
    id: 'slate',
    label: 'Gri',
    dotColor: '#475569',
    pillClass:
      'bg-slate-200 text-slate-900 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600',
  },
];

export const DEFAULT_CUSTOMER_TAGS: CustomerTag[] = [
  { id: 'tag_flatpack', label: 'Flat-Pack Konteyner', color: 'orange' },
  { id: 'tag_lgs', label: 'LGS Çelik Yapı', color: 'indigo' },
  { id: 'tag_panel', label: 'Duvar Paneli', color: 'emerald' },
  { id: 'tag_prefab', label: 'Prefabrik Ev / Şantiye', color: 'blue' },
  { id: 'tag_dealer', label: 'Bayi / Distribütör', color: 'purple' },
  { id: 'tag_urgent', label: 'Acil Teklif', color: 'rose' },
  { id: 'tag_project', label: 'Büyük Proje', color: 'amber' },
  { id: 'tag_sample', label: 'Numune / Katalog', color: 'cyan' },
];

export function getCustomerTagColorMeta(color: CustomerTagColor): CustomerTagColorMeta {
  return CUSTOMER_TAG_COLORS.find((c) => c.id === color) ?? CUSTOMER_TAG_COLORS[0];
}

export interface CustomerCardColorMeta {
  id: CustomerCardColor;
  label: string;
  swatch: string;
  stripeColor: string;
  surfaceClass: string;
  heroClass: string;
}

export const CUSTOMER_CARD_COLORS: CustomerCardColorMeta[] = [
  {
    id: 'default',
    label: 'Varsayılan',
    swatch: '#FFFFFF',
    stripeColor: '',
    surfaceClass: '',
    heroClass: 'border-zinc-200 bg-white dark:border-[#2E3038] dark:bg-[#16171A]',
  },
  {
    id: 'amber',
    label: 'Kehribar',
    swatch: '#FBBF24',
    stripeColor: '#F59E0B',
    surfaceClass:
      'border-zinc-200/95 bg-white hover:border-zinc-300 hover:bg-zinc-50/70 dark:border-[#2E3038] dark:bg-[#16171A] dark:hover:border-zinc-600 dark:hover:bg-zinc-900',
    heroClass: 'border-zinc-200 bg-white dark:border-[#2E3038] dark:bg-[#16171A]',
  },
  {
    id: 'emerald',
    label: 'Zümrüt',
    swatch: '#34D399',
    stripeColor: '#10B981',
    surfaceClass:
      'border-zinc-200/95 bg-white hover:border-zinc-300 hover:bg-zinc-50/70 dark:border-[#2E3038] dark:bg-[#16171A] dark:hover:border-zinc-600 dark:hover:bg-zinc-900',
    heroClass: 'border-zinc-200 bg-white dark:border-[#2E3038] dark:bg-[#16171A]',
  },
  {
    id: 'sky',
    label: 'Buz Mavisi',
    swatch: '#38BDF8',
    stripeColor: '#0EA5E9',
    surfaceClass:
      'border-zinc-200/95 bg-white hover:border-zinc-300 hover:bg-zinc-50/70 dark:border-[#2E3038] dark:bg-[#16171A] dark:hover:border-zinc-600 dark:hover:bg-zinc-900',
    heroClass: 'border-zinc-200 bg-white dark:border-[#2E3038] dark:bg-[#16171A]',
  },
  {
    id: 'violet',
    label: 'Lavanta',
    swatch: '#A78BFA',
    stripeColor: '#8B5CF6',
    surfaceClass:
      'border-zinc-200/95 bg-white hover:border-zinc-300 hover:bg-zinc-50/70 dark:border-[#2E3038] dark:bg-[#16171A] dark:hover:border-zinc-600 dark:hover:bg-zinc-900',
    heroClass: 'border-zinc-200 bg-white dark:border-[#2E3038] dark:bg-[#16171A]',
  },
  {
    id: 'rose',
    label: 'Mercan',
    swatch: '#FB7185',
    stripeColor: '#F43F5E',
    surfaceClass:
      'border-zinc-200/95 bg-white hover:border-zinc-300 hover:bg-zinc-50/70 dark:border-[#2E3038] dark:bg-[#16171A] dark:hover:border-zinc-600 dark:hover:bg-zinc-900',
    heroClass: 'border-zinc-200 bg-white dark:border-[#2E3038] dark:bg-[#16171A]',
  },
  {
    id: 'cyan',
    label: 'Turkuaz',
    swatch: '#22D3EE',
    stripeColor: '#06B6D4',
    surfaceClass:
      'border-zinc-200/95 bg-white hover:border-zinc-300 hover:bg-zinc-50/70 dark:border-[#2E3038] dark:bg-[#16171A] dark:hover:border-zinc-600 dark:hover:bg-zinc-900',
    heroClass: 'border-zinc-200 bg-white dark:border-[#2E3038] dark:bg-[#16171A]',
  },
  {
    id: 'sand',
    label: 'Kum Beji',
    swatch: '#FDBA74',
    stripeColor: '#EA580C',
    surfaceClass:
      'border-zinc-200/95 bg-white hover:border-zinc-300 hover:bg-zinc-50/70 dark:border-[#2E3038] dark:bg-[#16171A] dark:hover:border-zinc-600 dark:hover:bg-zinc-900',
    heroClass: 'border-zinc-200 bg-white dark:border-[#2E3038] dark:bg-[#16171A]',
  },
  {
    id: 'slate',
    label: 'Antrasit Gri',
    swatch: '#94A3B8',
    stripeColor: '#64748B',
    surfaceClass:
      'border-zinc-200/95 bg-white hover:border-zinc-300 hover:bg-zinc-50/70 dark:border-[#2E3038] dark:bg-[#16171A] dark:hover:border-zinc-600 dark:hover:bg-zinc-900',
    heroClass: 'border-zinc-200 bg-white dark:border-[#2E3038] dark:bg-[#16171A]',
  },
];

export function getCustomerCardColorMeta(color?: CustomerCardColor): CustomerCardColorMeta {
  if (!color) return CUSTOMER_CARD_COLORS[0];
  return CUSTOMER_CARD_COLORS.find((c) => c.id === color) ?? CUSTOMER_CARD_COLORS[0];
}

export const QUICK_CHAT_REACTIONS = ['👍', '✅', '🔥', '❤️', '🙏', '👀'] as const;

export const TEAM_CHAT_EMOJIS = [
  '👍',
  '✅',
  '🔥',
  '❤️',
  '🙏',
  '👀',
  '👏',
  '🤝',
  '📦',
  '🚢',
  '🏗️',
  '📄',
  '💰',
  '⚠️',
  '⏳',
  '🎯',
  '📞',
  '🚀',
  '⭐',
  '📌',
  '🛠️',
  '📊',
  '😊',
  '😉',
] as const;

export const LOGISTICS_OWNER_META: Record<
  LogisticsResponsibility,
  {
    label: string;
    shortLabel: string;
    description: string;
    defaultIncoterms: 'EXW' | 'CIF' | 'FOB';
    badgeClass: string;
  }
> = {
  customer: {
    label: 'Müşteriye Ait',
    shortLabel: 'Müşteri',
    description: 'Nakliye ve gümrük organizasyonu müşteri tarafından yapılır (Fabrika teslim / EXW).',
    defaultIncoterms: 'EXW',
    badgeClass: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200',
  },
  kadnar: {
    label: "Kadnar Group'a Ait",
    shortLabel: 'Kadnar Group',
    description: 'Sevkiyat ve taşıma Kadnar Group tarafından organize edilir (CIF / DAP / DDP).',
    defaultIncoterms: 'CIF',
    badgeClass: 'bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-200',
  },
  shared: {
    label: 'Ortak (FOB)',
    shortLabel: 'Ortak (FOB)',
    description: 'Limana yüklemeye kadar Kadnar Group, deniz/varış sonrası müşteri sorumluluğunda.',
    defaultIncoterms: 'FOB',
    badgeClass: 'bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200',
  },
};

export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    version: '1.5.3',
    releasedAt: '2026-12-25',
    title: 'K CRM v1.5.3 — Web Formu Kaynak Site Etiketi',
    highlights: [
      'Web formundan gelen her müşteri kaydında kaynak site (örn. kadnargroup.com) ve form dili artık saklanıyor',
      'Müşteri listesinde (masaüstü + mobil) ve müşteri kartı başlığında kaynak site etiketi doğrudan görünüyor',
      'Kaynak sayfa bağlantısı güvenli ise tıklanabilir olarak açılıyor',
    ],
  },
  {
    version: '1.5.2',
    releasedAt: '2026-12-25',
    title: 'K CRM v1.5.2 — Gmail Okundu Durumu Eşitlemesi',
    highlights: [
      "Gmail'de okunmuş olan gelen e-postalar müşteri listesinde otomatik olarak okundu algılanıyor",
      'Daha önce çekilmiş maillerin Gmail okundu durumu sonraki senkronizasyonda otomatik güncelleniyor',
      "Elle 'Okunmadı' olarak işaretlenen e-postalar önceliğini koruyor",
    ],
  },
  {
    version: '1.5.1',
    releasedAt: '2026-12-25',
    title: 'K CRM v1.5.1 — İnce Zebra Liste ve Sade Müşteri Sekmeleri',
    highlights: [
      'Müşteri listesi ve tablosu ince zebra satırlara ve sol kenarda aşama renk çizgisine geçirildi',
      'Firma, Ülke, Aşama, Son Temas ve hızlı eylem (WhatsApp/Ara) sütunları aynı hizaya sabitlendi; okunmamış mail için küçük nokta eklendi',
      'Müşteri kartındaki sekmeler 4 ana sekmeye (Özet, Yazışmalar, Dosya/Teklif, Görevler) indirildi; diğerleri Diğer menüsünde toplandı',
    ],
  },
  {
    version: '1.5.0',
    releasedAt: '2026-12-24',
    title: 'K CRM v1.5.0 — Tek Çatı Arşiv ve Silinenler (Çöp Kutusu)',
    highlights: [
      'Sol menüye Yönetim Günlüğü altına Arşiv ve Silinenler bölümleri eklendi',
      'Süresi dolan, üretim dışı, pasif ve kaybedilen tüm talepler neden rozetiyle tek çatı altında Arşiv\'e toplandı',
      'Silinen müşteriler artık önce Silinenler\'e (Çöp Kutusu) düşer; tüm düzenleyebilen kullanıcılar tek tıkla geri yükleyebilir veya kalıcı silebilir',
    ],
  },
  {
    version: '1.4.9',
    releasedAt: '2026-12-24',
    title: 'K CRM v1.4.9 — Sadeleştirilmiş Mobil Arayüz & Daha Menüsü',
    highlights: [
      'Mobilde arama ve filtreler tek satıra indirildi; filtreler açılır/kapanır simgeye toplandı',
      'Mobil müşteri kartları sadeleştirildi: yalnızca firma adı, aşama, son temas süresi ve hızlı WhatsApp eylemi görünür',
      'Mobil alt menüde en sık kullanılan sekmeler + Daha menüsü bırakıldı (Günlük, Görevler, Genel Mailler, Ekip Sohbeti ve Ayarlar tek çekmecede)',
    ],
  },
  {
    version: '1.4.8',
    releasedAt: '2026-12-24',
    title: 'K CRM v1.4.8 — E-posta Zinciri, Cihaz Eşitliği ve Cmd+F Hızlı Arama',
    highlights: [
      'Müşteri e-postalarında "Yanıtla" dendiğinde gönderilen yanıt artık Gmail\'de aynı yazışma zincirinde kalır',
      'Okundu ve okunmadı durumu Google Sheets üzerinden senkronlanır; telefon ve bilgisayarda birebir aynı görünür',
      'Hızlı arama kısayolu Cmd+F / Ctrl+F olarak güncellendi',
    ],
  },
  {
    version: '1.4.7',
    releasedAt: '2026-12-24',
    title: 'K CRM v1.4.7 — Sürüme Özel Tanıtım Turu & Tek Tıkla Okunmadı',
    highlights: [
      'Tanıtım turu artık her güncellemede aynı sabit adımları tekrarlamak yerine o sürümün yeni özelliklerini gösterir',
      'Yeni sürümlerde özel vurgu adımı tanımlanmamışsa tur otomatik olarak o sürümün yenilik maddelerinden oluşturulur',
      'Genel Mailler ve Müşteri E-posta Kutusu\'nda kapalı satırların sağına tek tıkla Okundu / Okunmadı düğmesi eklendi',
    ],
  },
  {
    version: '1.4.6',
    releasedAt: '2026-12-24',
    title: 'K CRM v1.4.6 — Çoklu E-posta Seçimi, Silme ve Belirgin Okundu Ayrımı',
    highlights: [
      'Genel Mailler ve Müşteri E-posta Kutusu\'na Gmail tarzı onay kutuları ve "Tümünü Seç" çubuğu eklendi',
      'Seçili e-postalar tek tıkla okundu/okunmadı işaretlenebilir veya onaylı toplu/tekil olarak kalıcı silinebilir',
      'Silinen Gmail iletilerinin bir sonraki senkronizasyonda geri gelmesini önleyen arka uç kaydı eklendi',
      'Okunmamış mailler parlak beyaz zemin ve kalın başlıkla, okunmuş mailler sönük gri zemin ve normal yazıyla net ayrıldı',
    ],
  },
  {
    version: '1.4.5',
    releasedAt: '2026-12-24',
    title: 'K CRM v1.4.5 — Pasif Müşteri Durumu ve Takip Hatırlatmaları',
    highlights: [
      'Kaybedilmemiş ama beklemedeki potansiyel müşteriler için yeni "Pasif" durumu eklendi',
      'Müşteri listesinde Aktif / Pasif / Kaybedilen / Tümü sekmeleri ve Panoda (Kanban) ayrı "Pasif" sütunu açıldı',
      'Pasife alırken isteğe bağlı bekleme nedeni, not ve otomatik takip görevi oluşturan hatırlatma tarihi seçilebilir',
      'Pasif müşteriler listeden veya kart içinden tek tıkla tekrar "Aktif" duruma alınabilir',
    ],
  },
  {
    version: '1.4.4',
    releasedAt: '2026-12-23',
    title: 'K CRM v1.4.4 — Tek Açık E-posta (Akordeon) Görünümü',
    highlights: [
      'Müşteri E-posta Kutusu ve Genel Mailler listelerinde aynı anda yalnızca bir e-posta açık kalır; yeni bir mail açıldığında önceki otomatik kapanır',
      'Genel Mailler sekmeleri arasında geçiş yapılırken veya başka mail açıldığında açık kalan işlem formları temizlenir',
    ],
  },
  {
    version: '1.4.3',
    releasedAt: '2026-12-23',
    title: 'K CRM v1.4.3 — Sağ Alt Köşede Belirgin Müşteri Sohbeti',
    highlights: [
      'Müşteri Sohbeti düğmesi masaüstü, tablet ve tam sayfa mobilde sağ alt köşeye sabitlenen belirgin Kadnar turuncusu rozetli hap düğmeye taşındı',
      'Hızlı müşteri penceresinin (modal) masaüstü/tablet görünümünde aynı belirgin sağ alt düğme, mobilde ise alt araç çubuğunda öne çıkan Sohbet düğmesi eklendi',
      'Üst bilgi kartındaki sönük satır içi sohbet tekrarı kaldırıldı; alt boşluklar sohbet düğmesinin içerik örtmesini engelleyecek şekilde ayarlandı',
    ],
  },
  {
    version: '1.4.2',
    releasedAt: '2026-12-23',
    title: 'K CRM v1.4.2 — Kompakt Genel Mailler & Sol Menü Okunmamış Göstergesi',
    highlights: [
      'Genel Mailler ve Spama Düşen Mailler artık tek satırlık kompakt başlıklarla açılır; mailin üzerine tıklayınca tüm içerik, ekler ve işlemler açılır',
      'Okunmamış mailler açıldığında otomatik okundu işaretlenir; tümünü tek tıkla okundu yapma ve tekrar okunmadı işaretleme eklendi',
      'Sol menüde, üst sekmelerde ve mobil alt çubukta hem Genel Mailler hem Müşteriler için okunmamış e-posta sayıları mavi rozetle belirginleştirildi',
    ],
  },
  {
    version: '1.4.1',
    releasedAt: '2026-12-23',
    title: 'K CRM v1.4.1 — Mobil Sekme Çubuğu, Sol Menü Ferahlığı & Koyu Mod Cilası',
    highlights: [
      'Mobil müşteri penceresinde yatay iç sekme çubuğundaki sol kırpılma ve sağ ok çakışması doğal kaydırma ile düzeltildi; ince kaydırma çubuğu eklendi',
      'Daraltılmış sol menüde Yenile ve Koyu simgeleri arasına net boşluk eklendi; masaüstündeki tekrarlanan Genel Mailler düğmeleri ve yüzen sohbet yerine satır içi Müşteri Sohbeti kullanıldı',
      'E-postalar sekme rozeti yalnızca okunmamış sayısını mavi gösterecek şekilde netleştirildi; koyu modda etiket, silme ikonu ve aşama seçici kontrastı artırıldı',
    ],
  },
  {
    version: '1.4.0',
    releasedAt: '2026-12-23',
    title: 'K CRM v1.4.0 — Masaüstü Sol Menü & Çoklu Çalışma Alanı Sekmeleri',
    highlights: [
      'Masaüstünde tüm araçlar ve bölümler (Genel Mailler dahil) daraltılabilir sol menüde toplandı; tercihiniz otomatik hatırlanır',
      'Üst çubuk açık ekranlar ve çoklu müşteri sekmelerine ayrıldı; aynı anda birden fazla müşteri arasında kaldığınız sekmeden geçiş yapabilirsiniz',
      'Açık sekmeler sayfa yenilense de korunur; telefonda mevcut alt menü ve hızlı kayan müşteri penceresi aynen devam eder',
    ],
  },
  {
    version: '1.3.37',
    releasedAt: '2026-12-23',
    title: 'K CRM v1.3.37 — Sekme Çubuğu Kaydırma İyileştirmesi',
    highlights: [
      'Müşteri kartındaki yatay sekme çubuğunda sağ kaydırma oku için ek boşluk ve dinamik yeniden boyut takibi eklendi; son sekme artık okun altında kalmıyor',
    ],
  },
  {
    version: '1.3.36',
    releasedAt: '2026-12-23',
    title: 'K CRM v1.3.36 — Sade Renk Hiyerarşisi, Temiz Kartlar & Mobil Ferahlık',
    highlights: [
      'Parlak Kadnar turuncusu ana aksiyonlara ayrıldı; seçili sekmeler ve filtreler açık/koyu modda tek tip yüksek kontrastlı stile alındı',
      'Müşteri kartları temiz beyaz/koyu zemin ve yalnızca müşteri rengini taşıyan sol kenar şeridiyle sadeleştirildi; giden mailler sakin gri tona geçti',
      'Açık mod turuncu metinler ve koyu mod ikincil yazılar daha okunaklı hale getirildi; mobil müşteri penceresinde başlık, sekme ve alt aksiyon çubuğu ferahlatıldı',
    ],
  },
  {
    version: '1.3.35',
    releasedAt: '2026-12-23',
    title: 'K CRM v1.3.35 — İzleyici Rolü, Erişilebilirlik & Bellek Temizliği',
    highlights: [
      'Ana Pano boşken çıkan "İlk Müşteriyi Ekle" düğmesi yalnızca yazma yetkisi olan kullanıcılara görünür',
      'E-postalar sekme rozetinde ve pano kartlarındaki "Aç" düğmesinde ekran okuyucu/ipucu bilgileri iyileştirildi',
      'Müşteri mailleri toplu okundu işaretlendiğinde gereksiz okundu kayıtları temizlenir',
    ],
  },
  {
    version: '1.3.34',
    releasedAt: '2026-12-23',
    title: 'K CRM v1.3.34 — Pano Mail Rozeti, Sade Başlıklar & Yönetici API Koruması',
    highlights: [
      'Ana Pano\'daki sabitlenmiş müşteri kartlarında da yeni mail rozeti görünür ve tıklanınca doğrudan E-postalar sekmesini açar',
      'Pano ve Müşteriler başlık satırındaki tekrar eden "Yeni Müşteri" düğmeleri kaldırıldı; üst menü ve mobil + düğmesi korundu',
      'Ayarlar → Sistem içindeki "Gelişmiş: API Bağlantısı" bölümü yalnızca yöneticilere görünür',
      'Müşteri listesi boş durum açıklaması izleyici rolüne uygun şekilde sadeleştirildi',
    ],
  },
  {
    version: '1.3.33',
    releasedAt: '2026-12-23',
    title: 'K CRM v1.3.33 — Sadeleştirilmiş Arayüz (Excel İçe Aktarım Ayarlar\'da)',
    highlights: [
      'Excel / CSV İçe Aktar düğmesi Pano ve Müşteriler ekranlarından kaldırılarak Ayarlar → Sistem sekmesine taşındı',
      'Toplu içe aktarma düğmesi yalnızca yazma yetkisi olan kullanıcılara gösterilir',
    ],
  },
  {
    version: '1.3.32',
    releasedAt: '2026-12-23',
    title: 'K CRM v1.3.32 — Yeni Müşteri Etiketi, Kart Mail İşareti & Okundu/Okunmadı',
    highlights: [
      'Her Gmail taramasında bekleyen mailler de mevcut müşterilerle otomatik yeniden eşleştirilir',
      'Genel Mailler\'de mevcut müşteriye eşleşmeyen ve tedarikçi olmayan maillerde "Yeni Müşteri" etiketi görünür',
      'Yeni gelen maili olan müşteri kartlarında (Liste, Pano ve Başa Tutturulanlar) tıklanınca doğrudan E-postalar sekmesini açan bildirim rozeti belirir',
      'Hem müşteri kartındaki hem Genel Mailler\'deki e-postalar tek tıkla Okundu / Okunmadı olarak işaretlenebilir',
    ],
  },
  {
    version: '1.3.31',
    releasedAt: '2026-12-23',
    title: 'K CRM v1.3.31 — Genel Mailler, Akıllı Eşleştirme & Yeni Talep Bildirimi',
    highlights: [
      'Aday Kutusu adı her yerde "Genel Mailler" oldu; sekmelere göre açıklayıcı alt başlıklar ve sekme erişilebilirliği eklendi',
      'Mevcut müşteri mailleri artık birebir adresin yanı sıra aynı yazışma zinciri ve aynı şirket alan adından da otomatik tanınıp müşteri kartına bağlanır',
      'Bekleyen mailleri tek tıkla mevcut müşterilere eşleştiren "Müşterileri Eşleştir" düğmesi ve önerilen müşteri kartı rozeti eklendi',
      'Spam ve Tedarikçi dışındaki yeni müşteri talepleri Genel Mailler\'e düştüğünde yöneticilere otomatik bildirim gider',
    ],
  },
  {
    version: '1.3.30',
    releasedAt: '2026-12-23',
    title: 'K CRM v1.3.30 — Spama Düşen Mailler Başlığı',
    highlights: [
      'Spam mail sekmesi, modal başlığı ve boş durum metni "Aday Kutusu" yerine "Spama Düşen Mailler" olarak netleştirildi',
    ],
  },
  {
    version: '1.3.29',
    releasedAt: '2026-12-23',
    title: 'K CRM v1.3.29 — Daha Sade Müşteri Kartları',
    highlights: [
      'Müşteri kartları, süreç çubuğu ve hızlı aşama menüsündeki gereksiz "Sonraki" / sıradaki evreye taşı düğmeleri kaldırıldı',
      'Evre değişiklikleri mevcut açılır menü, ilerleme noktaları veya sürükle-bırak ile doğrudan yapılır',
    ],
  },
  {
    version: '1.3.28',
    releasedAt: '2026-12-22',
    title: 'K CRM v1.3.28 — Otomatik Müşteri / Tedarikçi E-posta Ayrımı',
    highlights: [
      'Gelen e-postalarda üretici, tedarikçi, satış sunumu ve hizmet teklifi mesajları otomatik ayırt edilir',
      'Tedarikçi mailleri ana Onay Bekleyenler listesini karıştırmadan ayrı Tedarikçi sekmesinde toplanır (dilerseniz yine müşteri yapabilirsiniz)',
      'Pano ve üst menüdeki Onay Bekleyenler sayacı artık yalnızca Spam ve Tedarikçi dışındaki müşteri taleplerini gösterir',
    ],
  },
  {
    version: '1.3.27',
    releasedAt: '2026-12-22',
    title: 'K CRM v1.3.27 — Gmail Spam Taraması, Otomatik Müşteri Eşleme & Spam Sekmesi',
    highlights: [
      'Gmail Spam klasörüne düşen kadnargroup.com ve kayıtlı müşteri mailleri otomatik taranır (Çöp Kutusu taranmaz)',
      'Kayıtlı müşterilerin Spam\'a düşen cevapları doğrudan müşteri kartındaki E-postalar sekmesine Spam rozetiyle eklenir',
      'Yeni/bilinmeyen adreslerin Spam mailleri Gelen E-postalar içindeki ayrı Spam sekmesinde toplanır ve tek tıkla Spam Değil ile Gmail gelen kutusuna taşınır',
    ],
  },
  {
    version: '1.3.26',
    releasedAt: '2026-12-22',
    title: 'K CRM v1.3.26 — Kompakt & Düzenli Ayarlar',
    highlights: [
      'Ayarlar sayfasındaki uzun formlar (Parola Değiştir, Yeni Üye Ekle, API Bağlantısı, iPhone adımları ve eski sürümler) varsayılan olarak katlanarak tek bakışta kompakt hale getirildi',
      'Ekip satırlarındaki ikincil işlemler "Diğer" menüsüne toplandı; yönetici olmayan kullanıcılar için boş ekip durumu eklendi',
      'Sekme erişilebilirliği (tabpanel / aria-controls) iyileştirildi',
    ],
  },
  {
    version: '1.3.25',
    releasedAt: '2026-12-22',
    title: 'K CRM v1.3.25 — Sadece @Etiketlenen Kişiye Bildirim',
    highlights: [
      'Genel ve müşteri sohbetlerinde @isim etiketi kullanıldığında mesaj sohbette kalır ama bildirim yalnızca etiketlenen ekip üyelerine gider',
      'Yazarken seçilen @isim rozetleri vurgulanır ve bildirimin kimlere gideceği tek satırda gösterilir',
      'Sınır kontrollü etiket eşleştirme sayesinde benzer kullanıcı adları yanlışlıkla etiketlenmez',
    ],
  },
  {
    version: '1.3.24',
    releasedAt: '2026-12-22',
    title: 'K CRM v1.3.24 — Kompakt Bildirimler, Push Teşhisi & Sade Ayarlar',
    highlights: [
      'Gelen telefon bildirimleri artık tek satırda sade ve kompakt başlık/özetle görünür (kısa metin sınırı ve hafif titreşim)',
      'Push gönderimi güvenli ikili Blob yapısına alındı; Test Bildirimi sonucu şifreleme durumu, HTTP kodu ve varsa hata nedenini açıkça gösterir ve tabloda pushDelivered alanını günceller',
      'Yönetim & Ayarlar sayfası hiçbir özellik kaldırılmadan Hesap, Bildirimler, Ekip ve Sistem sekmelerine toplandı',
    ],
  },
  {
    version: '1.3.23',
    releasedAt: '2026-12-22',
    title: 'K CRM v1.3.23 — Satır İçi E-posta Notları & Doğru Bildirim Yönlendirmesi',
    highlights: [
      'E-postalara bırakılan ekip içi notlar (ör. Teklif maili, İlk gelen mail) artık kapalı mail satırında başlığın hemen yanında küçük etiket olarak görünür',
      'E-posta notu bildirimleri arka uçta E-posta Notu başlığıyla oluşturulur ve tıklandığında doğrudan E-postalar sekmesini açar',
    ],
  },
  {
    version: '1.3.22',
    releasedAt: '2026-12-22',
    title: 'K CRM v1.3.22 — Kompakt Notlar, E-posta Baloncukları & Mobil Cila',
    highlights: [
      'Müşteri Notları artık kapalıyken tek satır başlık ve kısa özet olarak listelenir; dokununca tam metin, renk seçici, yorum baloncukları ve düzenleme açılır',
      'E-postalar sekmesindeki her iletiye ekip içi yorum baloncuğu (Not Bırak) eklenebilir; müşteriye gönderilmez ve satır üzerinde yorum sayısı görünür',
      'Mobil ve klavye cilası: dar mobilde e-posta tarihi kapalı satırda görünür, süreç ilerleme noktalarının dokunma alanı büyüdü ve Escape yalnızca açık süreç menüsünü kapatır',
    ],
  },
  {
    version: '1.3.21',
    releasedAt: '2026-12-22',
    title: 'K CRM v1.3.21 — Kompakt Müşteri Süreci',
    highlights: [
      'Müşteri süreci şeridinde yalnızca mevcut evre açılır menü düğmesi olarak gösterilir; diğer evreler tıklanabilir ilerleme noktaları ve açılır menü içinde toplanır',
    ],
  },
  {
    version: '1.3.20',
    releasedAt: '2026-12-22',
    title: 'K CRM v1.3.20 — Kompakt E-posta Satırları',
    highlights: [
      'Müşteri profillerindeki E-postalar sekmesinde tüm iletiler artık küçük, tek satırlık başlık listesi halinde açılır (#no, yön oku, başlık, ek sayısı ve tarih)',
      'Herhangi bir e-posta satırına dokunulduğunda mailin tüm içeriği, adresleri, ekleri ve Yanıtla düğmesi hemen altında açılır',
    ],
  },
  {
    version: '1.3.19',
    releasedAt: '2026-12-22',
    title: 'K CRM v1.3.19 — Sade & Toplu Görünüm (Etiketler Görünür)',
    highlights: [
      'Üst çubuktaki Yenile, Tema ve Ayarlar düğmeleri tek Profil açılır menüsüne toplandı; sağda yalnızca Ara, Genel Sohbet, Bildirimler ve Profil kaldı',
      'Müşteri penceresindeki 9 sekme önde en sık kullanılan 5 sekme + yanında \'Diğer ▾\' menüsü olacak şekilde düzenlendi',
      'Müşteri listesi ve pano kartlarında etiketler görünür kalırken ikincil aksiyonlar tek \'⋯\' menüsünde birleştirildi',
      'Ana panoda süreç dağılımı, ülke/kayıp özeti ve ekip WhatsApp rehberi katlanabilir \'Daha Fazla Analiz\' bölümüne alındı',
    ],
  },
  {
    version: '1.3.18',
    releasedAt: '2026-12-22',
    title: 'K CRM v1.3.18 — Zaman Akışı & Kompakt Müşteri Penceresi',
    highlights: [
      'Her müşteri profilinde Notlar ve E-postalar\'ı hiç karıştırmadan aşama değişimi, mail, not, dosya, teklif ve görevleri tarih sırasıyla tek yerde gösteren salt okunur Zaman Akışı sekmesi eklendi',
      'Müşteri balonu ve penceresi sadeleştirildi: tekrarlayan Başa Tuttur düğmesi, ikinci firma başlığı, mobil çift iletişim satırı ve açık renk şeridi toparlandı',
      'Sekme etiketleri kısaltılarak tek bakışta daha kompakt ve okunaklı bir görünüm sağlandı',
    ],
  },
  {
    version: '1.3.17',
    releasedAt: '2026-12-22',
    title: 'K CRM v1.3.17 — Genel Ekip Sohbeti & Anlık Telefon Bildirimleri',
    highlights: [
      'Üst çubuğa tüm ekibin müşteriden bağımsız yazışabileceği Genel Ekip Sohbeti eklendi (emoji, tepki, @etiketleme ve başa tutturma destekli)',
      'Genel Ekip Sohbeti, müşteri kartı sohbetleri ve belge/not yorumlarında mesajı yazan hariç tüm aktif ekibin telefonuna şifreli Web Push bildirimi gönderilir',
      'Sohbet ve Bildirimler içine tek dokunuşla Telefon Bildirimlerini Aç şeridi, Ayarlar\'a Test Bildirimi Gönder butonu ve bildirime dokununca doğrudan ilgili sohbete açılma eklendi',
    ],
  },
  {
    version: '1.3.16',
    releasedAt: '2026-12-22',
    title: 'K CRM v1.3.16 — Müşteri E-posta Kutusu (#1, #2 Sıralı), Otomatik Ek Dosya & Aday Kutusu',
    highlights: [
      'Her müşteri kartında Notlar\'ın yanında ayrı E-postalar sekmesi: hem müşteriden gelen hem sizin (K CRM veya Gmail üzerinden) gönderdiğiniz mailler tarih ve #1, #2 sıra numarasıyla Notlar\'a karışmadan takip edilir',
      'Gelen e-postalardaki PDF, DWG, DXF ve görsel ekleri otomatik olarak müşterinin Google Drive klasörüne ve Müşteri Dosyaları sekmesine kaydedilir',
      'Kayıtlı olmayan yeni adreslerden gelen e-postalar Aday Kutusu\'nda onaya sunulur; tek tıkla yeni müşteri açılır veya mevcut müşteriye bağlanır',
    ],
  },
  {
    version: '1.3.15',
    releasedAt: '2026-12-22',
    title: 'K CRM v1.3.15 — Renkli & Kare Sabit Müşteri Kartları, Emoji Sohbet ve Kaydırma İyileştirmeleri',
    highlights: [
      'Müşteri kartlarının tamamını 9 farklı renkle boyayabilir ve önemli müşterileri üstte küçük kare kutucuklar halinde (bilgi ve etiketleriyle) başa tutturabilirsiniz',
      'Ekip Sohbetine emoji seçici, mesajlara hızlı emoji tepkisi bırakma ve önemli mesajları sohbetin başına tutturma eklendi',
      'Bilgisayarda fare tekerleğiyle sayfa/balon kaydırma, Kanban Pano tut-sürükle kaydırma ve tekrarlayan sürüm bildirimi düzeltildi',
    ],
  },
  {
    version: '1.3.14',
    releasedAt: '2026-12-22',
    title: 'K CRM v1.3.14 — Şablonlu PDF Teklif + Mail, Çoklu Proje & Birleşik Takvim',
    highlights: [
      'Ürün/model bazlı antetli + düzenlenebilir teklif şablonları (şablon eklenmeden PDF üretimi kilitli), müşteri bazlı özelleştirme ve tek tıkla "PDF Üret ve Maille Gönder"',
      'Müşteri kartından, önizleme balonundan ve dosya kartlarından bağlı @kadnargroup.com hesabıyla 15 MB\'a kadar dosya ekli e-posta gönderimi',
      'Manuel döviz kuru girişi (USD/TRY kurları otomatik atanmaz), mükerrer telefon/e-posta uyarısı ve aynı müşteri altında birden fazla adres/proje + sipariş geçmişi takibi',
      'Birleşik Takvim & Görevler ekranı, 3 günlük sessiz teklif Pano uyarısı + telefon bildirimi ve ekip içi WhatsApp numara rehberi',
    ],
  },
  {
    version: '1.3.13',
    releasedAt: '2026-12-21',
    title: 'K CRM v1.3.13 — Yerel Mobil Deneyim Paketi',
    highlights: [
      'Aşağı çekerek yenileme (Pull-to-Refresh) ile Pano ve Müşteriler listesinde tek hareketle güncel veriler yüklenir',
      'Müşteri önizleme balonu üst tutamağından aşağı kaydırılarak kapatılabilir; altında tek elle WhatsApp, Ara ve Aşama Değiştir şeridi eklendi',
      'Mobil klavye açıldığında alt menü otomatik gizlenir; iPhone üst/alt güvenli ekran boşlukları ve hafif titreşim geri bildirimi eklendi',
    ],
  },
  {
    version: '1.3.12',
    releasedAt: '2026-12-21',
    title: 'K CRM v1.3.12 — Mobil Geri Tuşu Koruması & Web Sitesi Form Köprüsü',
    highlights: [
      'Telefonda geri tuşuna veya kaydırma hareketine basıldığında uygulamadan hemen çıkmaz; açık pencere, müşteri balonu/sayfası ve önceki sekmeler sırayla kapanır',
      'Ana Sayfada yanlışlıkla çıkmayı önlemek için "Çıkmak için tekrar geri basın" uyarısı eklendi',
      'kadnargroup.com formlarından gelen B2B talepler otomatik Yeni Talep olarak K CRM\'e düşer',
    ],
  },
  {
    version: '1.3.11',
    releasedAt: '2026-12-21',
    title: 'K CRM v1.3.11 — Müşteri Önizleme Balonu & Tam Sayfa Geçişi',
    highlights: [
      'Müşteri kartına tıklandığında hemen sayfa değiştirmek yerine tüm not, dosya, teklif, lojistik, görev ve sohbete erişim sunan önizleme balonu açılır',
      'Önizleme balonunun üstündeki "Tam Sayfa Aç" düğmesiyle tek tıkla tam müşteri sayfasına geçilebilir',
      'Balon kapatıldığında bulunduğunuz sekme ve liste konumu kaybolmadan çalışmaya devam edilir',
    ],
  },
  {
    version: '1.3.10',
    releasedAt: '2026-12-21',
    title: 'K CRM v1.3.10 — Üst "Uygulamayı İndir" Çubuğu',
    highlights: [
      'Telefon tarayıcısından açıldığında ekranın üstünde doğrudan "K CRM Uygulamasını İndir" çubuğu görünür',
      'Android Chrome/Edge cihazlarda tek dokunuşla kurulum penceresi açılır; iPhone Safari için 2 adımlık mini kurulum rehberi sunulur',
      'Uygulama ana ekrana kurulduğunda veya çubuk kapatıldığında bir daha görünmez',
    ],
  },
  {
    version: '1.3.9',
    releasedAt: '2026-12-21',
    title: 'K CRM v1.3.9 — Hesap & Ekip Profili Düzenleme',
    highlights: [
      'Ayarlar ekranına her kullanıcının kendi görünen adını, kullanıcı adını (@etiket) ve e-postasını güncelleyebileceği Hesap Bilgilerim bölümü eklendi',
      'Admin ve Süper Adminler ekip listesindeki diğer üyelerin Ad Soyad, Kullanıcı Adı ve E-posta bilgilerini de Düzenle penceresinden güncelleyebilir',
      'Kullanıcı adı değişikliği çakışmaya karşı korunur ve mevcut oturumu düşürmeden Google Drive veritabanına kaydedilir',
    ],
  },
  {
    version: '1.3.8',
    releasedAt: '2026-12-21',
    title: 'K CRM v1.3.8 — Varsayılan Google Drive Sunucu Bağlantısı Onarımı',
    highlights: [
      'Canlı GitHub Pages paketinde eksik kalan varsayılan Google Drive (Apps Script) sunucu bağlantısı geri yüklendi; tüm bilgisayar ve telefonlar otomatik olarak ortak bulut veritabanına bağlanır',
      'Yeni eklenen müşteriler ve tüm ekip profilleri (Admin, Satış, İzleyici) bütün cihazlarda eşzamanlı görünür',
    ],
  },
  {
    version: '1.3.7',
    releasedAt: '2026-12-21',
    title: 'K CRM v1.3.7 — Ana Sayfada Sağ Tık Etiketleme & Anında Güncelleme',
    highlights: [
      'Ana Sayfa (Pano) üzerindeki Son Eklenen Müşteriler listesinde de sağ tıkla (telefonda basılı tutarak) renkli etiket menüsü açılır ve etiketler görünür',
      'Etiket menüsü doğrudan sayfa üst katmanına taşındı; tarayıcı açılışında yeni sürüm kontrolü otomatik çalışır ve güncelleme düğmesi eski önbelleği temizler',
    ],
  },
  {
    version: '1.3.6',
    releasedAt: '2026-12-21',
    title: 'K CRM v1.3.6 — Sağ Tık & Basılı Tut ile Hızlı Müşteri Etiketleme',
    highlights: [
      'Masaüstünde herhangi bir müşteri satırına veya pano kartına sağ tıklayınca WhatsApp Business tarzı renkli etiket penceresi doğrudan açılır',
      'Telefonda müşteri satırına veya karta basılı tutunca (uzun basma) alttan açılan etiket menüsüyle tek dokunuşta etiket ekleyip kaldırabilirsiniz',
    ],
  },
  {
    version: '1.3.5',
    releasedAt: '2026-12-21',
    title: 'K CRM v1.3.5 — WhatsApp Business Tarzı Çok Renkli Müşteri Etiketleri',
    highlights: [
      'Her müşteriye ne ile ilgilendiğini ilk bakışta gösteren çok renkli WhatsApp Business tarzı etiketler (Flat-Pack Konteyner, LGS Çelik, Duvar Paneli, Bayi, Acil Teklif vb.) eklenebilir',
      '10 farklı renk seçeneğiyle yeni özel etiket oluşturabilir, listeden veya müşteri kartından tek tıkla birden fazla etiket atayabilirsiniz',
      'Müşteri listesi, pano kartları ve arama kutusu renkli etiketleri gösterir ve tek tıkla etikete göre filtreleme yapar',
    ],
  },
  {
    version: '1.3.4',
    releasedAt: '2026-12-21',
    title: 'K CRM v1.3.4 — Tam Müşteri Temizliği, LRU Dosya Önbelleği & Akıllı Menü Yönü',
    highlights: [
      'Müşteri silindiğinde bağlı not, belge, yorum, fiyat, lojistik, mesaj, görev, takvim, aktivite ve bildirim kayıtları da Google Sheets ve cihaz önbelleğinden otomatik temizlenir',
      'DWG ve PDF cihaz önbelleği gerçek LRU sırasına geçirildi: 40 dosya sınırında en uzun süredir açılmayan dosyalar temizlenir, sık kullanılan çizimler hep hazır kalır',
      'Uzun listelerde ekranın altındaki müşterilerin durum etiketi menüsü alt menüye taşmadan otomatik yukarı açılır',
    ],
  },
  {
    version: '1.3.3',
    releasedAt: '2026-12-21',
    title: 'K CRM v1.3.3 — Oturum İzolasyonu, Senkron Güvenliği & Mobil Menü Düzeltmesi',
    highlights: [
      'Çıkış veya oturum düşmesi (401) sonrası arka plandaki dosya yüklemelerinin yeni oturuma karışması engellendi',
      'Reddedilen yeni müşterilerde bekleyen dosya yüklemeleri anında iptal edilir ve önbellekte hayalet kart bırakılmaz',
      'Arka plan senkron sayacı dosya yüklemeleriyle tam uyumlu hale getirildi ve HTML açılışı güncel sürümü garantiler',
      'Mobilde durum etiketi menüsünün sol kenardan taşması giderildi, Montajda Geri Al işlemi montaj durumunu da geri alır ve silme onayı uygulama içi pencereye taşındı',
    ],
  },
  {
    version: '1.3.2',
    releasedAt: '2026-12-21',
    title: 'K CRM v1.3.2 — Kompakt Müşteri Satırları & Renkli Durum Etiketleri',
    highlights: [
      'Müşteri listesi büyük kartlardan ince, tek satırlık kompakt satır görünümüne geçirildi (mobilde 7–8 müşteri tek ekranda)',
      'Her müşterinin durumu renkli etiket simgesi ve sol kenar renk şeridiyle anında görünür ve tek tıkla değişir',
      'Pano sütunlarındaki kartlar da inceltilerek aynı ekranda daha fazla müşteri sığacak şekilde düzenlendi',
    ],
  },
  {
    version: '1.3.1',
    releasedAt: '2026-12-21',
    title: 'K CRM v1.3.1 — Anında Kayıt & Telefonda Beklemesiz Açılış',
    highlights: [
      'Yeni müşteri ekleme ve dosya/PDF yükleme işlemleri beklemeden ekrana yansır, arka planda Drive\'a kaydedilir',
      'Açılışta son veriler doğrudan önbellekten yüklenerek bekleme ekranı atlanır ve arka planda yenilenir',
    ],
  },
  {
    version: '1.3.0',
    releasedAt: '2026-12-21',
    title: 'K CRM v1.3.0 — İlerleme Çubuğu, Pano Görünümü & Kayıp Analizi',
    highlights: [
      'Müşteri profilinde görsel ilerleme çubuğu, tek tık "Sonraki Adım" düğmesi ve ayrı Kaybedildi akışı',
      'Kaybedilen Müşteri ve Kaybedilen Teklif ayrımı, hazır kayıp nedenleri ve panoda otomatik kayıp özeti',
      'Müşteriler ekranında sürükle-bırak Pano (sütunlu) görünüm ve listeden tek tıkla evre değiştirme menüsü',
      'Evre değişikliklerinde 5 saniyelik "Geri Al" şeridi ve Teklif Gönderildi aşamasında 3 günlük takip görevi önerisi',
    ],
  },
  {
    version: '1.2.0',
    releasedAt: '2026-12-21',
    title: 'K CRM v1.2.0 — Anında Hız, Akıllı Önbellek & Hızlı Arama',
    highlights: [
      'Önbellekten anında açılış, 0 ms arayüz tepkisi ve arka plan Drive senkronizasyon kuyruğu',
      'Kısmi (delta) senkronizasyon, sekme arka plandayken duraklatma ve 5 dk sunucu ön-ısıtma',
      'DWG / PDF cihaz önbelleği ve fotoğraf yüklerken otomatik sıkıştırma',
      'PDF, Excel ve CAD motorlarının yalnızca kullanıldığında yüklenmesi',
      'Tüm parola kutularında Şifreyi Göster/Gizle, kendi parolanı değiştirme, Hızlı Arama (⌘K / Ctrl+K) ve tek tıkla üye daveti kopyalama',
    ],
  },
  {
    version: '1.1.0',
    releasedAt: '2026-12-21',
    title: 'K CRM v1.1.0 — DWG Görüntüleyici & Ekip Görevleri',
    highlights: [
      'Uygulama içi DWG ve DXF görüntüleyici (yakınlaştırma, kaydırma, katman seçimi ve koyu/açık pafta görünümü)',
      'Alış ve satış fiyatlarında m², m³ ve Adet birim seçimi',
      'Lojistik planında sahiplik seçimi (Müşteriye Ait / Kadnar Group\'a Ait / Ortak FOB)',
      'Ekip üyelerine doğrudan görev atama, Görevler ekranı ve atanan kişiye anlık + telefon bildirimi',
      'Sadeleştirilmiş başlıklar: Müşteri Notları, Görevler ve Tutanak Geçmişi',
    ],
  },
  {
    version: '1.0.0',
    releasedAt: '2026-12-21',
    title: 'K CRM v1.0.0 — İlk Sürüm',
    highlights: [
      'Kadnar Group B2B müşteri profili, tek tık WhatsApp ve opsiyonel Montajda aşaması',
      'Renkli, başa tutturmalı ve yorum baloncuklu müşteri notları ile çalışma alanı',
      'Gelen dosyalar (PDF/DWG) ile bizim teklif belgelerimizin ayrı düzeni',
      'Çoklu kur (EUR/USD/TRY), gizli alış maliyeti yetkisi ve tek tık TR/EN PDF Ön Teklif (v1/v2)',
      'Müşteri profilinde sağ altta sabit ekip sohbeti, hedefli ekip takvimi ve Yönetim Günlüğü',
      'Excel/CSV içe aktarım, 2026 katalog paylaşımı, otomatik gece Drive yedeği ve kapalı ekran Push altyapısı',
    ],
  },
];

export interface StageDefinition {
  id: CustomerStage;
  label: string;
  shortLabel: string;
  badgeClass: string;
  dotColor: string;
  optionalInstallation?: boolean;
  isPassive?: boolean;
  isLost?: boolean;
  legacy?: boolean;
}

export const STAGE_DEFINITIONS: StageDefinition[] = [
  {
    id: 'new_lead',
    label: 'Yeni Müşteri',
    shortLabel: 'Yeni',
    badgeClass: 'border border-sky-300/90 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/80 dark:text-sky-200',
    dotColor: '#0284C7',
  },
  {
    id: 'quote_preparing',
    label: 'Teklif Hazırlanıyor',
    shortLabel: 'Hazırlık',
    badgeClass: 'border border-amber-300/90 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/80 dark:text-amber-200',
    dotColor: '#D97706',
  },
  {
    id: 'quote_sent',
    label: 'Teklif Gönderildi',
    shortLabel: 'Gönderildi',
    badgeClass: 'border border-orange-300/90 bg-orange-50 text-orange-950 dark:border-orange-800 dark:bg-orange-950/80 dark:text-orange-200',
    dotColor: '#F39211',
  },
  {
    id: 'accepted',
    label: 'Kabul Edildi',
    shortLabel: 'Kabul',
    badgeClass: 'border border-emerald-300/90 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200',
    dotColor: '#059669',
  },
  {
    id: 'in_production',
    label: 'Üretimde',
    shortLabel: 'Üretim',
    badgeClass: 'border border-violet-300/90 bg-violet-50 text-violet-900 dark:border-violet-800 dark:bg-violet-950/80 dark:text-violet-200',
    dotColor: '#7C3AED',
  },
  {
    id: 'delivered',
    label: 'Teslim Edildi',
    shortLabel: 'Teslim',
    badgeClass: 'border border-teal-300/90 bg-teal-50 text-teal-900 dark:border-teal-800 dark:bg-teal-950/80 dark:text-teal-200',
    dotColor: '#0D9488',
  },
  {
    id: 'in_installation',
    label: 'Montajda',
    shortLabel: 'Montaj',
    badgeClass: 'border border-indigo-300/90 bg-indigo-50 text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-200',
    dotColor: '#4F46E5',
    optionalInstallation: true,
  },
  {
    id: 'completed',
    label: 'Tamamlandı',
    shortLabel: 'Tamam',
    badgeClass: 'border border-zinc-300 bg-zinc-100 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100',
    dotColor: '#52525B',
  },
  {
    id: 'passive',
    label: 'Pasif',
    shortLabel: 'Pasif',
    badgeClass: 'border border-slate-300/90 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200',
    dotColor: '#64748B',
    isPassive: true,
  },
  {
    id: 'lost_customer',
    label: 'Kaybedilen Müşteri',
    shortLabel: 'Kayıp Müşteri',
    badgeClass: 'border border-rose-300/90 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/80 dark:text-rose-200',
    dotColor: '#E11D48',
    isLost: true,
  },
  {
    id: 'lost_quote',
    label: 'Kaybedilen Teklif',
    shortLabel: 'Kayıp Teklif',
    badgeClass: 'border border-red-300/90 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/80 dark:text-red-200',
    dotColor: '#DC2626',
    isLost: true,
  },
  {
    id: 'rejected',
    label: 'Kaybedildi (Eski)',
    shortLabel: 'Kaybedildi',
    badgeClass: 'border border-rose-300/90 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/80 dark:text-rose-200',
    dotColor: '#BE123C',
    isLost: true,
    legacy: true,
  },
];

export function getStageDef(stage: CustomerStage): StageDefinition {
  return STAGE_DEFINITIONS.find((s) => s.id === stage) ?? STAGE_DEFINITIONS[0];
}

export function getVisibleStages(includesInstallation: boolean): StageDefinition[] {
  return STAGE_DEFINITIONS.filter(
    (s) => !s.legacy && (!s.optionalInstallation || includesInstallation),
  );
}

export const PRODUCT_GROUP_LABELS: Record<ProductGroup, string> = {
  prefab_materials: 'Prefabrik Yapı Malzemeleri (Panel / CKD)',
  light_steel: 'Hafif Çelik (LGS) Yapılar',
  flatpack_container: 'Flat-Pack / Modüler Konteyner',
  steel_hangar: 'Endüstriyel Çelik Hangar',
  workforce_camp: 'Şantiye / İşçi Kampı',
  other: 'Diğer B2B Proje',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Süper Admin',
  ADMIN: 'Admin',
  SALES: 'Satış Temsilcisi',
  VIEWER: 'İzleyici',
};

export const CARD_COLORS: Record<
  CardColor,
  { label: string; bgClass: string; swatch: string; borderClass: string }
> = {
  white: {
    label: 'Beyaz',
    bgClass: 'bg-white dark:bg-zinc-900',
    borderClass: 'border-zinc-200 dark:border-zinc-800',
    swatch: '#FFFFFF',
  },
  amber: {
    label: 'Kadnar Amber',
    bgClass: 'bg-amber-50 dark:bg-amber-950/40',
    borderClass: 'border-amber-300 dark:border-amber-700/60',
    swatch: '#FDE68A',
  },
  sand: {
    label: 'Kum Beji',
    bgClass: 'bg-stone-100 dark:bg-stone-900/70',
    borderClass: 'border-stone-300 dark:border-stone-700',
    swatch: '#E7E5E4',
  },
  sage: {
    label: 'Adaçayı',
    bgClass: 'bg-emerald-50 dark:bg-emerald-950/40',
    borderClass: 'border-emerald-300 dark:border-emerald-700/60',
    swatch: '#A7F3D0',
  },
  ice: {
    label: 'Buz Mavisi',
    bgClass: 'bg-sky-50 dark:bg-sky-950/40',
    borderClass: 'border-sky-300 dark:border-sky-700/60',
    swatch: '#BAE6FD',
  },
  coral: {
    label: 'Mercan',
    bgClass: 'bg-rose-50 dark:bg-rose-950/40',
    borderClass: 'border-rose-300 dark:border-rose-700/60',
    swatch: '#FECDD3',
  },
};

export const CALENDAR_TYPE_META: Record<
  CalendarEventType,
  { label: string; badgeClass: string; dotColor: string }
> = {
  shipment: {
    label: 'Sevkiyat',
    badgeClass: 'bg-orange-100 text-orange-950 dark:bg-orange-950 dark:text-orange-200',
    dotColor: '#F39211',
  },
  meeting: {
    label: 'Müşteri Görüşmesi',
    badgeClass: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200',
    dotColor: '#0284C7',
  },
  installation: {
    label: 'Montaj',
    badgeClass: 'bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200',
    dotColor: '#4F46E5',
  },
  team_meeting: {
    label: 'Ekip Toplantısı',
    badgeClass: 'bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200',
    dotColor: '#7C3AED',
  },
  payment: {
    label: 'Ödeme / Tahsilat',
    badgeClass: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
    dotColor: '#059669',
  },
};

export interface KadnarCatalogAsset {
  id: string;
  title: string;
  subtitle: string;
  fileName: string;
  webUrl: string;
  whatsappTextEn: string;
}

export const KADNAR_CATALOGS_2026: KadnarCatalogAsset[] = [
  {
    id: 'cat-general',
    title: 'Kadnar Group Genel Katalog 2026',
    subtitle: 'Tüm B2B ihracat ürün grupları (39 ülke, 750+ proje)',
    fileName: 'Kadnar_Group_Catalog_2026.pdf',
    webUrl: 'https://kadnargroup.com',
    whatsappTextEn:
      'Hello from Kadnar Group (exporting to 39 countries since 2016). Please review our 2026 B2B Product Catalog: https://kadnargroup.com',
  },
  {
    id: 'cat-prefab',
    title: 'Prefabrik Ev & Panel Malzemeleri Kataloğu 2026',
    subtitle: 'Fibercement + EPS pres paneller, CKD kitler & aksesuarlar',
    fileName: 'Kadnar_Group_Prefab_Homes_Catalog_2026.pdf',
    webUrl: 'https://kadnargroup.com/prefabricated-house-materials/',
    whatsappTextEn:
      'Hello from Kadnar Group. Here is our Prefabricated House Materials & CKD Export Catalog overview: https://kadnargroup.com/prefabricated-house-materials/',
  },
  {
    id: 'cat-lgs',
    title: 'Hafif Çelik (LGS) Yapı Sistemleri Kataloğu 2026',
    subtitle: 'Galvanizli hafif çelik karkas konut ve ticari yapılar',
    fileName: 'Kadnar_Group_Light_Steel_Homes_Catalog_2026.pdf',
    webUrl: 'https://kadnargroup.com/light-steel-house-materials/',
    whatsappTextEn:
      'Hello from Kadnar Group. Here is our Light-Gauge Steel (LGS) Building Systems catalog page: https://kadnargroup.com/light-steel-house-materials/',
  },
  {
    id: 'cat-containers',
    title: 'Flat-Pack & Modüler Konteyner Kataloğu 2026',
    subtitle: '8-in-1 flat-pack konteyner ve şantiye yerleşkeleri',
    fileName: 'Kadnar_Group_Containers_Catalog_2026.pdf',
    webUrl: 'https://kadnargroup.com/modular-containers/',
    whatsappTextEn:
      'Hello from Kadnar Group. Here is our Flat-Pack & Modular Container Systems catalog page: https://kadnargroup.com/modular-containers/',
  },
];

export const EXPORT_COUNTRIES: string[] = [
  'Almanya',
  'Fransa',
  'Bulgaristan',
  'Romanya',
  'Yunanistan',
  'İngiltere',
  'Hollanda',
  'Belçika',
  'Avusturya',
  'İsviçre',
  'İtalya',
  'İspanya',
  'Portekiz',
  'Polonya',
  'Çekya',
  'Macaristan',
  'Hırvatistan',
  'Sırbistan',
  'Arnavutluk',
  'Kosova',
  'Kuzey Makedonya',
  'Bosna Hersek',
  'Karadağ',
  'Slovakya',
  'Slovenya',
  'İsveç',
  'Norveç',
  'Danimarka',
  'Finlandiya',
  'İrlanda',
  'İsrail',
  'BAE',
  'Suudi Arabistan',
  'Katar',
  'Irak',
  'Libya',
  'Fas',
  'Gürcistan',
  'Azerbaycan',
  'Türkiye',
  'ABD',
  'Kanada',
  'Diğer',
];
