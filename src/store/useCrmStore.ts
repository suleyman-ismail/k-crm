import { create } from 'zustand';
import type {
  ActivityLog,
  AppNotification,
  BackupStatus,
  CalendarEvent,
  Customer,
  CustomerDetailTab,
  CustomerMessage,
  CustomerStage,
  CustomerTask,
  ItemComment,
  LogisticsPayment,
  ManagementJournalEntry,
  PricingItem,
  UserProfile,
  UserRole,
  WorkspaceItem,
} from '@/types/crm';
import { crmApi, getStoredToken } from '@/data/apiClient';

export type ActiveTab = 'dashboard' | 'customers' | 'tasks' | 'calendar' | 'journal' | 'settings';

export interface ToastNotice {
  id: string;
  kind: 'success' | 'error' | 'info';
  message: string;
}

interface CrmStoreState {
  initialized: boolean;
  loading: boolean;
  syncing: boolean;
  darkMode: boolean;
  activeTab: ActiveTab;
  selectedCustomerId: string | null;
  selectedCustomerTab: CustomerDetailTab;
  chatDrawerOpen: boolean;
  newCustomerModalOpen: boolean;
  notificationsDrawerOpen: boolean;
  toasts: ToastNotice[];

  user: UserProfile | null;
  users: UserProfile[];
  customers: Customer[];
  workspaceItems: WorkspaceItem[];
  itemComments: ItemComment[];
  pricingItems: PricingItem[];
  logisticsPayments: LogisticsPayment[];
  customerMessages: CustomerMessage[];
  tasks: CustomerTask[];
  calendarEvents: CalendarEvent[];
  managementJournal: ManagementJournalEntry[];
  notifications: AppNotification[];
  activityLogs: ActivityLog[];
  backupStatus: BackupStatus;
  vapidPublicKey: string;

  pushToast: (kind: ToastNotice['kind'], message: string) => void;
  dismissToast: (id: string) => void;
  toggleDarkMode: () => void;
  setActiveTab: (tab: ActiveTab) => void;
  openCustomer: (customerId: string, openChat?: boolean, initialTab?: CustomerDetailTab) => void;
  closeCustomer: () => void;
  setChatDrawerOpen: (open: boolean) => void;
  setNewCustomerModalOpen: (open: boolean) => void;
  setNotificationsDrawerOpen: (open: boolean) => void;

  hydrate: (silent?: boolean) => Promise<void>;
  setupLocalAdmin: (input: {
    username: string;
    password: string;
    fullName: string;
    email: string;
  }) => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;

  createUser: (input: {
    username: string;
    password: string;
    fullName: string;
    email: string;
    role: UserRole;
    canViewCosts: boolean;
  }) => Promise<void>;
  updateUser: (input: {
    id: string;
    fullName?: string;
    email?: string;
    role?: UserRole;
    canViewCosts?: boolean;
    active?: boolean;
  }) => Promise<void>;
  resetUserPassword: (id: string, newPassword: string) => Promise<void>;

  createCustomer: (
    input: Omit<Customer, 'id' | 'driveFolderId' | 'driveFolderUrl' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  ) => Promise<Customer>;
  updateCustomer: (id: string, input: Partial<Customer>) => Promise<void>;
  updateCustomerStage: (id: string, stage: CustomerStage, rejectionReason?: string) => Promise<void>;
  deleteCustomer: (id: string) => Promise<void>;

  saveWorkspaceItem: (
    input: Omit<WorkspaceItem, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'> & { id?: string },
  ) => Promise<void>;
  uploadWorkspaceFile: (input: {
    customerId: string;
    bucket: 'client_file' | 'our_doc';
    title: string;
    content: string;
    color: WorkspaceItem['color'];
    pinned: boolean;
    fileName: string;
    mimeType: string;
    fileSize: number;
    base64Data: string;
    previewDataUrl?: string;
    versionLabel?: string;
  }) => Promise<void>;
  deleteWorkspaceItem: (id: string) => Promise<void>;

  addItemComment: (itemId: string, customerId: string, body: string) => Promise<void>;
  deleteItemComment: (id: string) => Promise<void>;

  savePricingItem: (input: Omit<PricingItem, 'id' | 'updatedAt'> & { id?: string }) => Promise<void>;
  deletePricingItem: (id: string) => Promise<void>;
  saveLogisticsPayment: (
    input: Omit<LogisticsPayment, 'id' | 'updatedAt'> & { id?: string },
  ) => Promise<void>;

  sendCustomerMessage: (customerId: string, body: string, mentions: string[]) => Promise<void>;
  markCustomerMessagesRead: (customerId: string) => Promise<void>;

  saveTask: (
    input: Omit<CustomerTask, 'id' | 'completed' | 'completedAt' | 'createdBy' | 'createdAt'> & {
      id?: string;
      completed?: boolean;
    },
  ) => Promise<void>;
  toggleTask: (id: string, completed: boolean) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  saveCalendarEvent: (
    input: Omit<CalendarEvent, 'id' | 'createdBy' | 'createdAt'> & { id?: string },
  ) => Promise<void>;
  deleteCalendarEvent: (id: string) => Promise<void>;

