import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  ExternalLink,
  FileText,
  Loader2,
  Mail,
  Paperclip,
  Plus,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal/Modal';
import { crmApi } from '@/data/apiClient';
import { formatFileSize } from '@/domain/pricing';
import { sendCustomerEmailInputSchema } from '@/schemas/crmSchemas';
import { useCrmStore } from '@/store/useCrmStore';
import type {
  Customer,
  EmailLocalAttachmentInput,
  EmailSenderInfo,
  WorkspaceItem,
} from '@/types/crm';

const MAX_TOTAL_ATTACHMENT_BYTES = 15 * 1024 * 1024;
const MAX_LOCAL_ATTACHMENTS = 5;
const MAX_DRIVE_ATTACHMENTS = 10;

const ALLOWED_EXTENSIONS = new Set([
  'pdf',
  'dwg',
  'dxf',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'xlsx',
  'xls',
  'csv',
  'doc',
  'docx',
  'zip',
]);

interface EmailTemplate {
  id: string;
  label: string;
  build: (ctx: {
    contactName: string;
    companyName: string;
    senderFullName: string;
    attachmentTitle?: string;
  }) => { subject: string; body: string };
}

const EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    id: 'en_quote',
    label: 'EN: Teklif / Offer',
    build: ({ contactName, companyName, senderFullName, attachmentTitle }) => {
      const greeting = contactName ? `Dear ${contactName},` : `Dear ${companyName} Team,`;
      const docLine = attachmentTitle
        ? `Please find attached our document (${attachmentTitle}) prepared for your project.`
        : 'Please find attached our quotation and technical documents prepared for your project.';
      return {
        subject: `Kadnar Group — Quotation for ${companyName}`,
        body: `${greeting}\n\nThank you for your interest in Kadnar Group.\n\n${docLine}\n\nPlease review the details and let us know if you need any technical revisions, shipping options, or additional documentation.\n\nBest regards,\n${senderFullName}\nKadnar Group — B2B Export\nhttps://kadnargroup.com`,
      };
    },
  },
  {
    id: 'en_catalog',
    label: 'EN: Katalog & Bilgi',
    build: ({ contactName, companyName, senderFullName }) => {
      const greeting = contactName ? `Dear ${contactName},` : `Dear ${companyName} Team,`;
      return {
        subject: `Kadnar Group — 2026 B2B Product Catalog & Company Profile`,
        body: `${greeting}\n\nGreetings from Kadnar Group (exporting prefabricated building materials, light-gauge steel systems, and flat-pack containers to 39 countries since 2016).\n\nPlease find our product documentation attached. We would be glad to prepare a tailored B2B offer once you share your project quantities or drawings.\n\nBest regards,\n${senderFullName}\nKadnar Group — B2B Export\nhttps://kadnargroup.com`,
      };
    },
  },
  {
    id: 'en_followup',
    label: 'EN: Takip / Follow-up',
    build: ({ contactName, companyName, senderFullName }) => {
      const greeting = contactName ? `Dear ${contactName},` : `Dear ${companyName} Team,`;
      return {
        subject: `Following up — Kadnar Group Offer (${companyName})`,
        body: `${greeting}\n\nI hope this email finds you well. I am writing to follow up on our recent quotation for your project.\n\nPlease let us know if you have any questions regarding pricing, production lead time, or logistics — we will be happy to assist.\n\nBest regards,\n${senderFullName}\nKadnar Group — B2B Export\nhttps://kadnargroup.com`,
      };
    },
  },
  {
    id: 'tr_quote',
    label: 'TR: Teklif Gönderimi',
    build: ({ contactName, companyName, senderFullName, attachmentTitle }) => {
      const greeting = contactName ? `Merhaba ${contactName},` : `Merhaba ${companyName} Ekibi,`;
      const docLine = attachmentTitle
        ? `Projeniz için hazırladığımız belgeyi (${attachmentTitle}) ekte bilgilerinize sunarız.`
        : 'Projeniz için hazırladığımız teklif ve teknik belgeleri ekte bilgilerinize sunarız.';
      return {
        subject: `Kadnar Group — ${companyName} Proje Teklifi`,
        body: `${greeting}\n\n${docLine}\n\nRevizyon, teslimat süresi veya lojistik detayları için dilediğiniz zaman dönüş yapabilirsiniz.\n\nSaygılarımızla,\n${senderFullName}\nKadnar Group\nhttps://kadnargroup.com`,
      };
    },
  },
];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const comma = res.indexOf(',');
      resolve(comma >= 0 ? res.slice(comma + 1) : res);
    };
    reader.onerror = () => reject(new Error('Dosya okunamadı.'));
    reader.readAsDataURL(file);
  });
}

