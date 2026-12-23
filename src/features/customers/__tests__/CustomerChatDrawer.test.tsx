import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setConfiguredApiUrl, setStoredToken } from '@/data/apiClient';
import { CustomerChatWidget } from '@/features/customers/CustomerChatDrawer';
import { resetAsyncRuntimeState, useCrmStore } from '@/store/useCrmStore';
import type { Customer, CustomerMessage, UserProfile } from '@/types/crm';

const USER_A: UserProfile = {
  id: 'usr_a',
  username: 'suleyman',
  fullName: 'Süleyman İsmail',
  email: 'export@kadnargroup.com',
  role: 'SUPER_ADMIN',
  canViewCosts: true,
  active: true,
  createdAt: '2026-12-20T00:00:00Z',
};

const USER_B: UserProfile = {
  id: 'usr_b',
  username: 'ethem',
  fullName: 'Ethem Narin',
  email: 'sales@kadnargroup.com',
  role: 'SALES',
  canViewCosts: false,
  active: true,
  createdAt: '2026-12-20T00:00:00Z',
};

const CUSTOMER: Customer = {
  id: 'cus_chat_1',
  companyName: 'Nordic Modular AB',
  contactName: 'Erik',
  phone: '+46701112233',
  email: 'erik@nordic.se',
  country: 'İsveç',
  city: 'Stockholm',
  address: '',
  productGroup: 'flatpack_container',
  stage: 'quote_preparing',
  rejectionReason: '',
  includesInstallation: false,
  assignedTo: 'usr_a',
  driveFolderId: '',
  driveFolderUrl: '',
  createdBy: 'usr_a',
  createdAt: '2026-12-20T00:00:00Z',
  updatedAt: '2026-12-20T00:00:00Z',
};

const INITIAL_MESSAGES: CustomerMessage[] = [
  {
    id: 'msg_1',
    customerId: 'cus_chat_1',
    authorId: 'usr_b',
    body: '40HC konteyner navlun fiyatı netleşti: 2.450 EUR',
    mentions: [],
    readBy: ['usr_a', 'usr_b'],
    reactions: {},
    pinned: false,
    pinnedAt: '',
    pinnedBy: '',
    createdAt: '2026-12-22T09:00:00Z',
  },
  {
    id: 'msg_2',
    customerId: 'cus_chat_1',
    authorId: 'usr_a',
    body: 'Teklifi bugün öğleden önce gönderelim',
    mentions: [],
    readBy: ['usr_a', 'usr_b'],
    reactions: {},
    pinned: false,
    pinnedAt: '',
    pinnedBy: '',
    createdAt: '2026-12-22T09:05:00Z',
  },
];

