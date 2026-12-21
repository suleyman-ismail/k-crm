import { useState, type ChangeEvent } from 'react';
import { AlertCircle, CheckCircle2, FileSpreadsheet, Upload } from 'lucide-react';
import { Modal } from '@/components/ui/Modal/Modal';
import type { ParsedImportCustomer } from '@/domain/excelImport';
import { useCrmStore } from '@/store/useCrmStore';

interface ExcelImportModalProps {
  open: boolean;
  onClose: () => void;
}

export function ExcelImportModal({ open, onClose }: ExcelImportModalProps) {
  const customers = useCrmStore((s) => s.customers);
  const importCustomersBatch = useCrmStore((s) => s.importCustomersBatch);

  const [rows, setRows] = useState<ParsedImportCustomer[]>([]);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [importing, setImporting] = useState(false);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setFileName(file.name);
    try {
      const { parseExcelOrCsvFile } = await import('@/domain/excelImport');
      const parsed = await parseExcelOrCsvFile(file, customers);
      if (parsed.length === 0) {
        setError('Dosyada içe aktarılacak firma veya müşteri satırı bulunamadı.');
      }
      setRows(parsed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Excel/CSV dosyası okunamadı.');
    }
  };

  const validNewRows = rows.filter((r) => !r.isDuplicate);
  const duplicateRows = rows.filter((r) => r.isDuplicate);

  const handleImport = async () => {
    if (validNewRows.length === 0) return;
    setImporting(true);
    try {
      await importCustomersBatch(validNewRows);
      setRows([]);
      setFileName('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'İçe aktarım sırasında hata oluştu.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Excel / CSV Müşteri İçe Aktarım"
      subtitle="Mevcut Kadnar Avrupa listelerinizi telefon ve e-posta mükerrer kontrolüyle içeri alın."
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 bg-zinc-50 px-4 py-8 text-center transition hover:border-[#F39211] dark:border-zinc-700 dark:bg-zinc-900">
          <FileSpreadsheet className="h-9 w-9 text-emerald-600" />
          <p className="mt-2 text-sm font-bold text-zinc-900 dark:text-white">
            {fileName || 'Excel (.xlsx / .xls) veya CSV dosyası seçin'}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Firma, Yetkili, Telefon/WhatsApp, E-posta, Ülke, Şehir, Adres sütunları otomatik eşleşir.
          </p>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />
        </label>

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {rows.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {validNewRows.length} Yeni Müşteri
              </span>
              {duplicateRows.length > 0 && (
                <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                  {duplicateRows.length} Mükerrer Atlanacak
                </span>
              )}
            </div>

            <div className="max-h-60 overflow-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
              <table className="w-full text-start text-xs">
                <thead className="sticky top-0 bg-zinc-100 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                  <tr>
                    <th className="px-3 py-2 text-start">Firma</th>
                    <th className="px-3 py-2 text-start">Ülke</th>
                    <th className="px-3 py-2 text-start">Telefon</th>
                    <th className="px-3 py-2 text-start">Durum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {rows.slice(0, 50).map((r, i) => (
                    <tr key={i} className={r.isDuplicate ? 'opacity-50' : ''}>
                      <td className="px-3 py-2 font-semibold">{r.companyName}</td>
                      <td className="px-3 py-2">{r.country}</td>
                      <td className="px-3 py-2">{r.phone}</td>
                      <td className="px-3 py-2">
                        {r.isDuplicate ? (
                          <span className="text-amber-700 dark:text-amber-400">
                            {r.duplicateReason}
                          </span>
                        ) : (
                          <span className="text-emerald-700 dark:text-emerald-400">Hazır</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-semibold text-zinc-700 dark:border-zinc-700 dark:text-zinc-300"
          >
            Kapat
          </button>
          <button
            type="button"
            disabled={validNewRows.length === 0 || importing}
            onClick={() => void handleImport()}
            className="kcrm-orange-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            {importing ? 'Aktarılıyor...' : `${validNewRows.length} Müşteriyi İçeri Al`}
          </button>
        </div>
      </div>
    </Modal>
  );
}