  saveJournalEntry: (
    input: Omit<ManagementJournalEntry, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'> & {
      id?: string;
    },
  ) => Promise<void>;
  deleteJournalEntry: (id: string) => Promise<void>;

  markNotificationsRead: (ids?: string[]) => Promise<void>;
  importCustomersBatch: (
    customers: Array<{
      companyName: string;
      contactName: string;
      phone: string;
      email: string;
      country: string;
      city: string;
      address: string;
      productGroup: Customer['productGroup'];
    }>,
  ) => Promise<{ addedCount: number; skippedCount: number }>;
  triggerBackupNow: () => Promise<BackupStatus>;
}

const initialDark =
  typeof localStorage !== 'undefined' && localStorage.getItem('kcrm_theme') === 'dark';

export const useCrmStore = create<CrmStoreState>((set, get) => ({
  initialized: false,
  loading: false,
  syncing: false,
  darkMode: initialDark,
  activeTab: 'dashboard',
  selectedCustomerId: null,
  selectedCustomerTab: 'notes',
  chatDrawerOpen: false,
  newCustomerModalOpen: false,
  notificationsDrawerOpen: false,
  toasts: [],

  user: null,
  users: [],
  customers: [],
  workspaceItems: [],
  itemComments: [],
  pricingItems: [],
  logisticsPayments: [],
  customerMessages: [],
  tasks: [],
  calendarEvents: [],
  managementJournal: [],
  notifications: [],
  activityLogs: [],
  backupStatus: {
    lastBackupAt: '',
    lastBackupUrl: '',
    backupCount: 0,
    autoSchedule: 'Her gece 03:00 (Google Drive)',
  },
  vapidPublicKey: '',

  pushToast: (kind, message) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, kind, message }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3600);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  toggleDarkMode: () =>
    set((s) => {
      const next = !s.darkMode;
      localStorage.setItem('kcrm_theme', next ? 'dark' : 'light');
      return { darkMode: next };
    }),

  setActiveTab: (tab) =>
    set({ activeTab: tab, selectedCustomerId: null, selectedCustomerTab: 'notes', chatDrawerOpen: false }),

  openCustomer: (customerId, openChat = false, initialTab = 'notes') =>
    set({
      activeTab: 'customers',
      selectedCustomerId: customerId,
      selectedCustomerTab: initialTab,
      chatDrawerOpen: openChat,
      notificationsDrawerOpen: false,
    }),

  closeCustomer: () => set({ selectedCustomerId: null, selectedCustomerTab: 'notes', chatDrawerOpen: false }),
  setChatDrawerOpen: (open) => set({ chatDrawerOpen: open }),
  setNewCustomerModalOpen: (open) => set({ newCustomerModalOpen: open }),
  setNotificationsDrawerOpen: (open) => set({ notificationsDrawerOpen: open }),

  hydrate: async (silent = false) => {
    if (!getStoredToken()) {
      set({ initialized: true, user: null, loading: false, syncing: false });
      return;
    }
    set(silent ? { syncing: true } : { loading: true });
    try {
      const data = await crmApi.bootstrap();
      set({
        ...data,
        initialized: true,
        loading: false,
        syncing: false,
      });
    } catch (err) {
      set({ initialized: true, loading: false, syncing: false });
      if (!silent) {
        get().pushToast('error', err instanceof Error ? err.message : 'Veriler yüklenemedi.');
      }
    }
  },

  setupLocalAdmin: async (input) => {
    set({ loading: true });
    try {
      await crmApi.setupLocalSuperAdmin(input);
      await get().hydrate();
      get().pushToast('success', 'Süper Admin hesabınız oluşturuldu. Hoş geldiniz!');
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  login: async (username, password) => {
    set({ loading: true });
    try {
      await crmApi.login(username, password);
      await get().hydrate();
      get().pushToast('success', 'K CRM oturumunuz açıldı.');
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  logout: async () => {
    await crmApi.logout();
    set({
      user: null,
      selectedCustomerId: null,
      chatDrawerOpen: false,
      activeTab: 'dashboard',
    });
  },

  createUser: async (input) => {
    await crmApi.createUser(input);
    await get().hydrate(true);
    get().pushToast('success', `${input.fullName} ekip üyesi olarak eklendi.`);
  },

  updateUser: async (input) => {
    await crmApi.updateUser(input);
    await get().hydrate(true);
    get().pushToast('success', 'Kullanıcı yetkileri güncellendi.');
  },

  resetUserPassword: async (id, newPassword) => {
    await crmApi.resetUserPassword(id, newPassword);
    get().pushToast('success', 'Kullanıcı parolası sıfırlandı.');
  },

  createCustomer: async (input) => {
    const created = await crmApi.createCustomer(input);
    await get().hydrate(true);
    get().pushToast('success', `${created.companyName} eklendi ve ekibe bildirim iletildi.`);
    return created;
  },

  updateCustomer: async (id, input) => {
    await crmApi.updateCustomer(id, input);
    await get().hydrate(true);
    get().pushToast('success', 'Müşteri profili güncellendi.');
  },

  updateCustomerStage: async (id, stage, rejectionReason = '') => {
    await crmApi.updateCustomerStage(id, stage, rejectionReason);
    await get().hydrate(true);
    get().pushToast('success', 'Müşteri aşaması güncellendi.');
  },

  deleteCustomer: async (id) => {
    await crmApi.deleteCustomer(id);
    set({ selectedCustomerId: null });
    await get().hydrate(true);
    get().pushToast('info', 'Müşteri kaydı silindi.');
  },

  saveWorkspaceItem: async (input) => {
    await crmApi.saveWorkspaceItem(input);
    await get().hydrate(true);
    get().pushToast('success', 'Çalışma alanı kartı kaydedildi.');
  },

  uploadWorkspaceFile: async (input) => {
    await crmApi.uploadWorkspaceFile(input);
    await get().hydrate(true);
    get().pushToast('success', `${input.fileName} çalışma alanına eklendi.`);
  },

  deleteWorkspaceItem: async (id) => {
    await crmApi.deleteWorkspaceItem(id);
    await get().hydrate(true);
    get().pushToast('info', 'Kart kaldırıldı.');
  },

  addItemComment: async (itemId, customerId, body) => {
    await crmApi.addItemComment(itemId, customerId, body);
    await get().hydrate(true);
    get().pushToast('success', 'Yorum baloncuğu eklendi.');
  },

  deleteItemComment: async (id) => {
    await crmApi.deleteItemComment(id);
    await get().hydrate(true);
  },

  savePricingItem: async (input) => {
    await crmApi.savePricingItem(input);
    await get().hydrate(true);
    get().pushToast('success', 'Fiyat kalemi kaydedildi.');
  },

  deletePricingItem: async (id) => {
    await crmApi.deletePricingItem(id);
    await get().hydrate(true);
  },

  saveLogisticsPayment: async (input) => {
    await crmApi.saveLogisticsPayment(input);
    await get().hydrate(true);
    get().pushToast('success', 'Lojistik ve ödeme planı güncellendi.');
  },

  sendCustomerMessage: async (customerId, body, mentions) => {
    await crmApi.sendCustomerMessage(customerId, body, mentions);
    await get().hydrate(true);
  },

  markCustomerMessagesRead: async (customerId) => {
    await crmApi.markCustomerMessagesRead(customerId);
    await get().hydrate(true);
  },

  saveTask: async (input) => {
    const actorId = get().user?.id;
    await crmApi.saveTask(input);
    await get().hydrate(true);
    const assignedOther = Boolean(input.assignedTo && actorId && input.assignedTo !== actorId);
    get().pushToast(
      'success',
      assignedOther ? 'Görev atandı ve ekip üyesine bildirim gönderildi.' : 'Görev kaydedildi.',
    );
  },

  toggleTask: async (id, completed) => {
    await crmApi.toggleTask(id, completed);
    await get().hydrate(true);
  },

  deleteTask: async (id) => {
    await crmApi.deleteTask(id);
    await get().hydrate(true);
  },

  saveCalendarEvent: async (input) => {
    await crmApi.saveCalendarEvent(input);
    await get().hydrate(true);
    get().pushToast('success', 'Takvim etkinliği kaydedildi ve seçili kişilere bildirildi.');
  },

  deleteCalendarEvent: async (id) => {
    await crmApi.deleteCalendarEvent(id);
    await get().hydrate(true);
    get().pushToast('info', 'Takvim etkinliği silindi.');
  },

  saveJournalEntry: async (input) => {
    await crmApi.saveJournalEntry(input);
    await get().hydrate(true);
    get().pushToast('success', 'Yönetim Günlüğü kaydı kaydedildi.');
  },

  deleteJournalEntry: async (id) => {
    await crmApi.deleteJournalEntry(id);
    await get().hydrate(true);
    get().pushToast('info', 'Günlük kaydı silindi.');
  },

  markNotificationsRead: async (ids) => {
    await crmApi.markNotificationsRead(ids);
    await get().hydrate(true);
  },

  importCustomersBatch: async (customers) => {
    const res = await crmApi.importCustomersBatch(customers);
    await get().hydrate(true);
    get().pushToast('success', `${res.addedCount} yeni müşteri içeri aktarıldı.`);
    return res;
  },

  triggerBackupNow: async () => {
    const status = await crmApi.triggerBackupNow();
    set({ backupStatus: status });
    get().pushToast('success', 'Yedekleme tamamlandı.');
    return status;
  },
}));