describe('CustomerChatWidget emoji composer, reactions & message pinning', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    resetAsyncRuntimeState();
    setConfiguredApiUrl('https://script.google.com/macros/s/test-deploy/exec');
    setStoredToken('tok_chat');
    // Stub scrollIntoView in jsdom
    Element.prototype.scrollIntoView = vi.fn();
    useCrmStore.setState({
      user: USER_A,
      users: [USER_A, USER_B],
      customers: [CUSTOMER],
      customerMessages: INITIAL_MESSAGES.map((m) => ({ ...m, reactions: {} })),
      chatDrawerOpen: true,
      toasts: [],
    });
  });

  it('inserts emoji from composer picker without closing drawer on Escape', async () => {
    render(<CustomerChatWidget customer={CUSTOMER} />);

    const emojiBtn = screen.getByRole('button', { name: 'Mesaja emoji ekle' });
    fireEvent.click(emojiBtn);
    expect(
      screen.getByRole('dialog', { name: 'Mesaja eklenecek emoji seçici' }),
    ).toBeInTheDocument();

    const input = screen.getByLabelText('Ekip içi mesaj') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Harika haber ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Mesaja 🚀 ekle' }));
    expect(input.value).toBe('Harika haber 🚀');

    // Escape closes the emoji picker first, keeping the chat drawer open
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(
      screen.queryByRole('dialog', { name: 'Mesaja eklenecek emoji seçici' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('dialog', { name: 'Nordic Modular AB Ekip Sohbeti' }),
    ).toBeInTheDocument();
  });

  it('adds and toggles emoji reactions on team chat messages', async () => {
    render(<CustomerChatWidget customer={CUSTOMER} />);

    const reactTriggers = screen.getAllByRole('button', { name: 'Mesaja emoji tepkisi ekle' });
    fireEvent.click(reactTriggers[0]);

    fireEvent.click(screen.getByRole('button', { name: '👍 tepkisi bırak' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: '👍 tepkisi (1)' })).toBeInTheDocument();
    });

    // Clicking the active reaction pill removes the user's reaction
    fireEvent.click(screen.getByRole('button', { name: '👍 tepkisi (1)' }));
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: '👍 tepkisi (1)' })).not.toBeInTheDocument();
    });
  });

  it('pins and unpins messages in the sticky top Pinned Messages bar', async () => {
    render(<CustomerChatWidget customer={CUSTOMER} />);

    expect(screen.queryByLabelText('Başa tutturulan mesajlar')).not.toBeInTheDocument();

    const pinButtons = screen.getAllByRole('button', { name: 'Mesajı başa tuttur' });
    fireEvent.click(pinButtons[0]);

    await waitFor(() => {
      expect(screen.getByLabelText('Başa tutturulan mesajlar')).toBeInTheDocument();
      expect(screen.getByText('Başa Tutturulan Mesaj')).toBeInTheDocument();
      expect(screen.getByText('Sabitlendi')).toBeInTheDocument();
    });

    // Pinning a second message switches header to multi-pin mode with expand toggle
    const remainingPinBtn = screen.getByRole('button', { name: 'Mesajı başa tuttur' });
    fireEvent.click(remainingPinBtn);

    await waitFor(() => {
      expect(screen.getByText('Başa Tutturulanlar (2)')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Tüm sabitlenen mesajları göster' }));
    expect(
      screen.getByRole('button', { name: 'Ethem Narin mesajının sabitlemesini kaldır' }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Ethem Narin mesajının sabitlemesini kaldır' }),
    );
    await waitFor(() => {
      expect(screen.getByText('Başa Tutturulan Mesaj')).toBeInTheDocument();
    });
  });

  it('renders prominent fixed bottom-right Müşteri Sohbeti pill on full page with total/unread counts', () => {
    useCrmStore.setState({ chatDrawerOpen: false });
    const { rerender } = render(<CustomerChatWidget customer={CUSTOMER} inModal={false} />);

    const trigger = screen.getByRole('button', {
      name: 'Nordic Modular AB müşteri sohbetini aç (0 okunmamış)',
    });
    expect(trigger).toHaveTextContent('Müşteri Sohbeti');
    expect(trigger).toHaveTextContent('2');
    expect(trigger.className).toContain('fixed');
    expect(trigger.className).toContain('bg-[#F39211]');
    expect(trigger.className).toContain('lg:end-6');
    expect(trigger.className).toContain('lg:bottom-6');
    expect(trigger.className).not.toContain('lg:hidden');

    useCrmStore.setState({
      customerMessages: INITIAL_MESSAGES.map((m, idx) => ({
        ...m,
        readBy: idx === 0 ? ['usr_b'] : m.readBy,
      })),
    });
    rerender(<CustomerChatWidget customer={CUSTOMER} inModal={false} />);

    const unreadTrigger = screen.getByRole('button', {
      name: 'Nordic Modular AB müşteri sohbetini aç (1 okunmamış)',
    });
    const badge = unreadTrigger.querySelector('span.bg-\\[\\#1D1D1D\\].text-white');
    expect(badge?.textContent).toBe('1');

    fireEvent.click(unreadTrigger);
    expect(useCrmStore.getState().chatDrawerOpen).toBe(true);
  });

  it('renders tablet/desktop fixed bottom-right pill inside quick modal above z-40 backdrop', () => {
    useCrmStore.setState({ chatDrawerOpen: false });
    render(<CustomerChatWidget customer={CUSTOMER} inModal />);

    const trigger = screen.getByRole('button', {
      name: 'Nordic Modular AB müşteri sohbetini aç (0 okunmamış)',
    });
    expect(trigger.className).toContain('hidden');
    expect(trigger.className).toContain('sm:inline-flex');
    expect(trigger.className).toContain('z-[45]');
    expect(trigger.className).toContain('end-6');
    expect(trigger.className).toContain('bottom-6');

    fireEvent.click(trigger);
    expect(useCrmStore.getState().chatDrawerOpen).toBe(true);
  });
});
