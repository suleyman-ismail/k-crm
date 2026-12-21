import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Customer, LogisticsPayment, PricingItem, WorkspaceItem } from '@/types/crm';
import { calculatePricingSummary, convertToEur, formatMoney } from './pricing';

export type QuoteLanguage = 'en' | 'tr';

export interface GeneratedQuotePdf {
  fileName: string;
  versionLabel: string;
  base64: string;
  dataUrl: string;
  sizeBytes: number;
  blob: Blob;
}

export function computeNextQuoteVersion(existingItems: WorkspaceItem[], customerId: string): string {
  const quoteDocs = existingItems.filter(
    (w) => w.customerId === customerId && w.bucket === 'our_doc' && /^v\d+$/i.test(w.versionLabel),
  );
  let maxVer = 0;
  for (const d of quoteDocs) {
    const n = Number(d.versionLabel.slice(1));
    if (Number.isFinite(n) && n > maxVer) maxVer = n;
  }
  return `v${maxVer + 1}`;
}

async function loadImageAsDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function generateBrandedQuotePdf(params: {
  customer: Customer;
  pricingItems: PricingItem[];
  logistics?: LogisticsPayment;
  existingDocs: WorkspaceItem[];
  language: QuoteLanguage;
  validityDays?: number;
  preparedBy: string;
}): Promise<GeneratedQuotePdf> {
  const { customer, pricingItems, logistics, existingDocs, language, preparedBy } = params;
  const validityDays = params.validityDays ?? 15;
  const versionLabel = computeNextQuoteVersion(existingDocs, customer.id);
  const isEn = language === 'en';

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();

  // Top dark corporate header bar (#1D1D1D) + Kadnar orange stripe (#F39211)
  doc.setFillColor(29, 29, 29);
  doc.rect(0, 0, pageW, 34, 'F');
  doc.setFillColor(243, 146, 17);
  doc.rect(0, 34, pageW, 2.5, 'F');

  const logoData = await loadImageAsDataUrl('./kadnar-logo-dark.png');
  if (logoData) {
    doc.addImage(logoData, 'PNG', 14, 7, 46, 18);
  } else {
    doc.setTextColor(243, 146, 17);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('KADNAR GROUP', 14, 18);
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(
    isEn ? 'PROFORMA / B2B EXPORT QUOTATION' : 'ON TEKLIF / B2B IHRACAT PROFORMASI',
    pageW - 14,
    14,
    { align: 'right' },
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(210, 210, 210);
  const todayStr = new Date().toISOString().slice(0, 10);
  doc.text(
    `Ref: KG-${customer.id.slice(-4).toUpperCase()}-${versionLabel.toUpperCase()}  |  ${todayStr}`,
    pageW - 14,
    21,
    { align: 'right' },
  );
  doc.text('kadnargroup.com  |  +90 546 842 47 27  |  Istanbul, Turkey', pageW - 14, 28, {
    align: 'right',
  });

  // Customer info block
  doc.setTextColor(29, 29, 29);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(isEn ? 'CLIENT INFORMATION' : 'MUSTERI BILGILERI', 14, 46);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const clientLines = [
    `${isEn ? 'Company' : 'Firma'}: ${sanitizePdfText(customer.companyName)}`,
    `${isEn ? 'Contact' : 'Yetkili'}: ${sanitizePdfText(customer.contactName || '-')}`,
    `${isEn ? 'Phone / Email' : 'Telefon / E-posta'}: ${sanitizePdfText(customer.phone)} ${customer.email ? '| ' + sanitizePdfText(customer.email) : ''}`,
    `${isEn ? 'Location' : 'Lokasyon'}: ${sanitizePdfText([customer.city, customer.country].filter(Boolean).join(', '))}`,
    customer.address ? `${isEn ? 'Address' : 'Adres'}: ${sanitizePdfText(customer.address)}` : '',
  ].filter(Boolean);
  doc.text(clientLines, 14, 52);

  // Logistics right column
  doc.setFont('helvetica', 'bold');
  doc.text(isEn ? 'DELIVERY & TERMS' : 'TESLIMAT & KOSULLAR', pageW / 2 + 6, 46);
  doc.setFont('helvetica', 'normal');
  const owner = logistics?.logisticsOwner ?? 'customer';
  const logisticsOwnerLabel =
    owner === 'kadnar'
      ? isEn
        ? 'Arranged by Kadnar Group'
        : "Kadnar Group'a Ait"
      : owner === 'shared'
        ? isEn
          ? 'Shared (FOB Port)'
          : 'Ortak (FOB Liman)'
        : isEn
          ? 'Arranged by Buyer'
          : 'Musteriye Ait';
  const termsLines = [
    `${isEn ? 'Logistics' : 'Lojistik'}: ${logisticsOwnerLabel} (${logistics?.incoterms ?? 'EXW'})`,
    `${isEn ? 'Containers / Trucks' : 'Konteyner / TIR'}: ${logistics?.container40hcCount ?? 0} x 40ft HC  |  ${logistics?.truckCount ?? 0} x TIR`,
    `${isEn ? 'Destination' : 'Hedef Liman/Sehir'}: ${sanitizePdfText(logistics?.destinationPort || customer.city || customer.country)}`,
    `${isEn ? 'Lead Time' : 'Uretim Suresi'}: ${logistics?.leadTimeDays ?? 21} ${isEn ? 'days' : 'gun'}`,
    `${isEn ? 'Installation' : 'Montaj'}: ${customer.includesInstallation ? (isEn ? 'Included (Kadnar Team)' : 'Dahil (Kadnar Ekibi)') : isEn ? 'Supply Only (CKD Export)' : 'Sadece Malzeme Tedarigi'}`,
    `${isEn ? 'Validity' : 'Gecerlilik'}: ${validityDays} ${isEn ? 'days' : 'gun'}`,
  ];
  doc.text(termsLines, pageW / 2 + 6, 52);

  // Pricing table (STRICT: NEVER includes supplierName or costPrice!)
  const rows = pricingItems.map((item, idx) => {
    const lineEur = convertToEur(
      item.sellPrice * item.quantity,
      item.sellCurrency,
      item.fxUsdToEur,
      item.fxTryToEur,
    );
    return [
      String(idx + 1),
      sanitizePdfText(item.itemName),
      `${item.quantity} ${sanitizePdfText(item.unit)}`,
      formatMoney(item.sellPrice, item.sellCurrency),
      formatMoney(lineEur, 'EUR'),
    ];
  });

  autoTable(doc, {
    startY: 84,
    head: [
      isEn
        ? ['#', 'Description / Scope', 'Qty', 'Unit Price', 'Total (EUR)']
        : ['#', 'Urun / Kalem Aciklamasi', 'Miktar', 'Birim Fiyat', 'Toplam (EUR)'],
    ],
    body:
      rows.length > 0
        ? rows
        : [
            [
              '1',
              isEn ? 'Prefabricated B2B Export Scope (Pending Detail)' : 'Prefabrik Ihracat Kalemleri',
              '1',
              '€0,00',
              '€0,00',
            ],
          ],
    headStyles: {
      fillColor: [29, 29, 29],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    alternateRowStyles: {
      fillColor: [248, 248, 249],
    },
    styles: {
      fontSize: 9,
      cellPadding: 3.5,
      textColor: [29, 29, 29],
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      2: { cellWidth: 24, halign: 'right' },
      3: { cellWidth: 32, halign: 'right' },
      4: { cellWidth: 34, halign: 'right', fontStyle: 'bold' },
    },
  });

  const summary = calculatePricingSummary(pricingItems, false);
  const lastY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;

  // Grand total highlight box
  doc.setFillColor(243, 146, 17);
  doc.roundedRect(pageW - 84, lastY + 6, 70, 14, 2, 2, 'F');
  doc.setTextColor(29, 29, 29);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(
    `${isEn ? 'GRAND TOTAL:' : 'GENEL TOPLAM:'} ${formatMoney(summary.totalSellEur, 'EUR')}`,
    pageW - 49,
    lastY + 15,
    { align: 'center' },
  );

  // Payment milestones if defined
  let footerY = lastY + 28;
  if (logistics && logistics.milestones.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(29, 29, 29);
    doc.text(isEn ? 'PAYMENT SCHEDULE' : 'ODEME PLANI', 14, footerY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    logistics.milestones.forEach((m, i) => {
      doc.text(
        `- ${sanitizePdfText(m.label)} (${m.percentage}%): ${formatMoney(m.amountEur, 'EUR')}`,
        14,
        footerY + 6 + i * 5,
      );
    });
    footerY += 10 + logistics.milestones.length * 5;
  }

  // Footer
  doc.setDrawColor(220, 220, 224);
  doc.line(14, 274, pageW - 14, 274);
  doc.setFontSize(8);
  doc.setTextColor(110, 110, 115);
  doc.text(
    `Kadnar Group — Since 2016 | 39 Countries | 750+ Projects | Prepared by: ${sanitizePdfText(preparedBy)} (${versionLabel})`,
    14,
    281,
  );
  doc.text('kadnargroup.com  |  @groupkadnar', pageW - 14, 281, { align: 'right' });

  const slug = sanitizePdfText(customer.companyName)
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 36);
  const fileName = `Kadnar_Quote_${slug || 'Client'}_${versionLabel}_${language.toUpperCase()}.pdf`;
  const dataUrl = doc.output('datauristring');
  const base64 = dataUrl.split(',')[1] ?? '';
  const blob = doc.output('blob');

  return {
    fileName,
    versionLabel,
    base64,
    dataUrl,
    sizeBytes: blob.size,
    blob,
  };
}

/**
 * Standard Helvetica font in jsPDF expects Latin-1 characters; transliterate Turkish glyphs cleanly
 * so PDFs never render garbled symbols on any viewer.
 */
function sanitizePdfText(input: string): string {
  return input
    .replace(/ğ/g, 'g')
    .replace(/Ğ/g, 'G')
    .replace(/ü/g, 'u')
    .replace(/Ü/g, 'U')
    .replace(/ş/g, 's')
    .replace(/Ş/g, 'S')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/ö/g, 'o')
    .replace(/Ö/g, 'O')
    .replace(/ç/g, 'c')
    .replace(/Ç/g, 'C')
    .replace(/²/g, '2')
    .replace(/³/g, '3');
}