function normalizeEmailListForCompare(raw: string): string {
  return raw
    .split(/[,;]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .sort()
    .join(',');
}

function normalizeSubjectForReply(raw: string): string {
  return raw
    .replace(/^(?:\s*(?:re|fw|fwd|ynt|ile)\s*:\s*)+/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export interface CustomerEmailInitialDraft {
  to?: string;
  subject?: string;
  body?: string;
  replyThreadId?: string;
}

export interface CustomerEmailModalProps {
  open: boolean;
  customer: Customer;
  initialAttachmentId?: string | null;
  initialDraft?: CustomerEmailInitialDraft | null;
  onClose: () => void;
}

export function CustomerEmailModal({
  open,
  customer,
  initialAttachmentId = null,
  initialDraft = null,
  onClose,
}: CustomerEmailModalProps) {
  const user = useCrmStore((s) => s.user);
  const allWorkspaceItems = useCrmStore((s) => s.workspaceItems);
  const sendCustomerEmail = useCrmStore((s) => s.sendCustomerEmail);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const driveFiles = useMemo<WorkspaceItem[]>(() => {
    return allWorkspaceItems
      .filter((w) => w.customerId === customer.id && Boolean(w.driveFileId))
      .sort((a, b) => {
        if (a.bucket !== b.bucket) return a.bucket === 'our_doc' ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [allWorkspaceItems, customer.id]);

  const [senderInfo, setSenderInfo] = useState<EmailSenderInfo | null>(null);
  const [loadingSender, setLoadingSender] = useState(false);

  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [cc, setCc] = useState('');
  const [showCc, setShowCc] = useState(false);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [replyThreadId, setReplyThreadId] = useState('');
  const [selectedDriveIds, setSelectedDriveIds] = useState<string[]>([]);
  const [localFiles, setLocalFiles] = useState<EmailLocalAttachmentInput[]>([]);
  const [saveLocalToDrive, setSaveLocalToDrive] = useState(true);
  const [readingFiles, setReadingFiles] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const initKeyRef = useRef<string>('');
  const baseReplyRecipientRef = useRef<string>('');
  const baseReplySubjectRef = useRef<string>('');
  const latestCustomerRef = useRef(customer);
  const latestDriveFilesRef = useRef(driveFiles);
  const latestUserNameRef = useRef(user?.fullName || 'Kadnar Group Export Team');
  latestCustomerRef.current = customer;
  latestDriveFilesRef.current = driveFiles;
  latestUserNameRef.current = user?.fullName || 'Kadnar Group Export Team';

  useEffect(() => {
    if (!open) {
      initKeyRef.current = '';
      return;
    }

    const draftKey = initialDraft
      ? `${initialDraft.to ?? ''}|${initialDraft.subject ?? ''}|${initialDraft.replyThreadId ?? ''}|${(initialDraft.body ?? '').slice(0, 60)}`
      : '';
    const nextKey = `${customer.id}:${initialAttachmentId ?? ''}:${draftKey}`;
    if (initKeyRef.current === nextKey) return;
    initKeyRef.current = nextKey;

    const currentCustomer = latestCustomerRef.current;
    const currentDriveFiles = latestDriveFilesRef.current;
    const initialFile = initialAttachmentId
      ? currentDriveFiles.find((f) => f.id === initialAttachmentId)
      : undefined;

    const nextTo = initialDraft?.to ?? currentCustomer.email ?? '';
    setTo(nextTo);
    setCc('');
    setShowCc(false);
    setSelectedDriveIds(initialFile ? [initialFile.id] : []);
    setLocalFiles([]);
    setSaveLocalToDrive(true);
    setErrorMsg('');

    const defaultTemplate = EMAIL_TEMPLATES[0].build({
      contactName: currentCustomer.contactName,
      companyName: currentCustomer.companyName,
      senderFullName: latestUserNameRef.current,
      attachmentTitle: initialFile?.title || initialFile?.fileName,
    });
    const nextSubject = initialDraft?.subject ?? defaultTemplate.subject;
    setSubject(nextSubject);
    setBody(initialDraft?.body ?? defaultTemplate.body);
    const nextReplyThreadId = initialDraft?.replyThreadId || '';
    const nextRecipientList = nextTo
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (nextReplyThreadId && nextRecipientList.length === 1) {
      setReplyThreadId(nextReplyThreadId);
      baseReplyRecipientRef.current = normalizeEmailListForCompare(nextTo);
      baseReplySubjectRef.current = normalizeSubjectForReply(nextSubject);
    } else {
      setReplyThreadId('');
      baseReplyRecipientRef.current = '';
      baseReplySubjectRef.current = '';
    }

    let cancelled = false;
    setLoadingSender(true);
    crmApi
      .getEmailSenderInfo()
      .then((info) => {
        if (cancelled) return;
        setSenderInfo(info);
        setFrom(info.defaultFrom || info.senders[0] || '');
      })
      .catch(() => {
        if (cancelled) return;
        setSenderInfo(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingSender(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, customer.id, initialAttachmentId, initialDraft]);

  const totalAttachmentBytes = useMemo(() => {
    const driveBytes = selectedDriveIds.reduce((sum, id) => {
      const item = driveFiles.find((f) => f.id === id);
      return sum + (item?.fileSize || 0);
    }, 0);
    const localBytes = localFiles.reduce((sum, f) => sum + f.fileSize, 0);
    return driveBytes + localBytes;
  }, [selectedDriveIds, driveFiles, localFiles]);

  const totalAttachmentCount = selectedDriveIds.length + localFiles.length;
  const overSizeLimit = totalAttachmentBytes > MAX_TOTAL_ATTACHMENT_BYTES;

  const toggleDriveFile = (id: string) => {
    setErrorMsg('');
    setSelectedDriveIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_DRIVE_ATTACHMENTS) {
        setErrorMsg(`En fazla ${MAX_DRIVE_ATTACHMENTS} Drive dosyası eklenebilir.`);
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleLocalFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setErrorMsg('');
    if (localFiles.length + files.length > MAX_LOCAL_ATTACHMENTS) {
      setErrorMsg(`Cihazdan en fazla ${MAX_LOCAL_ATTACHMENTS} dosya ekleyebilirsiniz.`);
      return;
    }

    setReadingFiles(true);
    try {
      const nextEntries: EmailLocalAttachmentInput[] = [];
      for (const file of files) {
        const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
        if (!ext || !ALLOWED_EXTENSIONS.has(ext)) {
          setErrorMsg(
            `Desteklenmeyen dosya türü (.${ext || '?'}). İzin verilenler: PDF, DWG, DXF, PNG, JPG, WEBP, XLSX, CSV, DOC, DOCX, ZIP.`,
          );
          return;
        }
        const base64Data = await fileToBase64(file);
        nextEntries.push({
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          fileSize: file.size,
          base64Data,
        });
      }
      setLocalFiles((prev) => [...prev, ...nextEntries]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Dosya okunamadı.');
    } finally {
      setReadingFiles(false);
    }
  };

  const removeLocalFile = (index: number) => {
    setErrorMsg('');
    setLocalFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const applyTemplate = (tpl: EmailTemplate) => {
    const firstDrive = selectedDriveIds.length > 0
      ? driveFiles.find((f) => f.id === selectedDriveIds[0])
      : undefined;
    const built = tpl.build({
      contactName: customer.contactName,
      companyName: customer.companyName,
      senderFullName: user?.fullName || 'Kadnar Group Export Team',
      attachmentTitle: firstDrive?.title || firstDrive?.fileName || localFiles[0]?.fileName,
    });
    setSubject(built.subject);
    setBody(built.body);
    setReplyThreadId('');
    baseReplyRecipientRef.current = '';
    baseReplySubjectRef.current = '';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (overSizeLimit) {
      setErrorMsg('Toplam ek boyutu 15 MB sınırını aşıyor. Lütfen bazı dosyaları kaldırın.');
      return;
    }

    const parsed = sendCustomerEmailInputSchema.safeParse({
      customerId: customer.id,
      to,
      cc,
      from: from || undefined,
      senderName: senderInfo?.defaultSenderName || 'Kadnar Group',
      replyTo: from || undefined,
      subject,
      body,
      workspaceItemIds: selectedDriveIds,
      saveLocalAttachmentsToDrive: saveLocalToDrive,
      logAsNote: false,
      replyThreadId: replyThreadId || undefined,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Lütfen e-posta alanlarını kontrol edin.');
      return;
    }

    setSending(true);
    try {
      await sendCustomerEmail({
        ...parsed.data,
        localAttachments: localFiles,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'E-posta gönderilemedi.');
    } finally {
      setSending(false);
    }
  };

  const mailtoHref = to.trim()
    ? `mailto:${encodeURIComponent(to.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    : '';

  return (
    <Modal
      open={open}
      onClose={sending ? () => undefined : onClose}
      title={`E-posta Gönder — ${customer.companyName}`}
      subtitle="Bağlı kurumsal Gmail hesabınızdan dosya ekli doğrudan gönderim"
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {/* Sender Bar + Quota */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Mail className="h-4 w-4 shrink-0 text-[#F39211]" />
            <span className="shrink-0 font-semibold text-zinc-600 dark:text-zinc-400">Kimden:</span>
            {loadingSender ? (
              <span className="inline-flex items-center gap-1 text-zinc-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Gönderici adresleri yükleniyor...
              </span>
            ) : senderInfo && senderInfo.senders.length > 1 ? (
              <select
                aria-label="Gönderici e-posta adresi"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs font-semibold text-zinc-900 focus:border-[#F39211] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
              >
                {senderInfo.senders.map((addr) => (
                  <option key={addr} value={addr}>
                    {addr}
                  </option>
                ))}
              </select>
            ) : (
              <span className="truncate font-bold text-zinc-900 dark:text-white">
                {from || senderInfo?.accountEmail || 'Bağlı Google Hesabı'}
              </span>
            )}
          </div>

          {senderInfo && senderInfo.remainingQuota >= 0 && (
            <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
              Bugün kalan: {senderInfo.remainingQuota}
            </span>
          )}
        </div>

        {senderInfo?.gmailWarning && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{senderInfo.gmailWarning}</span>
          </div>
        )}

        {/* To & CC */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="kcrm-email-to"
              className="text-xs font-bold text-zinc-700 dark:text-zinc-300"
            >
              Alıcı (Kime)
            </label>
            {!showCc && (
              <button
                type="button"
                onClick={() => setShowCc(true)}
                className="text-[11px] font-semibold text-[#F39211] hover:underline"
              >
                + CC Ekle
              </button>
            )}
          </div>
          <input
            id="kcrm-email-to"
            type="text"
            required
            value={to}
            onChange={(e) => {
              const nextVal = e.target.value;
              setTo(nextVal);
              if (replyThreadId) {
                const count = nextVal
                  .split(/[,;]+/)
                  .map((s) => s.trim())
                  .filter(Boolean).length;
                if (
                  count !== 1 ||
                  normalizeEmailListForCompare(nextVal) !== baseReplyRecipientRef.current
                ) {
                  setReplyThreadId('');
                }
              }
            }}
            placeholder="musteri@firma.com (birden fazla için virgül)"
            className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#F39211] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
          />

          {showCc && (
            <div>
              <label
                htmlFor="kcrm-email-cc"
                className="mb-1 block text-xs font-bold text-zinc-700 dark:text-zinc-300"
              >
                CC (Bilgi)
              </label>
              <input
                id="kcrm-email-cc"
                type="text"
                value={cc}
                onChange={(e) => setCc(e.target.value)}
                placeholder="ekip@kadnargroup.com"
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#F39211] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />
            </div>
          )}
        </div>

        {/* Quick B2B Templates */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            <Sparkles className="h-3.5 w-3.5 text-[#F39211]" />
            <span>Hazır Şablonlar</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {EMAIL_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-700 transition hover:border-[#F39211] hover:text-zinc-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        {/* Subject & Body */}
        <div className="space-y-2">
          <div>
            <label
              htmlFor="kcrm-email-subject"
              className="mb-1 block text-xs font-bold text-zinc-700 dark:text-zinc-300"
            >
              Konu
            </label>
            <input
              id="kcrm-email-subject"
              type="text"
              required
              maxLength={200}
              value={subject}
              onChange={(e) => {
                const nextVal = e.target.value;
                setSubject(nextVal);
                if (
                  replyThreadId &&
                  normalizeSubjectForReply(nextVal) !== baseReplySubjectRef.current
                ) {
                  setReplyThreadId('');
                }
              }}
              placeholder="E-posta konusu"
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold text-zinc-900 focus:border-[#F39211] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="kcrm-email-body"
              className="mb-1 block text-xs font-bold text-zinc-700 dark:text-zinc-300"
            >
              Mesaj
            </label>
            <textarea
              id="kcrm-email-body"
              rows={6}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="E-posta mesajınızı yazın..."
              className="w-full resize-y rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm leading-relaxed text-zinc-900 focus:border-[#F39211] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            />
          </div>
        </div>

        {/* Attachments: Customer Drive Files + Local Picker */}
        <div className="space-y-2.5 rounded-2xl border border-zinc-200 bg-zinc-50/80 p-3 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-800 dark:text-zinc-100">
              <Paperclip className="h-4 w-4 text-[#F39211]" />
              <span>Dosya Ekleri ({totalAttachmentCount})</span>
              {totalAttachmentBytes > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    overSizeLimit
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-200'
                      : 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  {formatFileSize(totalAttachmentBytes)} / 15 MB
                </span>
              )}
            </div>

            <div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.dwg,.dxf,.png,.jpg,.jpeg,.webp,.xlsx,.xls,.csv,.doc,.docx,.zip"
                onChange={(e) => void handleLocalFileChange(e)}
                className="hidden"
                aria-label="Cihazdan dosya ekle"
              />
              <button
                type="button"
                disabled={readingFiles || sending}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-zinc-800 transition hover:border-[#F39211] dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                {readingFiles ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5 text-[#F39211]" />
                )}
                <span>Cihazdan Dosya Seç</span>
              </button>
            </div>
          </div>

          {/* Local Selected Files */}
          {localFiles.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {localFiles.map((lf, idx) => (
                <span
                  key={`${lf.fileName}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-orange-950 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-200"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0" />
                  <span className="max-w-[180px] truncate">{lf.fileName}</span>
                  <span className="text-[10px] opacity-75">({formatFileSize(lf.fileSize)})</span>
                  <button
                    type="button"
                    onClick={() => removeLocalFile(idx)}
                    aria-label={`${lf.fileName} ekini kaldır`}
                    className="rounded p-0.5 hover:bg-black/10"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Customer Drive Files Checklist */}
          {driveFiles.length > 0 ? (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                Müşterinin Drive Dosyalarından Tek Tıkla Ekle:
              </p>
              <div className="grid max-h-36 gap-1.5 overflow-y-auto sm:grid-cols-2">
                {driveFiles.map((item) => {
                  const selected = selectedDriveIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleDriveFile(item.id)}
                      aria-pressed={selected}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-start text-xs transition ${
                        selected
                          ? 'border-[#F39211] bg-orange-50 text-zinc-950 dark:bg-orange-950/40 dark:text-white'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            selected
                              ? 'border-[#F39211] bg-[#F39211] text-[#1D1D1D]'
                              : 'border-zinc-300 dark:border-zinc-600'
                          }`}
                        >
                          {selected && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-bold">
                            {item.title || item.fileName}
                          </p>
                          <p className="truncate text-[10px] text-zinc-500">
                            {item.bucket === 'our_doc' ? 'Teklif Belgesi' : 'Müşteri Dosyası'}
                            {item.fileSize > 0 ? ` · ${formatFileSize(item.fileSize)}` : ''}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Bu müşteride kayıtlı Drive dosyası yok; yukarıdan cihazınızdaki dosyaları seçip doğrudan ekleyebilirsiniz.
            </p>
          )}
        </div>

        {/* Options */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-zinc-700 dark:text-zinc-300">
          {localFiles.length > 0 && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium">
              <input
                type="checkbox"
                checked={saveLocalToDrive}
                onChange={(e) => setSaveLocalToDrive(e.target.checked)}
                className="accent-[#F39211]"
              />
              <span>Cihaz eklerini Teklif Belgelerine (Drive) da kaydet</span>
            </label>
          )}
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Gönderilen ileti otomatik olarak bu müşterinin <strong>E-postalar</strong> sekmesine tarih ve sıra numarasıyla kaydedilir.
          </span>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
          {mailtoHref ? (
            <a
              href={mailtoHref}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Cihaz Mail Uygulamasında Aç</span>
            </a>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={sending}
              onClick={onClose}
              className="rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={sending || readingFiles || overSizeLimit}
              className="kcrm-orange-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs disabled:opacity-50"
            >
              {sending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Gönderiliyor...</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>
                    {totalAttachmentCount > 0
                      ? `E-postayı Gönder (${totalAttachmentCount} ek)`
                      : 'E-postayı Gönder'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
