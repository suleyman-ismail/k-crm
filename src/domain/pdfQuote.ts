import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  Customer,
  CustomerProject,
  LogisticsPayment,
  PricingItem,
  QuoteTemplate,
  WorkspaceItem,
} from '@/types/crm';
import { calculatePricingSummary, convertToEur, formatMoney } from './pricing';

export type QuoteLanguage = 'en' | 'tr';

export interface QuoteTemplateOverrides {
  headerTitle?: string;
  introText?: string;
  technicalSpecs?: string;
  paymentTerms?: string;
  deliveryTerms?: string;
  validityDays?: number;
  footerNote?: string;
}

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

export function applyTemplatePlaceholders(
  text: string,
  customer: Customer,
  project?: CustomerProject | null,
): string {
  const projectLabel = project?.projectName || customer.companyName;
  const countryLabel = project?.country || customer.country;
  return text
    .replace(/\{\{\s*firma\s*\}\}/gi, customer.companyName)
    .replace(/\{\{\s*yetkili\s*\}\}/gi, customer.contactName || customer.companyName)
    .replace(/\{\{\s*ulke\s*\}\}/gi, countryLabel)
    .replace(/\{\{\s*proje\s*\}\}/gi, projectLabel);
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

function detectImageFormat(dataUrl: string): 'PNG' | 'JPEG' | 'WEBP' {
  if (/^data:image\/png/i.test(dataUrl)) return 'PNG';
  if (/^data:image\/webp/i.test(dataUrl)) return 'WEBP';
  return 'JPEG';
}

function ensurePageSpace(doc: jsPDF, currentY: number, neededHeight: number): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (currentY + neededHeight > pageHeight - 24) {
    doc.addPage();
    return 18;
  }
  return currentY;
}

