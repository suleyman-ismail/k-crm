import { APP_VERSION, CHANGELOG_RELEASES } from '@/domain/constants';

function compareTourVersions(a: string, b: string): number {
  const pa = a.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

export const FEATURE_TOUR_VERSION = APP_VERSION;
export const FEATURE_TOUR_STORAGE_KEY = 'kcrm_feature_tour_seen_version';

export type TourTargetTab =
  | 'dashboard'
  | 'customers'
  | 'inbox'
  | 'tasks'
  | 'calendar'
  | 'journal'
  | 'archive'
  | 'trash'
  | 'settings';

export interface FeatureTourStep {
  id: string;
  badge: string;
  title: string;
  description: string;
  targetSelector?: string;
  navigateTab?: TourTargetTab;
}

const VERSION_TOUR_STEPS: Record<string, FeatureTourStep[]> = {
  '1.5.3': [
    {
      id: 'v153-source-site',
      badge: 'v1.5.3',
      title: 'Web formu kaynak site etiketi',
      description:
        'Web formlarından gelen her müşteri kaydında hangi web sitesinden geldiği (ör. kadnargroup.com) ve dili hem listede hem müşteri kartında görünür.',
      navigateTab: 'customers',
    },
  ],
  '1.5.2': [
    {
      id: 'v152-gmail-read-sync',
      badge: 'v1.5.2',
      title: 'Gmail okundu durumu otomatik',
      description:
        "Gmail'de zaten okuduğunuz gelen mailler artık müşteri listesinde okunmamış sayılmaz; sadece gerçekten okunmamış maillerin sayısı görünür.",
      navigateTab: 'customers',
    },
  ],
  '1.5.1': [
    {
      id: 'v151-zebra-rows',
      badge: 'v1.5.1',
      title: 'İnce zebra satırlar ve aşama çizgisi',
      description:
        'Müşteri listesi artık daha ince, dönüşümlü zebra zeminli ve sol kenarda aşama renk çizgili; tek bakışta ayrım kolaylaştı.',
      navigateTab: 'customers',
    },
    {
      id: 'v151-aligned-columns',
      badge: 'v1.5.1',
      title: 'Sabit hizalı sütunlar ve mail noktası',
      description:
        'Firma, Ülke, Aşama, Son Temas ve WhatsApp/Ara eylemleri aynı hizaya sabitlendi; okunmamış mail varsa firma yanında küçük nokta görünür.',
      navigateTab: 'customers',
    },
    {
      id: 'v151-compact-tabs',
      badge: 'v1.5.1',
      title: 'Daha sade müşteri sekmeleri',
      description:
        'Müşteri kartında önde Özet, Yazışmalar, Dosya/Teklif ve Görevler duruyor; Notlar, Teklifler, Projeler, Fiyat & PDF ve Lojistik Diğer menüsünde.',
      navigateTab: 'customers',
    },
  ],
  '1.5.0': [
    {
      id: 'v150-clean-customers',
      badge: 'v1.5.0',
      title: 'Daha temiz Müşteriler ekranı',
      description:
        'Ana Müşteriler listesinde artık yalnızca aktif talepler görünür. Pasif, kaybedilen, süresi dolan ve üretim dışı kayıtlar tek çatı altında Arşiv\'e taşındı.',
      navigateTab: 'customers',
    },
    {
      id: 'v150-archive',
      badge: 'v1.5.0',
      title: 'Sol menüde tek çatı Arşiv',
      description:
        'Yönetim Günlüğü altındaki Arşiv\'de her kaydın neden orada olduğu rozetle görünür (Süresi Doldu, Üretim Dışı, Pasif, Kaybedilen, Diğer) ve tek tıkla aktifleştirilebilir.',
      navigateTab: 'archive',
    },
    {
      id: 'v150-trash',
      badge: 'v1.5.0',
      title: 'Silinenler (Çöp Kutusu)',
      description:
        'Silinen müşteriler hemen kaybolmak yerine Silinenler\'e düşer. Düzenleme yetkisi olan tüm kullanıcılar buradan geri yükleyebilir veya kalıcı silebilir.',
      navigateTab: 'trash',
    },
  ],
  '1.4.9': [
    {
      id: 'v149-mobile-search',
      badge: 'v1.4.9',
      title: 'Tek satır mobil arama ve filtre',
      description:
        'Mobilde arama kutusu ve filtreler tek satıra toplandı; filtre simgesine basarak aşama, ülke ve etiket filtrelerini açıp kapatabilirsiniz.',
      navigateTab: 'customers',
    },
    {
      id: 'v149-mobile-cards',
      badge: 'v1.4.9',
      title: 'Hafifletilmiş mobil kartlar',
      description:
        'Müşteri listesi mobilde yalnızca firma adı, aşama, son temas süresi ve hızlı WhatsApp düğmesini gösterir; tüm detaylar karta tıklayınca açılır.',
      navigateTab: 'customers',
    },
    {
      id: 'v149-mobile-more',
      badge: 'v1.4.9',
      title: 'Yeni Daha menüsü',
      description:
        'Alt çubuk sadeleştirildi; Günlük, Görevler, Genel Mailler, Ekip Sohbeti, Yenile ve Ayarlar artık sağ alttaki "Daha" çekmecesinde.',
    },
  ],
  '1.4.8': [
    {
      id: 'v148-thread-reply',
      badge: 'v1.4.8',
      title: 'E-posta yanıtları aynı zincirde kalıyor',
      description:
        'Bir müşteri e-postasına "Yanıtla" dediğinizde gönderilen cevap Gmail\'de yeni konu açmak yerine aynı yazışma zincirine eklenir.',
    },
    {
      id: 'v148-read-sync',
      badge: 'Eşitleme',
      title: 'Telefon ve bilgisayarda aynı okundu durumu',
      description:
        'Okundu ve okunmadı işaretleriniz artık hesabınızla sunucuda saklanır; cihaz değiştirdiğinizde aynı şekilde görünür.',
      targetSelector: '[data-tour="inbox-toolbar"]',
      navigateTab: 'inbox',
    },
    {
      id: 'v148-cmd-f',
      badge: 'Kısayol',
      title: 'Hızlı arama artık Cmd+F / Ctrl+F',
      description:
        'K CRM içinde istediğiniz an Cmd+F (Windows\'ta Ctrl+F) tuşlarına basarak hızlı aramayı açabilirsiniz.',
    },
  ],
  '1.4.7': [
    {
      id: 'v147-dynamic-tour',
      badge: 'v1.4.7',
      title: 'Artık her sürüm kendi yeniliklerini tanıtıyor',
      description:
        'Tanıtım turu artık her defasında aynı adımları tekrarlamaz. Bundan sonraki her güncellemede yalnızca o sürümde eklenen yeni özellikler otomatik olarak gösterilir.',
    },
    {
      id: 'v147-inbox-multiselect',
      badge: 'E-posta',
      title: 'Tek tıkla Okunmadı, çoklu seçim ve onaylı silme',
      description:
        'Kapalı e-posta satırlarının sağındaki simgeyle maili açmadan tek tıkla okundu/okunmadı işaretleyebilirsiniz. Onay kutularıyla toplu seçim ve onaylı kalıcı silme de hazır.',
      targetSelector: '[data-tour="inbox-toolbar"]',
      navigateTab: 'inbox',
    },
    {
      id: 'v147-customers-table',
      badge: 'Tablo',
      title: 'Yeni Tablo görünümü ve Pasif durumu',
      description:
        'Müşteriler ekranındaki Liste, Pano ve Tablo görünümlerinden bekleyen müşterileri Pasif durumuna alabilir, takip hatırlatması ekleyebilirsiniz.',
      targetSelector: '[data-tour="customers-view-modes"]',
      navigateTab: 'customers',
    },
  ],
  '1.4.6': [
    {
      id: 'v146-welcome',
      badge: 'v1.4.6',
      title: 'Çoklu e-posta seçimi ve silme',
      description:
        'Genel Mailler ve Müşteri E-posta Kutusu Gmail tarzı çoklu seçim, onaylı kalıcı silme ve belirgin okundu/okunmadı ayrımıyla güncellendi.',
      navigateTab: 'inbox',
    },
    {
      id: 'v146-inbox-toolbar',
      badge: 'E-posta',
      title: 'Sekmeler ve okunmamış sayaçları',
      description:
        'Onay Bekleyenler, Tedarikçi, Spam ve Arşiv sekmeleri arasında tek tıkla geçiş yapıp okunmamış mailleri hemen ayırt edebilirsiniz.',
      targetSelector: '[data-tour="inbox-toolbar"]',
      navigateTab: 'inbox',
    },
    {
      id: 'v146-inbox-bulk',
      badge: 'Toplu İşlem',
      title: 'Tümünü Seç, Okundu / Okunmadı ve Sil',
      description:
        'Bu çubuktan sekmedeki tüm mailleri seçebilir, toplu okundu/okunmadı yapabilir veya silinen maillerin geri gelmeyeceği şekilde kalıcı silebilirsiniz.',
      targetSelector: '[data-tour="inbox-bulk-bar"]',
      navigateTab: 'inbox',
    },
  ],
  '1.4.5': [
    {
      id: 'welcome',
      badge: 'v1.4.5',
      title: 'Yeni K CRM arayüzüne hoş geldiniz',
      description:
        'K CRM daha modern kartlar, yumuşak geçişler, canlı grafikler ve yeni Tablo görünümüyle güncellendi. Kısa turda yeniliklere birlikte göz atalım.',
      navigateTab: 'dashboard',
    },
    {
      id: 'chrome-tabs',
      badge: 'Sekmeler',
      title: 'Chrome tarzı çalışma sekmeleri',
      description:
        'Üst sekme şeridi artık gri; yalnızca açık olan sekme beyaz görünür. Birden fazla müşteriyi ve bölümü aynı anda açık tutup hızlıca geçiş yapabilirsiniz.',
      targetSelector: '[data-tour="workspace-tabs"]',
      navigateTab: 'dashboard',
    },
    {
      id: 'dashboard-charts',
      badge: 'Analiz',
      title: 'Canlı satış hunisi ve ülke grafikleri',
      description:
        'Aşamalara göre müşteri sayısını ve en aktif ülkeleri anlık görebilirsiniz. Çubuklara tıklayarak doğrudan müşteri listesine geçebilirsiniz.',
      targetSelector: '[data-tour="dashboard-charts"]',
      navigateTab: 'dashboard',
    },
    {
      id: 'customers-table',
      badge: 'Tablo',
      title: 'Yeni Tablo görünümü ve Pasif durumu',
      description:
        'Müşteriler ekranında artık Liste ve Pano yanında Excel gibi sıralanabilir Tablo görünümü var. Sütunları gizleyip gösterebilir, bekleyen müşterileri Pasif durumuna alabilirsiniz.',
      targetSelector: '[data-tour="customers-view-modes"]',
      navigateTab: 'customers',
    },
  ],
};

function buildStepsFromChangelog(version: string): FeatureTourStep[] {
  const release =
    CHANGELOG_RELEASES.find((item) => item.version === version) ??
    CHANGELOG_RELEASES[0];

  if (!release) {
    return VERSION_TOUR_STEPS['1.4.7'];
  }

  const shortTitle = release.title.includes('—')
    ? release.title.split('—').slice(1).join('—').trim()
    : release.title;

  return [
    {
      id: `v${release.version}-intro`,
      badge: `v${release.version}`,
      title: shortTitle || `K CRM v${release.version}`,
      description:
        'Bu güncellemede eklenen yeni özelliklere hızlıca göz atalım.',
    },
    ...release.highlights.map((highlight, idx) => ({
      id: `v${release.version}-highlight-${idx + 1}`,
      badge: `Yenilik ${idx + 1}`,
      title: `v${release.version} yeniliği`,
      description: highlight,
    })),
  ];
}

export function getFeatureTourStepsForVersion(
  version: string = APP_VERSION,
): FeatureTourStep[] {
  return VERSION_TOUR_STEPS[version] ?? buildStepsFromChangelog(version);
}

export const FEATURE_TOUR_STEPS: FeatureTourStep[] =
  getFeatureTourStepsForVersion(APP_VERSION);

export function hasSeenFeatureTour(
  version: string = APP_VERSION,
): boolean {
  try {
    const seen = localStorage.getItem(FEATURE_TOUR_STORAGE_KEY);
    if (!seen) return false;
    return compareTourVersions(seen, version) >= 0;
  } catch {
    return true;
  }
}

export function markFeatureTourSeen(version: string = APP_VERSION): void {
  try {
    if (compareTourVersions(version, APP_VERSION) > 0) return;
    const seen = localStorage.getItem(FEATURE_TOUR_STORAGE_KEY);
    if (seen && compareTourVersions(seen, version) >= 0) return;
    localStorage.setItem(FEATURE_TOUR_STORAGE_KEY, version);
  } catch {
    // Ignore storage errors
  }
}
