import { z } from 'zod';

export const userRoleSchema = z.enum(['SUPER_ADMIN', 'ADMIN', 'SALES', 'VIEWER']);

export const customerStageSchema = z.enum([
  'new_lead',
  'quote_preparing',
  'quote_sent',
  'accepted',
  'in_production',
  'delivered',
  'in_installation',
  'completed',
  'passive',
  'lost_customer',
  'lost_quote',
  'rejected',
]);

export const productGroupSchema = z.enum([
  'prefab_materials',
  'light_steel',
  'flatpack_container',
  'steel_hangar',
  'workforce_camp',
  'other',
]);

export const cardColorSchema = z.enum(['white', 'amber', 'sand', 'sage', 'ice', 'coral']);

export const customerTagColorSchema = z.enum([
  'orange',
  'blue',
  'emerald',
  'purple',
  'rose',
  'amber',
  'cyan',
  'indigo',
  'teal',
  'slate',
]);

export const customerCardColorSchema = z.enum([
  'default',
  'amber',
  'emerald',
  'sky',
  'violet',
  'rose',
  'cyan',
  'sand',
  'slate',
]);

export const customerTagSchema = z.object({
  id: z.string().trim().min(1).max(48),
  label: z.string().trim().min(1, 'Etiket adı gereklidir').max(32, 'Etiket adı en fazla 32 karakter olabilir'),
  color: customerTagColorSchema,
});

export const workspaceBucketSchema = z.enum(['note', 'client_file', 'our_doc']);

export const currencyCodeSchema = z.enum(['EUR', 'USD', 'TRY']);

export const pricingUnitSchema = z.enum(['m²', 'm³', 'Adet']);

export const incotermsSchema = z.enum(['EXW', 'FOB', 'CIF', 'DAP', 'DDP']);

export const logisticsOwnerSchema = z.enum(['customer', 'kadnar', 'shared']);

export const calendarEventTypeSchema = z.enum([
  'shipment',
  'meeting',
  'installation',
  'team_meeting',
  'payment',
]);

export const loginInputSchema = z.object({
  username: z.string().trim().min(2, 'Kullanıcı adı en az 2 karakter olmalıdır').max(64),
  password: z.string().min(4, 'Parola en az 4 karakter olmalıdır').max(128),
});

export const teamPhoneSchema = z
  .string()
  .trim()
  .max(40, 'Telefon numarası en fazla 40 karakter olabilir')
  .refine(
    (v) => {
      if (!v) return true;
      const digits = v.replace(/[^\d]/g, '');
      return digits.length >= 7 && digits.length <= 20;
    },
    'Geçerli bir WhatsApp / telefon numarası girin (ülke kodu ile, örn. +90 5xx...)',
  );

export const createUserInputSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Kullanıcı adı en az 3 karakter olmalıdır')
    .max(40)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Sadece harf, rakam, nokta, alt çizgi ve tire kullanılabilir'),
  password: z.string().min(6, 'Parola en az 6 karakter olmalıdır').max(128),
  fullName: z.string().trim().min(2, 'Ad soyad gereklidir').max(100),
  email: z.string().trim().email('Geçerli e-posta adresi girin').or(z.literal('')),
  phone: teamPhoneSchema.optional().default(''),
  role: userRoleSchema,
  canViewCosts: z.boolean(),
});

export const updateOwnProfileInputSchema = z.object({
  fullName: z.string().trim().min(2, 'Ad soyad en az 2 karakter olmalıdır').max(100),
  username: z
    .string()
    .trim()
    .min(3, 'Kullanıcı adı en az 3 karakter olmalıdır')
    .max(40, 'Kullanıcı adı en fazla 40 karakter olabilir')
    .regex(/^[a-zA-Z0-9._-]+$/, 'Kullanıcı adında sadece harf, rakam, nokta, alt çizgi ve tire kullanılabilir'),
  email: z.string().trim().email('Geçerli e-posta adresi girin').max(120).or(z.literal('')),
  phone: teamPhoneSchema.optional().default(''),
});

export const customerInputSchema = z.object({
  companyName: z.string().trim().min(2, 'Firma veya müşteri adı gereklidir').max(160),
  contactName: z.string().trim().max(120).default(''),
  phone: z.string().trim().min(5, 'Geçerli bir telefon numarası girin').max(40),
  email: z.string().trim().email('Geçerli e-posta girin').or(z.literal('')).default(''),
  country: z.string().trim().min(2, 'Ülke gereklidir').max(80),
  city: z.string().trim().max(80).default(''),
  address: z.string().trim().max(400).default(''),
  productGroup: productGroupSchema.default('prefab_materials'),
  stage: customerStageSchema.default('new_lead'),
  rejectionReason: z.string().trim().max(300).default(''),
  includesInstallation: z.boolean().default(false),
  tags: z.array(z.string().trim().min(1).max(48)).max(12).default([]),
  cardColor: customerCardColorSchema.default('default'),
  pinned: z.boolean().default(false),
  assignedTo: z.string().trim().default(''),
});

