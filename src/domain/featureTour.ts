export const FEATURE_TOUR_VERSION = '1.4.5-ui-tour';
export const FEATURE_TOUR_STORAGE_KEY = 'kcrm_feature_tour_seen_version';

export type TourTargetTab = 'dashboard' | 'customers' | 'settings';

export interface FeatureTourStep {
  id: string;
  badge: string;
  title: string;
  description: string;
  targetSelector?: string;
  navigateTab?: TourTargetTab;
}

export const FEATURE_TOUR_STEPS: FeatureTourStep[] = [
  {
    id: 'welcome',
    badge: 'Yeni',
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
];

export function hasSeenFeatureTour(version: string = FEATURE_TOUR_VERSION): boolean {
  try {
    return localStorage.getItem(FEATURE_TOUR_STORAGE_KEY) === version;
  } catch {
    return true;
  }
}

export function markFeatureTourSeen(version: string = FEATURE_TOUR_VERSION): void {
  try {
    localStorage.setItem(FEATURE_TOUR_STORAGE_KEY, version);
  } catch {
    // Ignore storage errors
  }
}
