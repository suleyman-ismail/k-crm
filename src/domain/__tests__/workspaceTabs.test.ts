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
  remapCustomerTabId,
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

    // Closing active cus_2 (opened right after section:customers) falls back to section:customers
    const afterCloseC2 = closeWorkspaceTabInList(tabs, 'customer:cus_2', 'customer:cus_2');
    expect(afterCloseC2.activeTabId).toBe('section:customers');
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

  it('remaps customer workspace tab IDs across active, inactive, duplicate, and no-op cases', () => {
    let tabs = createDefaultWorkspaceState().tabs;
    tabs = upsertCustomerWorkspaceTab(tabs, 'tmp_cus_1', 'pricing').tabs;
    tabs = upsertCustomerWorkspaceTab(tabs, 'cus_other', 'emails').tabs;

    // Active tab remapping preserves sub-tab and position while updating activeTabId
    const remappedActive = remapCustomerTabId(tabs, 'customer:tmp_cus_1', 'tmp_cus_1', 'cus_real_1');
    expect(remappedActive.changed).toBe(true);
    expect(remappedActive.tabs.map((t) => t.id)).toEqual([
      DASHBOARD_TAB_ID,
      'customer:cus_real_1',
      'customer:cus_other',
    ]);
    const realTab = remappedActive.tabs.find((t) => t.id === 'customer:cus_real_1');
    expect(realTab?.kind === 'customer' ? realTab.customerTab : null).toBe('pricing');
    expect(remappedActive.activeTabId).toBe('customer:cus_real_1');

    // Inactive background tab remapping keeps activeTabId untouched
    const remappedInactive = remapCustomerTabId(
      remappedActive.tabs,
      'customer:cus_other',
      'cus_real_1',
      'cus_real_2',
    );
    expect(remappedInactive.changed).toBe(true);
    expect(remappedInactive.activeTabId).toBe('customer:cus_other');
    expect(remappedInactive.tabs.some((t) => t.id === 'customer:cus_real_2')).toBe(true);

    // Duplicate target customer ID deduplicates cleanly
    const deduped = remapCustomerTabId(
      remappedInactive.tabs,
      'customer:cus_real_2',
      'cus_real_2',
      'cus_other',
    );
    expect(deduped.changed).toBe(true);
    expect(deduped.tabs.map((t) => t.id)).toEqual([DASHBOARD_TAB_ID, 'customer:cus_other']);
    expect(deduped.activeTabId).toBe('customer:cus_other');

    // No-op when absent or equal
    expect(remapCustomerTabId(deduped.tabs, DASHBOARD_TAB_ID, 'missing_id', 'new_id').changed).toBe(
      false,
    );
    expect(remapCustomerTabId(deduped.tabs, DASHBOARD_TAB_ID, 'cus_other', 'cus_other').changed).toBe(
      false,
    );
  });

  it('opens new customer tabs right next to section:customers when that tab is open', () => {
    let tabs = createDefaultWorkspaceState().tabs;
    tabs = upsertSectionWorkspaceTab(tabs, 'customers').tabs;
    tabs = upsertSectionWorkspaceTab(tabs, 'calendar').tabs;
    tabs = upsertSectionWorkspaceTab(tabs, 'settings').tabs;

    const first = upsertCustomerWorkspaceTab(tabs, 'cus_a', 'notes');
    expect(first.tabs.map((t) => t.id)).toEqual([
      DASHBOARD_TAB_ID,
      'section:customers',
      'customer:cus_a',
      'section:calendar',
      'section:settings',
    ]);

    const second = upsertCustomerWorkspaceTab(first.tabs, 'cus_b', 'pricing');
    expect(second.tabs.map((t) => t.id)).toEqual([
      DASHBOARD_TAB_ID,
      'section:customers',
      'customer:cus_b',
      'customer:cus_a',
      'section:calendar',
      'section:settings',
    ]);

    // Overflowing MAX_OPEN_WORKSPACE_TABS keeps section:customers and evicts oldest customer (cus_a)
    let overflow = upsertSectionWorkspaceTab(createDefaultWorkspaceState().tabs, 'customers').tabs;
    for (let i = 1; i <= MAX_OPEN_WORKSPACE_TABS + 1; i += 1) {
      overflow = upsertCustomerWorkspaceTab(overflow, `ov_${i}`).tabs;
    }
    expect(overflow).toHaveLength(MAX_OPEN_WORKSPACE_TABS);
    expect(overflow[0].id).toBe(DASHBOARD_TAB_ID);
    expect(overflow[1].id).toBe('section:customers');
    expect(overflow[2].id).toBe(`customer:ov_${MAX_OPEN_WORKSPACE_TABS + 1}`);
    expect(overflow.some((t) => t.id === 'customer:ov_1')).toBe(false);
  });
});