export const workspaceItemInputSchema = z.object({
  id: z.string().optional(),
  customerId: z.string().min(1),
  bucket: workspaceBucketSchema,
  title: z.string().trim().min(1, 'Başlık gereklidir').max(200),
  content: z.string().max(10000).default(''),
  color: cardColorSchema.default('white'),
  pinned: z.boolean().default(false),
  fileName: z.string().max(260).default(''),
  mimeType: z.string().max(120).default(''),
  fileSize: z.number().nonnegative().default(0),
  driveFileId: z.string().default(''),
  driveUrl: z.string().default(''),
  previewDataUrl: z.string().optional(),
  versionLabel: z.string().max(24).default(''),
});

export const pricingItemInputSchema = z
  .object({
    id: z.string().optional(),
    customerId: z.string().min(1),
    itemName: z.string().trim().min(1, 'Kalem adı gereklidir').max(200),
    unit: pricingUnitSchema.default('m²'),
    quantity: z.number().positive('Miktar sıfırdan büyük olmalıdır'),
    supplierName: z.string().trim().max(160).optional(),
    costPrice: z.number().nonnegative().optional(),
    costCurrency: currencyCodeSchema.optional(),
    sellPrice: z.number().nonnegative(),
    sellCurrency: currencyCodeSchema.default('EUR'),
    fxUsdToEur: z.number().nonnegative().default(0),
    fxTryToEur: z.number().nonnegative().default(0),
    notes: z.string().max(500).default(''),
  })
  .superRefine((val, ctx) => {
    const needsUsd =
      val.sellCurrency === 'USD' ||
      (typeof val.costPrice === 'number' && val.costPrice > 0 && val.costCurrency === 'USD');
    const needsTry =
      val.sellCurrency === 'TRY' ||
      (typeof val.costPrice === 'number' && val.costPrice > 0 && val.costCurrency === 'TRY');
    if (needsUsd && !(val.fxUsdToEur > 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fxUsdToEur'],
        message: 'USD seçili olduğunda güncel "1 USD = EUR" kuru girilmelidir.',
      });
    }
    if (needsTry && !(val.fxTryToEur > 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fxTryToEur'],
        message: 'TRY seçili olduğunda güncel "1 TRY = EUR" kuru girilmelidir.',
      });
    }
  });

export const logisticsPaymentInputSchema = z.object({
  id: z.string().optional(),
  customerId: z.string().min(1),
  logisticsOwner: logisticsOwnerSchema.default('customer'),
  incoterms: incotermsSchema.default('EXW'),
  container40hcCount: z.number().int().nonnegative().default(0),
  truckCount: z.number().int().nonnegative().default(0),
  destinationPort: z.string().trim().max(160).default(''),
  leadTimeDays: z.number().int().positive().default(21),
  notes: z.string().max(1000).default(''),
});

export const taskInputSchema = z.object({
  id: z.string().optional(),
  customerId: z.string().default(''),
  title: z.string().trim().min(1, 'Görev başlığı gereklidir').max(220),
  notes: z.string().max(1000).default(''),
  dueAt: z.string().default(''),
  assignedTo: z.string().default(''),
  notifyUsers: z.array(z.string()).default([]),
});

export const calendarEventInputSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(2, 'Etkinlik başlığı gereklidir').max(180),
  type: calendarEventTypeSchema,
  customerId: z.string().default(''),
  startAt: z.string().min(1, 'Başlangıç tarih ve saati gereklidir'),
  endAt: z.string().default(''),
  description: z.string().max(2000).default(''),
  visibleTo: z.array(z.string()).min(1, 'En az bir kişi veya Tüm Ekip seçilmelidir'),
  notifyEmail: z.boolean().default(true),
});

export const journalDecisionSchema = z.object({
  id: z.string().min(1),
  text: z.string().trim().min(1).max(500),
  ownerId: z.string().default(''),
  dueDate: z.string().default(''),
  status: z.enum(['open', 'in_progress', 'done']).default('open'),
});

export const journalEntryInputSchema = z.object({
  id: z.string().optional(),
  date: z.string().min(1, 'Tarih gereklidir'),
  title: z.string().trim().min(2, 'Toplantı veya karar başlığı gereklidir').max(200),
  attendees: z.array(z.string()).default([]),
  summary: z.string().max(5000).default(''),
  decisions: z.array(journalDecisionSchema).default([]),
  isMilestone: z.boolean().default(false),
  milestoneTag: z.string().max(80).default(''),
  pinned: z.boolean().default(false),
  color: cardColorSchema.default('white'),
});