function drawTextSection(
  doc: jsPDF,
  title: string,
  body: string,
  startY: number,
  pageW: number,
): number {
  const trimmed = body.trim();
  if (!trimmed) return startY;
  const maxWidth = pageW - 28;
  const lines = doc.splitTextToSize(sanitizePdfText(trimmed), maxWidth) as string[];
  let y = ensurePageSpace(doc, startY, Math.min(40, 10 + lines.length * 4.5));

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(29, 29, 29);
  doc.text(sanitizePdfText(title), 14, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(45, 45, 50);

  for (const line of lines) {
    y = ensurePageSpace(doc, y, 5);
    doc.text(line, 14, y);
    y += 4.3;
  }
  return y + 4;
}

export async function generateBrandedQuotePdf(params: {
  customer: Customer;
  pricingItems: PricingItem[];
  logistics?: LogisticsPayment;
  existingDocs: WorkspaceItem[];
  template: QuoteTemplate;
  overrides?: QuoteTemplateOverrides;
  project?: CustomerProject | null;
  preparedBy: string;
}): Promise<GeneratedQuotePdf> {
  const { customer, pricingItems, logistics, existingDocs, template, overrides, project, preparedBy } =
    params;

  if (!template || !template.id) {
    throw new Error('PDF teklif üretmek için önce bir ürün/model şablonu seçmelisiniz.');
  }

  const language: QuoteLanguage = template.language === 'tr' ? 'tr' : 'en';
  const isEn = language === 'en';
  const validityDays = Math.min(
    365,
    Math.max(1, Number(overrides?.validityDays ?? template.validityDays ?? 15) || 15),
  );
  const headerTitle = (overrides?.headerTitle ?? template.headerTitle).trim() ||
    (isEn ? 'PROFORMA / B2B EXPORT QUOTATION' : 'ON TEKLIF / B2B IHRACAT PROFORMASI');
  const introText = applyTemplatePlaceholders(
    overrides?.introText ?? template.introText ?? '',
    customer,
    project,
  );
  const technicalSpecs = applyTemplatePlaceholders(
    overrides?.technicalSpecs ?? template.technicalSpecs ?? '',
    customer,
    project,
  );
  const deliveryTerms = applyTemplatePlaceholders(
    overrides?.deliveryTerms ?? template.deliveryTerms ?? '',
    customer,
    project,
  );
  const paymentTerms = applyTemplatePlaceholders(
    overrides?.paymentTerms ?? template.paymentTerms ?? '',
    customer,
    project,
  );
  const footerNote = applyTemplatePlaceholders(
    overrides?.footerNote ?? template.footerNote ?? '',
    customer,
    project,
  );

  const versionLabel = computeNextQuoteVersion(existingDocs, customer.id);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const todayStr = new Date().toISOString().slice(0, 10);

  let cursorY = 44;

  // Custom uploaded letterhead / cover header image if provided on template
  if (template.letterheadDataUrl && /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(template.letterheadDataUrl)) {
    try {
      const fmt = detectImageFormat(template.letterheadDataUrl);
      doc.addImage(template.letterheadDataUrl, fmt, 0, 0, pageW, 38);
      doc.setFillColor(243, 146, 17);
      doc.rect(0, 38, pageW, 2, 'F');
      cursorY = 46;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(29, 29, 29);
      doc.text(sanitizePdfText(headerTitle), 14, cursorY);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 100, 106);
      doc.text(
        `Ref: KG-${customer.id.slice(-4).toUpperCase()}-${versionLabel.toUpperCase()}  |  ${todayStr}  |  ${sanitizePdfText(template.modelName)}`,
        pageW - 14,
        cursorY,
        { align: 'right' },
      );
      cursorY += 8;
    } catch {
      cursorY = 44;
    }
  } else {
    // Corporate header bar (#1D1D1D) + Kadnar orange stripe (#F39211)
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
    doc.setFontSize(12);
    doc.text(sanitizePdfText(headerTitle), pageW - 14, 14, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(210, 210, 210);
    doc.text(
      `Ref: KG-${customer.id.slice(-4).toUpperCase()}-${versionLabel.toUpperCase()}  |  ${todayStr}  |  ${sanitizePdfText(template.modelName)}`,
      pageW - 14,
      21,
      { align: 'right' },
    );
    doc.text('kadnargroup.com  |  +90 546 842 47 27  |  Istanbul, Turkey', pageW - 14, 28, {
      align: 'right',
    });
    cursorY = 45;
  }

  // Customer & Project info block
  const targetCountry = project?.country || customer.country;
  const targetCity = project?.city || customer.city;
  const targetAddress = project?.deliveryAddress || customer.address;
  const includesInstall = project ? project.includesInstallation : customer.includesInstallation;

  doc.setTextColor(29, 29, 29);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.text(isEn ? 'CLIENT & PROJECT INFORMATION' : 'MUSTERI & PROJE BILGILERI', 14, cursorY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const clientLines = [
    `${isEn ? 'Company' : 'Firma'}: ${sanitizePdfText(customer.companyName)}`,
    project ? `${isEn ? 'Project' : 'Proje'}: ${sanitizePdfText(project.projectName)}` : '',
    `${isEn ? 'Contact' : 'Yetkili'}: ${sanitizePdfText(customer.contactName || '-')}`,
    `${isEn ? 'Phone / Email' : 'Telefon / E-posta'}: ${sanitizePdfText(customer.phone)} ${customer.email ? '| ' + sanitizePdfText(customer.email) : ''}`,
    `${isEn ? 'Location' : 'Lokasyon'}: ${sanitizePdfText([targetCity, targetCountry].filter(Boolean).join(', '))}`,
    targetAddress ? `${isEn ? 'Delivery Address' : 'Teslimat Adresi'}: ${sanitizePdfText(targetAddress)}` : '',
  ].filter(Boolean);
  doc.text(clientLines, 14, cursorY + 5.5);

  // Logistics right column
  doc.setFont('helvetica', 'bold');
  doc.text(isEn ? 'DELIVERY & TERMS' : 'TESLIMAT & KOSULLAR', pageW / 2 + 6, cursorY);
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
    `${isEn ? 'Model / System' : 'Model / Sistem'}: ${sanitizePdfText(template.modelName)}`,
    `${isEn ? 'Logistics' : 'Lojistik'}: ${logisticsOwnerLabel} (${logistics?.incoterms ?? 'EXW'})`,
    `${isEn ? 'Containers / Trucks' : 'Konteyner / TIR'}: ${logistics?.container40hcCount ?? 0} x 40ft HC  |  ${logistics?.truckCount ?? 0} x TIR`,
    `${isEn ? 'Destination' : 'Hedef Liman/Sehir'}: ${sanitizePdfText(logistics?.destinationPort || targetCity || targetCountry)}`,
    `${isEn ? 'Lead Time' : 'Uretim Suresi'}: ${logistics?.leadTimeDays ?? 21} ${isEn ? 'days' : 'gun'}`,
    `${isEn ? 'Installation' : 'Montaj'}: ${includesInstall ? (isEn ? 'Included (Kadnar Team)' : 'Dahil (Kadnar Ekibi)') : isEn ? 'Supply Only (CKD Export)' : 'Sadece Malzeme Tedarigi'}`,
    `${isEn ? 'Validity' : 'Gecerlilik'}: ${validityDays} ${isEn ? 'days' : 'gun'}`,
  ];
  doc.text(termsLines, pageW / 2 + 6, cursorY + 5.5);

  const infoBottomY = cursorY + Math.max(clientLines.length, termsLines.length) * 4.7 + 9;
  let tableStartY = infoBottomY;

  // Optional template intro block
  if (introText.trim()) {
    tableStartY = drawTextSection(
      doc,
      isEn ? 'OVERVIEW' : 'TEKLIF OZETI',
      introText,
      infoBottomY,
      pageW,
    );
  }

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
    startY: tableStartY,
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
              sanitizePdfText(template.modelName || (isEn ? 'B2B Export Scope' : 'Ihracat Kalemleri')),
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
  let afterTableY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;

  afterTableY = ensurePageSpace(doc, afterTableY, 22);

  // Grand total highlight box
  doc.setFillColor(243, 146, 17);
  doc.roundedRect(pageW - 84, afterTableY + 5, 70, 13, 2, 2, 'F');
  doc.setTextColor(29, 29, 29);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(
    `${isEn ? 'GRAND TOTAL:' : 'GENEL TOPLAM:'} ${formatMoney(summary.totalSellEur, 'EUR')}`,
    pageW - 49,
    afterTableY + 13.5,
    { align: 'center' },
  );

  let sectionY = afterTableY + 25;

  // Template technical specs, delivery terms, payment terms
  sectionY = drawTextSection(
    doc,
    isEn ? 'TECHNICAL SPECIFICATIONS' : 'TEKNIK SARTNAME & MODEL OZELLIKLERI',
    technicalSpecs,
    sectionY,
    pageW,
  );
  sectionY = drawTextSection(
    doc,
    isEn ? 'DELIVERY & PRODUCTION TERMS' : 'TESLIMAT & URETIM SARTLARI',
    deliveryTerms,
    sectionY,
    pageW,
  );
  sectionY = drawTextSection(
    doc,
    isEn ? 'PAYMENT TERMS' : 'ODEME KOSULLARI',
    paymentTerms,
    sectionY,
    pageW,
  );

  // Payment milestones if defined
  if (logistics && logistics.milestones.length > 0) {
    sectionY = ensurePageSpace(doc, sectionY, 10 + logistics.milestones.length * 5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(29, 29, 29);
    doc.text(isEn ? 'PAYMENT SCHEDULE' : 'ODEME PLANI', 14, sectionY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    logistics.milestones.forEach((m, i) => {
      doc.text(
        `- ${sanitizePdfText(m.label)} (${m.percentage}%): ${formatMoney(m.amountEur, 'EUR')}`,
        14,
        sectionY + 5.5 + i * 4.8,
      );
    });
    sectionY += 10 + logistics.milestones.length * 4.8;
  }

  if (footerNote.trim()) {
    drawTextSection(doc, isEn ? 'NOTES' : 'OZEL NOTLAR', footerNote, sectionY, pageW);
  }

  // Footer on every page
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setDrawColor(220, 220, 224);
    doc.line(14, 276, pageW - 14, 276);
    doc.setFontSize(7.8);
    doc.setTextColor(110, 110, 115);
    doc.text(
      `Kadnar Group — Since 2016 | 39 Countries | 750+ Projects | ${sanitizePdfText(preparedBy)} (${versionLabel})`,
      14,
      282,
    );
    doc.text(`kadnargroup.com  |  @groupkadnar  |  ${p}/${pageCount}`, pageW - 14, 282, {
      align: 'right',
    });
  }

  const slug = sanitizePdfText(project ? `${customer.companyName}_${project.projectName}` : customer.companyName)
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
