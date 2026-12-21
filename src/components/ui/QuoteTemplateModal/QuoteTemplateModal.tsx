import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { FileImage, Plus, Trash2, Upload } from 'lucide-react';
import { Modal } from '@/components/ui/Modal/Modal';
import { PRODUCT_GROUP_LABELS } from '@/domain/constants';
import { quoteTemplateInputSchema } from '@/schemas/crmSchemas';
import { useCrmStore } from '@/store/useCrmStore';
import type { ProductGroup, QuoteTemplate } from '@/types/crm';

interface QuoteTemplateModalProps {
  open: boolean;
  onClose: () => void;
  defaultProductGroup?: ProductGroup;
  onSaved?: (template: QuoteTemplate) => void;
}

const MAX_LETTERHEAD_DATAURL_CHARS = 42_000;

async function compressLetterheadImage(file: File): Promise<{
  dataUrl: string;
  base64: string;
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Görsel okunamadı.'));
      el.src = objectUrl;
    });

    const maxW = 1100;
    const scale = img.width > maxW ? maxW / img.width : 1;
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Görsel sıkıştırma desteklenmiyor.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    for (const quality of [0.76, 0.62, 0.48, 0.35]) {
      const candidate = canvas.toDataURL('image/jpeg', quality);
      if (candidate.length <= MAX_LETTERHEAD_DATAURL_CHARS) {
        return { dataUrl: candidate, base64: candidate.split(',')[1] ?? '' };
      }
    }

    // Fallback smaller width if still above Sheets cell safe limit
    const smallCanvas = document.createElement('canvas');
    smallCanvas.width = Math.min(720, w);
    smallCanvas.height = Math.max(1, Math.round((smallCanvas.width / w) * h));
    const sctx = smallCanvas.getContext('2d');
    if (!sctx) throw new Error('Görsel sıkıştırılamadı.');
    sctx.fillStyle = '#FFFFFF';
    sctx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
    sctx.drawImage(img, 0, 0, smallCanvas.width, smallCanvas.height);
    const finalUrl = smallCanvas.toDataURL('image/jpeg', 0.45);
    if (finalUrl.length > MAX_LETTERHEAD_DATAURL_CHARS) {
      throw new Error('Antet görseli çok karmaşık/büyük; lütfen daha sade bir PNG/JPG başlık görseli seçin.');
    }
    return { dataUrl: finalUrl, base64: finalUrl.split(',')[1] ?? '' };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function QuoteTemplateModal({
  open,
  onClose,
  defaultProductGroup = 'prefab_materials',
  onSaved,
}: QuoteTemplateModalProps) {
  const quoteTemplates = useCrmStore((s) => s.quoteTemplates);
  const saveQuoteTemplate = useCrmStore((s) => s.saveQuoteTemplate);
  const deleteQuoteTemplate = useCrmStore((s) => s.deleteQuoteTemplate);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [productGroup, setProductGroup] = useState<ProductGroup>(defaultProductGroup);
  const [modelName, setModelName] = useState('');
  const [language, setLanguage] = useState<'en' | 'tr'>('en');
  const [headerTitle, setHeaderTitle] = useState('PROFORMA / B2B EXPORT QUOTATION');
  const [introText, setIntroText] = useState('');
  const [technicalSpecs, setTechnicalSpecs] = useState('');
  const [deliveryTerms, setDeliveryTerms] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('');
  const [validityDays, setValidityDays] = useState('15');
  const [footerNote, setFooterNote] = useState('');
  const [letterheadDataUrl, setLetterheadDataUrl] = useState('');
  const [letterheadFileName, setLetterheadFileName] = useState('');
  const [letterheadBase64, setLetterheadBase64] = useState<string | undefined>(undefined);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (!editingId) {
      setProductGroup(defaultProductGroup);
    }
  }, [open, defaultProductGroup, editingId]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setProductGroup(defaultProductGroup);
    setModelName('');
    setLanguage('en');
    setHeaderTitle('PROFORMA / B2B EXPORT QUOTATION');
    setIntroText('');
    setTechnicalSpecs('');
    setDeliveryTerms('');
    setPaymentTerms('');
    setValidityDays('15');
    setFooterNote('');
    setLetterheadDataUrl('');
    setLetterheadFileName('');
    setLetterheadBase64(undefined);
    setError('');
  };

  const loadTemplateForEdit = (tpl: QuoteTemplate) => {
    setEditingId(tpl.id);
    setName(tpl.name);
    setProductGroup(tpl.productGroup);
    setModelName(tpl.modelName);
    setLanguage(tpl.language);
    setHeaderTitle(tpl.headerTitle);
    setIntroText(tpl.introText);
    setTechnicalSpecs(tpl.technicalSpecs);
    setDeliveryTerms(tpl.deliveryTerms);
    setPaymentTerms(tpl.paymentTerms);
    setValidityDays(String(tpl.validityDays || 15));
    setFooterNote(tpl.footerNote);
    setLetterheadDataUrl(tpl.letterheadDataUrl || '');
    setLetterheadFileName(tpl.letterheadFileName || '');
    setLetterheadBase64(undefined);
    setError('');
  };

  const handleLetterheadFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      setError('Antet / kapak görseli PNG, JPG veya WebP formatında olmalıdır.');
      return;
    }
    try {
      const compressed = await compressLetterheadImage(file);
      setLetterheadDataUrl(compressed.dataUrl);
      setLetterheadBase64(compressed.base64);
      setLetterheadFileName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Görsel yüklenemedi.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = quoteTemplateInputSchema.safeParse({
      id: editingId ?? undefined,
      name,
      productGroup,
      modelName,
      language,
      headerTitle,
      introText,
      technicalSpecs,
      deliveryTerms,
      paymentTerms,
      validityDays: Number(validityDays) || 15,
      footerNote,
      letterheadDataUrl,
      letterheadFileName,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Şablon alanlarını kontrol edin.');
      return;
    }
    setSaving(true);
    try {
      const saved = await saveQuoteTemplate({
        ...parsed.data,
        letterheadBase64,
      });
      onSaved?.(saved);
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Şablon kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Teklif PDF Şablonları (Ürün & Model Bazlı)"
      subtitle="Her ürün/model için kendi antet görselinizi ve düzenlenebilir teklif metin bloklarınızı kaydedin."
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        {/* Existing Saved Templates */}
        {quoteTemplates.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Kayıtlı Şablonlar ({quoteTemplates.length})
              </p>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="kcrm-orange-text inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Yeni Şablon Oluştur
                </button>
              )}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {quoteTemplates.map((tpl) => {
                const selected = editingId === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-xs ${
                      selected
                        ? 'border-[#F39211] bg-amber-50/70 dark:bg-amber-950/30'
                        : 'border-zinc-200 bg-zinc-50/80 dark:border-zinc-800 dark:bg-zinc-900'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => loadTemplateForEdit(tpl)}
                      className="min-w-0 flex-1 text-start"
                    >
                      <p className="truncate font-bold text-zinc-900 dark:text-white">
                        {tpl.name}
                      </p>
                      <p className="truncate text-[11px] text-zinc-500">
                        {PRODUCT_GROUP_LABELS[tpl.productGroup]} · {tpl.modelName} ·{' '}
                        {tpl.language.toUpperCase()}
                        {tpl.letterheadDataUrl ? ' · Antetli' : ''}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (editingId === tpl.id) resetForm();
                        void deleteQuoteTemplate(tpl.id);
                      }}
                      aria-label={`${tpl.name} şablonunu sil`}
                      className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-100 hover:text-rose-700 dark:hover:bg-rose-950/60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Create / Edit Template Form */}
        <form onSubmit={handleSubmit} className="space-y-3 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <p className="text-xs font-extrabold text-zinc-900 dark:text-white">
            {editingId ? 'Şablonu Düzenle' : 'Yeni Ürün / Model Şablonu Ekle'}
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="qtpl-name" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Şablon Adı *
              </label>
              <input
                id="qtpl-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Örn. 20ft Flat-Pack İhracat Şablonu"
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="qtpl-model" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Model / Ürün Tipi *
              </label>
              <input
                id="qtpl-model"
                type="text"
                required
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                placeholder="Örn. Flat-Pack 20ft Standard / LGS 120m²"
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="qtpl-group" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Ürün Grubu *
              </label>
              <select
                id="qtpl-group"
                value={productGroup}
                onChange={(e) => setProductGroup(e.target.value as ProductGroup)}
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              >
                {Object.entries(PRODUCT_GROUP_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="qtpl-lang" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Şablon Dili
                </label>
                <select
                  id="qtpl-lang"
                  value={language}
                  onChange={(e) => {
                    const nextLang = e.target.value as 'en' | 'tr';
                    setLanguage(nextLang);
                    if (
                      headerTitle === 'PROFORMA / B2B EXPORT QUOTATION' ||
                      headerTitle === 'ON TEKLIF / B2B IHRACAT PROFORMASI'
                    ) {
                      setHeaderTitle(
                        nextLang === 'tr'
                          ? 'ON TEKLIF / B2B IHRACAT PROFORMASI'
                          : 'PROFORMA / B2B EXPORT QUOTATION',
                      );
                    }
                  }}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                >
                  <option value="en">İngilizce (EN)</option>
                  <option value="tr">Türkçe (TR)</option>
                </select>
              </div>
              <div>
                <label htmlFor="qtpl-validity" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Geçerlilik (Gün)
                </label>
                <input
                  id="qtpl-validity"
                  type="number"
                  min={1}
                  max={365}
                  value={validityDays}
                  onChange={(e) => setValidityDays(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Letterhead / Cover Header Image Upload */}
          <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileImage className="h-4 w-4 text-[#F39211]" />
                <div>
                  <p className="text-xs font-bold text-zinc-900 dark:text-white">
                    Antet / Üst Kapak Görseli (Opsiyonel — PNG / JPG)
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    Yüklerseniz PDF teklifin en üstünde kendi antet tasarımınız yer alır.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:border-[#F39211] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                  <Upload className="h-3.5 w-3.5 text-[#F39211]" />
                  <span>{letterheadDataUrl ? 'Değiştir' : 'Antet Yükle'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => void handleLetterheadFile(e)}
                    aria-label="Antet görseli seç"
                    className="hidden"
                  />
                </label>
                {letterheadDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setLetterheadDataUrl('');
                      setLetterheadFileName('');
                      setLetterheadBase64(undefined);
                    }}
                    className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300"
                  >
                    Kaldır
                  </button>
                )}
              </div>
            </div>
            {letterheadDataUrl && (
              <div className="mt-2.5 overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
                <img
                  src={letterheadDataUrl}
                  alt={letterheadFileName || 'Yüklenen antet görseli'}
                  className="max-h-24 w-full object-cover"
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="qtpl-title" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              PDF Üst Başlığı *
            </label>
            <input
              id="qtpl-title"
              type="text"
              required
              value={headerTitle}
              onChange={(e) => setHeaderTitle(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            />
          </div>

          <div>
            <label htmlFor="qtpl-intro" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Giriş Metni <span className="font-normal text-zinc-400">({`{{firma}}`}, {`{{yetkili}}`}, {`{{ulke}}`}, {`{{proje}}`} desteklenir)</span>
            </label>
            <textarea
              id="qtpl-intro"
              rows={2}
              value={introText}
              onChange={(e) => setIntroText(e.target.value)}
              placeholder="Dear {{yetkili}}, please find our quotation for {{firma}} ({{ulke}})..."
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            />
          </div>

          <div>
            <label htmlFor="qtpl-specs" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Teknik Şartname &amp; Model Özellikleri
            </label>
            <textarea
              id="qtpl-specs"
              rows={3}
              value={technicalSpecs}
              onChange={(e) => setTechnicalSpecs(e.target.value)}
              placeholder="Duvar paneli kalınlığı, çelik konstrüksiyon, izolasyon, çatı, doğrama..."
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="qtpl-delivery" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Teslimat &amp; Üretim Şartları
              </label>
              <textarea
                id="qtpl-delivery"
                rows={2}
                value={deliveryTerms}
                onChange={(e) => setDeliveryTerms(e.target.value)}
                placeholder="Üretim süresi, yükleme, Incoterms..."
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="qtpl-payment" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Ödeme Koşulları
              </label>
              <textarea
                id="qtpl-payment"
                rows={2}
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                placeholder="50% peşinat, 50% sevkiyat öncesi..."
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="qtpl-footer" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Alt Not / İmza Satırı
            </label>
            <input
              id="qtpl-footer"
              type="text"
              value={footerNote}
              onChange={(e) => setFooterNote(e.target.value)}
              placeholder="Fiyatlara KDV / gümrük hariçtir..."
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-semibold text-rose-600">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700 dark:border-zinc-700 dark:text-zinc-300"
            >
              Kapat
            </button>
            <button
              type="submit"
              disabled={saving}
              aria-label="Teklif şablonunu kaydet"
              className="kcrm-orange-btn rounded-xl px-4 py-2 text-xs disabled:opacity-60"
            >
              {saving ? 'Kaydediliyor...' : editingId ? 'Şablonu Güncelle' : 'Şablonu Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