const EMAIL_LIST_REGEX = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/;

function validateEmailListField(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (/[\r\n]/.test(trimmed)) return false;
  const parts = trimmed
    .split(/[,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length > 5) return false;
  return parts.every((addr) => EMAIL_LIST_REGEX.test(addr) && addr.length <= 160);
}

export const quoteTemplateInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, 'Şablon adı en az 2 karakter olmalıdır').max(120),
  productGroup: productGroupSchema,
  modelName: z.string().trim().min(1, 'Model / ürün tipi adı gereklidir').max(100),
  language: z.enum(['en', 'tr']).default('en'),
  headerTitle: z.string().trim().min(2, 'PDF başlığı gereklidir').max(140),
  introText: z.string().trim().max(4000).default(''),
  technicalSpecs: z.string().trim().max(8000).default(''),
  paymentTerms: z.string().trim().max(3000).default(''),
  deliveryTerms: z.string().trim().max(3000).default(''),
  validityDays: z.number().int().min(1).max(365).default(15),
  footerNote: z.string().trim().max(1000).default(''),
  letterheadDataUrl: z.string().max(45000).default(''),
  letterheadFileName: z.string().max(160).default(''),
});

export const customerProjectInputSchema = z.object({
  id: z.string().optional(),
  customerId: z.string().min(1),
  projectName: z.string().trim().min(2, 'Proje / sipariş adı gereklidir').max(140),
  productGroup: productGroupSchema.default('prefab_materials'),
  modelName: z.string().trim().max(100).default(''),
  country: z.string().trim().min(2, 'Teslimat ülkesi gereklidir').max(80),
  city: z.string().trim().max(80).default(''),
  deliveryAddress: z.string().trim().max(400).default(''),
  stage: customerStageSchema.default('new_lead'),
  estimatedValueEur: z.number().min(0).default(0),
  includesInstallation: z.boolean().default(false),
  notes: z.string().trim().max(4000).default(''),
});

export const sendCustomerEmailInputSchema = z.object({
  customerId: z.string().min(1, 'Müşteri kimliği gereklidir'),
  to: z
    .string()
    .trim()
    .min(3, 'Alıcı e-posta adresi gereklidir')
    .refine(validateEmailListField, 'Geçerli bir veya birden fazla e-posta adresi girin (en fazla 5)'),
  cc: z
    .string()
    .trim()
    .default('')
    .refine(validateEmailListField, 'CC alanında geçerli e-posta adresleri girin (en fazla 5)'),
  from: z.string().trim().max(160).optional(),
  senderName: z.string().trim().max(80).optional(),
  replyTo: z
    .string()
    .trim()
    .max(160)
    .optional()
    .refine((v) => !v || validateEmailListField(v), 'Geçerli bir yanıt adresi girin'),
  subject: z
    .string()
    .trim()
    .min(1, 'E-posta konusu gereklidir')
    .max(200, 'E-posta konusu en fazla 200 karakter olabilir'),
  body: z
    .string()
    .trim()
    .min(1, 'E-posta metni boş olamaz')
    .max(15000, 'E-posta metni en fazla 15.000 karakter olabilir'),
  workspaceItemIds: z.array(z.string().min(1)).max(10).default([]),
  saveLocalAttachmentsToDrive: z.boolean().default(true),
  logAsNote: z.boolean().default(false),
  replyThreadId: z.string().trim().max(120).optional(),
});

export const approveInboundEmailInputSchema = z.object({
  id: z.string().trim().min(1, 'E-posta kaydı kimliği gereklidir'),
  companyName: z.string().trim().min(2, 'Firma veya müşteri adı en az 2 karakter olmalıdır').max(160),
  contactName: z.string().trim().max(120).default(''),
  phone: z
    .string()
    .trim()
    .max(40, 'Telefon en fazla 40 karakter olabilir')
    .default('')
    .refine(
      (v) => !v || v.length >= 5,
      'Telefon girilecekse en az 5 karakter olmalıdır (boş bırakılabilir)',
    ),
  country: z.string().trim().min(2, 'Ülke en az 2 karakter olmalıdır').max(80),
  city: z.string().trim().max(80).default(''),
  productGroup: productGroupSchema.default('prefab_materials'),
  assignedTo: z.string().trim().max(64).default(''),
});

export const linkInboundEmailInputSchema = z.object({
  id: z.string().trim().min(1, 'E-posta kaydı kimliği gereklidir'),
  customerId: z.string().trim().min(1, 'Bağlanacak müşteri seçilmelidir'),
});
