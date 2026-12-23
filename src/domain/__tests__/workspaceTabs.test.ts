import { beforeEach, describe, expect, it } from 'vitest';
import {
  closeAllCustomerTabsInList,
  closeOtherWorkspaceTabsInList,
  closeWorkspaceTabInList,
  createDefaultWorkspaceState,
  DASHBOARD_TAB_ID,
  loadPersistedWorkspaceState,
  loadSidebarCollapsed,
  MAX_OPEN_WORKSPACE_TABS,
  pruneMissingCustomerTabs,
  savePersistedWorkspaceState,
  saveSidebarCollapsed,
  updateCustomerTabSubTab,
  upsertCustomerWorkspaceTab,
  upsertSectionWorkspaceTab,
} from '../workspaceTabs';

describe('workspaceTabs domain helpers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('upserts section tabs and normalizes tasks into section:calendar', () => {
    const init = createDefaultWorkspaceState();
    const withCustomers = upsertSectionWorkspaceTab(init.tabs, 'customers');
    expect(withCustomers.activeTabId).toBe('section:customers');
    expect(withCustomers.tabs).toHaveLength(2);

    const withTasks = upsertSectionWorkspaceTab(withCustomers.tabs, 'tasks');
    expect(withTasks.activeTabId).toBe('section:calendar');
    expect(withTasks.tabs).toHaveLength(3);

    const withCalendar = upsertSectionWorkspaceTab(withTasks.tabs, 'calendar');
    expect(withCalendar.activeTabId).toBe('section:calendar');
    expect(withCalendar.tabs).toHaveLength(3);
  });

  it('manages multiple customer tabs, preserves per-customer sub-tab, and enforces max tab eviction', () => {
    let state = createDefaultWorkspaceState();
    const c1 = upsertCustomerWorkspaceTab(state.tabs, 'cus_1', 'emails');
    state = { tabs: c1.tabs, activeTabId: c1.activeTabId };
    const c2 = upsertCustomerWorkspaceTab(state.tabs, 'cus_2', 'pricing');
    state = { tabs: c2.tabs, activeTabId: c2.activeTabId };

    // Re-opening cus_1 without explicit sub-tab preserves 'emails'
    const focusC1 = upsertCustomerWorkspaceTab(state.tabs, 'cus_1');
    expect(focusC1.activeTabId).toBe('customer:cus_1');
    expect(focusC1.customerTab).toBe('emails');

    // Explicit sub-tab overrides existing one
    const overrideC1 = upsertCustomerWorkspaceTab(focusC1.tabs, 'cus_1', 'tasks');
    expect(overrideC1.customerTab).toBe('tasks');

    const updated = updateCustomerTabSubTab(overrideC1.tabs, 'cus_2', 'logistics');
    const c2Tab = updated.find((t) => t.id === 'customer:cus_2');
    expect(c2Tab?.kind === 'customer' ? c2Tab.customerTab : null).toBe('logistics');

    // Overflowing MAX_OPEN_WORKSPACE_TABS evicts oldest non-pinned tab while preserving dashboard
    let overflowTabs = updated;
    for (let i = 3; i <= MAX_OPEN_WORKSPACE_TABS + 2; i += 1) {
      overflowTabs = upsertCustomerWorkspaceTab(overflowTabs, `cus_${i}`).tabs;
    }
    expect(overflowTabs).toHaveLength(MAX_OPEN_WORKSPACE_TABS);
    expect(overflowTabs[0].id).toBe(DASHBOARD_TAB_ID);
    expect(overflowTabs.some((t) => t.id === 'customer:cus_1')).toBe(false);
    expect(overflowTabs.some((t) => t.id === `customer:cus_${MAX_OPEN_WORKSPACE_TABS + 2}`)).toBe(
      true,
    );
  });

  it('closes tabs safely, keeps dashboard pinned, and supports close-others and close-all-customers', () => {
    let tabs = createDefaultWorkspaceState().tabs;
    tabs = upsertSectionWorkspaceTab(tabs, 'customers').tabs;
    tabs = upsertCustomerWorkspaceTab(tabs, 'cus_1', 'notes').tabs;
    tabs = upsertCustomerWorkspaceTab(tabs, 'cus_2', 'emails').tabs;

    // Dashboard cannot be closed
    const tryCloseDash = closeWorkspaceTabInList(tabs, 'customer:cus_2', DASHBOARD_TAB_ID);
    expect(tryCloseDash.tabs).toHaveLength(4);
    expect(tryCloseDash.activeTabId).toBe('customer:cus_2');

    // Closing active cus_2 falls back to previous tab (cus_1)
    const afterCloseC2 = closeWorkspaceTabInList(tabs, 'customer:cus_2', 'customer:cus_2');
    expect(afterCloseC2.activeTabId).toBe('customer:cus_1');
    expect(afterCloseC2.tabs.some((t) => t.id === 'customer:cus_2')).toBe(false);

    // Close all customer tabs focuses section:customers when open
    const afterCloseAll = closeAllCustomerTabsInList(tabs, 'customer:cus_2');
    expect(afterCloseAll.tabs.every((t) => t.kind === 'section')).toBe(true);
    expect(afterCloseAll.activeTabId).toBe('section:customers');

    // Close others keeps only dashboard + keepTabId
    const afterCloseOthers = closeOtherWorkspaceTabsInList(tabs, 'customer:cus_1');
    expect(afterCloseOthers.tabs.map((t) => t.id)).toEqual([DASHBOARD_TAB_ID, 'customer:cus_1']);
    expect(afterCloseOthers.activeTabId).toBe('customer:cus_1');
  });

  it('prunes deleted customer tabs and safely persists/recovers via Zod', () => {
    let tabs = createDefaultWorkspaceState().tabs;
    tabs = upsertCustomerWorkspaceTab(tabs, 'cus_alive', 'emails').tabs;
    tabs = upsertCustomerWorkspaceTab(tabs, 'cus_deleted', 'pricing').tabs;

    const pruned = pruneMissingCustomerTabs(tabs, 'customer:cus_deleted', new Set(['cus_alive']));
    expect(pruned.changed).toBe(true);
    expect(pruned.tabs.map((t) => t.id)).toEqual([DASHBOARD_TAB_ID, 'customer:cus_alive']);
    expect(pruned.activeTabId).toBe(DASHBOARD_TAB_ID);

    savePersistedWorkspaceState('usr_1', tabs, 'customer:cus_alive');
    const reloaded = loadPersistedWorkspaceState('usr_1', new Set(['cus_alive']));
    expect(reloaded.tabs.map((t) => t.id)).toEqual([DASHBOARD_TAB_ID, 'customer:cus_alive']);
    expect(reloaded.activeTabId).toBe('customer:cus_alive');

    // Corrupted JSON falls back cleanly to default dashboard tab
    localStorage.setItem('kcrm_workspace_tabs_v1_usr_1', '{not valid json');
    expect(loadPersistedWorkspaceState('usr_1')).toEqual(createDefaultWorkspaceState());

    // Invalid schema payload falls back cleanly
    localStorage.setItem(
      'kcrm_workspace_tabs_v1_usr_1',
      JSON.stringify({ tabs: [{ id: 'bad', kind: 'unknown' }], activeTabId: 'bad' }),
    );
    expect(loadPersistedWorkspaceState('usr_1')).toEqual(createDefaultWorkspaceState());

    // Sidebar collapse preference defaults false and persists
    expect(loadSidebarCollapsed()).toBe(false);
    saveSidebarCollapsed(true);
    expect(loadSidebarCollapsed()).toBe(true);
    saveSidebarCollapsed(false);
    expect(loadSidebarCollapsed()).toBe(false);
  });
});
