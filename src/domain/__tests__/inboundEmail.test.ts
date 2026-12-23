import { beforeEach, describe, expect, it } from 'vitest';
import { crmApi, setConfiguredApiUrl } from '@/data/apiClient';
import {
  classifyInboundEmail,
  countPendingInboundEmails,
  countSpamInboundEmails,
  countSupplierInboundEmails,
  countUnreadInboundItems,
  countUnreadPendingInboundEmails,
  findSuggestedCustomerForInbound,
  guessCompanyFromEmail,
  guessCountryFromEmail,
} from '@/domain/inboundEmail';
import {
  approveInboundEmailInputSchema,
  linkInboundEmailInputSchema,
} from '@/schemas/crmSchemas';
import type { Customer, CustomerEmailRecord, InboundEmailItem } from '@/types/crm';

describe('inboundEmail domain helpers & local persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    setConfiguredApiUrl('');
  });

  it('guesses corporate company names from business domains and falls back to sender name on freemail', () => {
    expect(guessCompanyFromEmail('Bernd Kothe', 'b.kothe@fingerhaus.de')).toBe('Fingerhaus');
    expect(guessCompanyFromEmail('Bernd Kothe', 'kgv@gmx.eu')).toBe('Bernd Kothe');
    expect(guessCompanyFromEmail('', 'export.manager@gmail.com')).toBe('Export Manager');
  });

  it('guesses destination country from country-code TLD and defaults safely', () => {
    expect(guessCountryFromEmail('info@lagerkonig.de')).toBe('Almanya');
    expect(guessCountryFromEmail('office@build.bg')).toBe('Bulgaristan');
    expect(guessCountryFromEmail('sales@company.co.uk')).toBe('Birleşik Krallık');
    expect(guessCountryFromEmail('buyer@gmail.com')).toBe('Belirtilmedi');
  });

  it('classifies customer RFQs vs supplier/pitch emails and excludes spam & supplier from main pending count', () => {
    const base = {
      toEmail: 'info@kadnargroup.com',
      attachments: [],
      status: 'pending' as const,
      matchedCustomerId: '',
      receivedAt: '2026-12-22T10:00:00.000Z',
      processedAt: '2026-12-22T10:00:00.000Z',
    };
    const buyer: InboundEmailItem = {
      ...base,
      id: 'inb_buyer',
      gmailMessageId: 'mb1',
      threadId: 'tb1',
      fromName: 'Boris',
      fromEmail: 'transkyboris@gmail.com',
      subject: 'Export inquiry: light-steel prefab house kits 70-100 m2 for Israel',
      snippet: 'Please send FOB price list and quote for 10 units.',
    };
    const supplierCn: InboundEmailItem = {
      ...base,
      id: 'inb_sup_1',
      gmailMessageId: 'ms1',
      threadId: 'ts1',
      fromName: 'Luna Zhao',
      fromEmail: 'luna@unionalum.com',
      subject: '6063-T6 aluminium profiles for Kadnar’s pergola systems',
      snippet: 'I am Luna from Union Aluminum, a Chinese manufacturer specialising in custom extrusions.',
    };
    const supplierTr: InboundEmailItem = {
      ...base,
      id: 'inb_sup_2',
      gmailMessageId: 'ms2',
      threadId: 'ts2',
      fromName: 'FortiBoard',
      fromEmail: 'sales@fbord.com',
      subject: 'Foshan fiber cement boards',
      snippet: 'Guangdong Foshan fiber çimento levha tedarikçisi FortiBoard olarak yazıyoruz.',
    };
    const cadFreelancer: InboundEmailItem = {
      ...base,
      id: 'inb_sup_3',
      gmailMessageId: 'ms3',
      threadId: 'ts3',
      fromName: 'Muhammed Adel',
      fromEmail: 'm.adelabuzaid@gmail.com',
      subject: 'Remote CAD support for industrial equipment — work samples',
      snippet: 'I am an independent mechanical engineer offering remote CAD support.',
    };
    const spamBuyer: InboundEmailItem = {
      ...base,
      id: 'inb_spam',
      gmailMessageId: 'msp1',
      threadId: 'tsp1',
      fromName: 'Lead',
      fromEmail: 'lead@example.com',
      subject: 'RFQ container',
      snippet: 'Need quote',
      isSpam: true,
    };

    expect(classifyInboundEmail(buyer)).toBe('customer');
    expect(classifyInboundEmail(supplierCn)).toBe('supplier');
    expect(classifyInboundEmail(supplierTr)).toBe('supplier');
    expect(classifyInboundEmail(cadFreelancer)).toBe('supplier');
    // Ambiguous short mail fails safe to 'customer'
    expect(
      classifyInboundEmail({
        fromName: 'John',
        fromEmail: 'john@example.com',
        subject: 'Hello',
        snippet: 'Can we talk tomorrow?',
      }),
    ).toBe('customer');

    const all = [buyer, supplierCn, supplierTr, cadFreelancer, spamBuyer];
    expect(countPendingInboundEmails(all)).toBe(1);
    expect(countSupplierInboundEmails(all)).toBe(3);
    expect(countSpamInboundEmails(all)).toBe(1);
    expect(countUnreadInboundItems(all, ['inb_buyer', 'inb_sup_1'])).toBe(3);
    expect(countUnreadPendingInboundEmails(all, [])).toBe(1);
    expect(countUnreadPendingInboundEmails(all, ['inb_buyer'])).toBe(0);
    expect(countUnreadPendingInboundEmails(all, ['inb_sup_1', 'inb_spam'])).toBe(1);
  });

  it('counts only pending inbound emails', () => {
    const sample: InboundEmailItem[] = [
      {
        id: 'inb_1',
        gmailMessageId: 'm1',
        threadId: 't1',
        fromName: 'Bernd',
        fromEmail: 'kgv@gmx.eu',
        toEmail: 'info@kadnargroup.com',
        subject: '100x Flatpack Container RFQ',
        snippet: 'Please send quotation',
        attachments: [],
        status: 'pending',
        matchedCustomerId: '',
        receivedAt: '2026-12-22T10:00:00.000Z',
        processedAt: '2026-12-22T10:00:00.000Z',
      },
      {
        id: 'inb_2',
        gmailMessageId: 'm2',
        threadId: 't2',
        fromName: 'Spam',
        fromEmail: 'seo@agency.com',
        toEmail: 'info@kadnargroup.com',
        subject: 'SEO services',
        snippet: 'Rank #1',
        attachments: [],
        status: 'dismissed',
        matchedCustomerId: '',
        receivedAt: '2026-12-22T09:00:00.000Z',
        processedAt: '2026-12-22T09:05:00.000Z',
      },
    ];
    expect(countPendingInboundEmails(sample)).toBe(1);
  });

  it('validates approve & link schemas cleanly (allowing empty phone when only email is known)', () => {
    const valid = approveInboundEmailInputSchema.safeParse({
      id: 'inb_1',
      companyName: 'KGV Germany',
      contactName: 'Bernd Kothe',
      phone: '',
      country: 'Almanya',
      productGroup: 'flatpack_container',
    });
    expect(valid.success).toBe(true);

    const invalidShortPhone = approveInboundEmailInputSchema.safeParse({
      id: 'inb_1',
      companyName: 'KGV Germany',
      phone: '12',
      country: 'Almanya',
      productGroup: 'flatpack_container',
    });
    expect(invalidShortPhone.success).toBe(false);

    expect(
      linkInboundEmailInputSchema.safeParse({ id: 'inb_1', customerId: 'cus_1' }).success,
    ).toBe(true);
  });

  it('approves candidate email in local mode creating customer, note card, and client_file attachment cards', async () => {
    await crmApi.setupLocalSuperAdmin({
      username: 'suleyman',
      password: 'Password123!',
      fullName: 'Süleyman İsmail',
      email: 'export@kadnargroup.com',
    });

    const rawDb = JSON.parse(localStorage.getItem('kcrm_local_db_v1') || '{}');
    rawDb.inboundEmails = [
      {
        id: 'inb_test1',
        gmailMessageId: 'gm_101',
        threadId: 'th_101',
        fromName: 'Bernd Kothe',
        fromEmail: 'kgv@gmx.eu',
        toEmail: 'info@kadnargroup.com',
        subject: '20ft Flatpack Container Drawing & BOQ',
        snippet: 'Attached are our DWG floor plan and PDF specs.',
        attachments: [
          {
            index: 0,
            fileName: 'container_plan.dwg',
            mimeType: 'application/octet-stream',
            fileSize: 420000,
            supported: true,
          },
          {
            index: 1,
            fileName: 'specs.pdf',
            mimeType: 'application/pdf',
            fileSize: 180000,
            supported: true,
          },
          {
            index: 2,
            fileName: 'signature.ics',
            mimeType: 'text/calendar',
            fileSize: 1200,
            supported: false,
          },
        ],
        status: 'pending',
        matchedCustomerId: '',
        receivedAt: '2026-12-22T11:00:00.000Z',
        processedAt: '2026-12-22T11:00:00.000Z',
      },
    ];
    localStorage.setItem('kcrm_local_db_v1', JSON.stringify(rawDb));

    const res = await crmApi.approveInboundEmail({
      id: 'inb_test1',
      companyName: 'KGV Modular GmbH',
      contactName: 'Bernd Kothe',
      phone: '',
      country: 'Almanya',
      productGroup: 'flatpack_container',
    });

    expect(res.customer?.companyName).toBe('KGV Modular GmbH');
    expect(res.customer?.email).toBe('kgv@gmx.eu');
    expect(res.inboundEmail.status).toBe('approved');
    expect(res.savedItems).toHaveLength(2); // 0 notes (Notes stay clean) + 2 supported attachments
    const notes = res.savedItems.filter((w) => w.bucket === 'note');
    const files = res.savedItems.filter((w) => w.bucket === 'client_file');
    expect(notes).toHaveLength(0);
    expect(res.emailRecord?.customerId).toBe(res.customer?.id);
    expect(res.emailRecord?.direction).toBe('inbound');
    expect(res.emailRecord?.subject).toContain('20ft Flatpack Container Drawing & BOQ');
    expect(files.map((f) => f.fileName)).toEqual(['container_plan.dwg', 'specs.pdf']);
  });

  it('matches Turkish and Cyrillic Unicode boundaries accurately in supplier vs customer classification', () => {
    expect(
      classifyInboundEmail({
        fromName: 'Yapi Malzeme',
        fromEmail: 'sales@uretici.example',
        subject: 'İş birliği teklifi',
        snippet: 'Biz üreticiyiz, ürünlerimizi sizlere sunmak isteriz.',
      }),
    ).toBe('supplier');

    expect(
      classifyInboundEmail({
        fromName: 'Ivan',
        fromEmail: 'ivan@bulgaria.bg',
        subject: 'Запитване за оферта за къща',
        snippet: 'Търсим доставка. Unsubscribe footer text from factory newsletter.',
      }),
    ).toBe('customer');
  });

  it('suggests existing customer unambiguously by exact email, threadId, or corporate domain (skipping freemail & collisions)', () => {
    const custBase: Customer = {
      id: 'cus_reway',
      companyName: 'REWAY GmbH',
      contactName: 'Elies',
      phone: '',
      email: 'elies@reway.de',
      country: 'Almanya',
      city: 'Berlin',
      address: '',
      productGroup: 'prefab_materials',
      stage: 'quote_sent',
      rejectionReason: '',
      includesInstallation: false,
      assignedTo: 'usr_1',
      driveFolderId: '',
      driveFolderUrl: '',
      createdBy: 'usr_1',
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    };
    const otherCorp1: Customer = { ...custBase, id: 'cus_d1', companyName: 'Corp A', email: 'a@shared.de' };
    const otherCorp2: Customer = { ...custBase, id: 'cus_d2', companyName: 'Corp B', email: 'b@shared.de' };
    const freemailCust: Customer = { ...custBase, id: 'cus_free', companyName: 'Free Co', email: 'buyer@gmail.com' };

    const emails: CustomerEmailRecord[] = [
      {
        id: 'em_1',
        customerId: 'cus_reway',
        gmailMessageId: 'gm_1',
        threadId: 'th_reway_42',
        direction: 'outbound',
        source: 'kcrm_send',
        fromName: 'Kadnar',
        fromEmail: 'export@kadnargroup.com',
        toEmail: 'elies@reway.de',
        ccEmail: '',
        subject: 'Quote',
        bodyText: 'Attached quote',
        attachments: [],
        sentByUserId: 'usr_1',
        occurredAt: '2026-12-10T10:00:00.000Z',
        createdAt: '2026-12-10T10:00:00.000Z',
      },
    ];
    const customers = [custBase, otherCorp1, otherCorp2, freemailCust];

    // Exact email
    expect(
      findSuggestedCustomerForInbound({ fromEmail: 'elies@reway.de', threadId: '' }, customers, emails),
    ).toEqual({ customer: custBase, reason: 'email' });

    // Personal Gmail reply inside the same threadId
    expect(
      findSuggestedCustomerForInbound(
        { fromEmail: 'eliesakhan@gmail.com', threadId: 'th_reway_42' },
        customers,
        emails,
      ),
    ).toEqual({ customer: custBase, reason: 'thread' });

    // Colleague from same corporate domain
    expect(
      findSuggestedCustomerForInbound(
        { fromEmail: 'accounting@reway.de', threadId: 'th_new' },
        customers,
        emails,
      ),
    ).toEqual({ customer: custBase, reason: 'domain' });

    // Generic freemail domain never collides
    expect(
      findSuggestedCustomerForInbound(
        { fromEmail: 'random@gmail.com', threadId: 'th_other' },
        customers,
        emails,
      ),
    ).toBeNull();

    // Ambiguous corporate domain shared by 2 customers returns null
    expect(
      findSuggestedCustomerForInbound(
        { fromEmail: 'c@shared.de', threadId: 'th_shared' },
        customers,
        emails,
      ),
    ).toBeNull();
  });
});
