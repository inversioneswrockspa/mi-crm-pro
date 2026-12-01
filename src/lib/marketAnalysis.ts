import * as XLSX from 'xlsx';

export type QuarterKey = 'Q1' | 'Q2' | 'Q3' | 'Q4';

export const QUARTER_META: Record<QuarterKey, { label: string; months: string; season: string }> = {
  Q1: { label: 'Q1 (Ene - Mar)', months: 'Enero - Marzo', season: 'Verano / Inicio Año' },
  Q2: { label: 'Q2 (Abr - Jun)', months: 'Abril - Junio', season: 'Otoño / 1er Semestre' },
  Q3: { label: 'Q3 (Jul - Sep)', months: 'Julio - Septiembre', season: 'Invierno / 2do Semestre' },
  Q4: { label: 'Q4 (Oct - Dic)', months: 'Octubre - Diciembre', season: 'Primavera / Cierre Año' },
};

const B2B_KEYWORDS = [
  'spa', 'ltda', 'limitada', 's.a.', 's.a', 'eirl', 'e.i.r.l', 'empresa',
  'constructora', 'ingenieria', 'ingeniería', 'comercial', 'servicios',
  'minera', 'agricola', 'agrícola', 'transportes', 'inmobiliaria', 'sociedad',
  'corporacion', 'corporación', 'corp', 'grupo', 'industrias', 'inversiones',
  'distribuidora', 'importadora', 'consultora', 'clinica', 'clínica', 'hotel',
  'colegio', 'municipalidad', 'fundacion', 'fundación', 'restaurante', 'proyectos'
];

export const resolveQuoteDate = (raw: any): Date => {
  if (!raw) return new Date();
  if (typeof raw?.toDate === 'function') return raw.toDate();
  if (raw?.seconds) return new Date(raw.seconds * 1000);
  const d = new Date(raw);
  return isNaN(d.getTime()) ? new Date() : d;
};

export const getQuarterFromDate = (d: Date): QuarterKey => {
  const m = d.getMonth() + 1;
  if (m <= 3) return 'Q1';
  if (m <= 6) return 'Q2';
  if (m <= 9) return 'Q3';
  return 'Q4';
};

const normPhone = (p?: string) => {
  if (!p) return '';
  const digits = String(p).replace(/\D/g, '');
  return digits.length >= 9 ? digits.slice(-9) : digits;
};

const normRut = (r?: string) => String(r || '').replace(/[^0-9kK]/g, '').toLowerCase();

export const inferClientType = (company?: string, name?: string, rut?: string): 'Empresa / B2B' | 'Persona / B2C' => {
  const cleanRut = normRut(rut);
  if (cleanRut.length >= 8) {
    const prefix = parseInt(cleanRut.slice(0, 2), 10);
    if (!isNaN(prefix) && prefix >= 50) {
      return 'Empresa / B2B';
    }
  }
  const combined = `${company || ''} ${name || ''}`.toLowerCase();
  if (B2B_KEYWORDS.some(kw => combined.includes(kw))) {
    return 'Empresa / B2B';
  }
  if (company && name && company.trim().toLowerCase() !== name.trim().toLowerCase() && company.trim().length > 2) {
    return 'Empresa / B2B';
  }
  return 'Persona / B2C';
};

export const getTicketSegment = (amount: number): 'Alto (>$2M)' | 'Mediano ($500K-$2M)' | 'Retail (<$500K)' => {
  if (amount >= 2000000) return 'Alto (>$2M)';
  if (amount >= 500000) return 'Mediano ($500K-$2M)';
  return 'Retail (<$500K)';
};

export interface QuarterSummaryRow {
  quarter: QuarterKey;
  label: string;
  season: string;
  totalQuotes: number;
  confirmedSales: number;
  conversionRate: number;
  quotedAmount: number;
  confirmedAmount: number;
  totalCost: number;
  estimatedMargin: number;
  avgTicket: number;
  topProduct: string;
  b2bSalesAmount: number;
  b2cSalesAmount: number;
  b2bSharePct: number;
}

export interface ProductSeasonRow {
  productName: string;
  quotedQty: number;
  confirmedQty: number;
  q1Qty: number;
  q1Amount: number;
  q2Qty: number;
  q2Amount: number;
  q3Qty: number;
  q3Amount: number;
  q4Qty: number;
  q4Amount: number;
  totalAmount: number;
  peakQuarter: QuarterKey | '-';
  peakSeason: string;
}

export interface ClientSegmentRow {
  clientKey: string;
  displayName: string;
  company: string;
  rut: string;
  phone: string;
  email: string;
  location: string;
  clientType: 'Empresa / B2B' | 'Persona / B2C';
  ticketTier: string;
  recurrence: 'Recurrente' | 'Ocasional' | 'Prospecto';
  totalQuotes: number;
  confirmedCount: number;
  conversionRate: number;
  q1Amount: number;
  q2Amount: number;
  q3Amount: number;
  q4Amount: number;
  totalConfirmedAmount: number;
  topProducts: string;
}

export interface MarketQuoteDetailRow {
  dateStr: string;
  year: number;
  quarter: QuarterKey;
  season: string;
  monthName: string;
  quoteRef: string;
  clientName: string;
  company: string;
  rut: string;
  clientType: 'Empresa / B2B' | 'Persona / B2C';
  location: string;
  statusLabel: string;
  isConfirmed: boolean;
  productsSummary: string;
  totalUnits: number;
  totalAmount: number;
  totalCost: number;
  marginAmount: number;
  promoterName: string;
}

export interface MarketItemDetailRow {
  dateStr: string;
  year: number;
  quarter: QuarterKey;
  season: string;
  quoteRef: string;
  clientName: string;
  clientType: 'Empresa / B2B' | 'Persona / B2C';
  location: string;
  statusLabel: string;
  isConfirmed: boolean;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface MarketAnalysisData {
  availableYears: number[];
  selectedYear: number | 'all';
  quarterlySummary: QuarterSummaryRow[];
  productSeasonality: ProductSeasonRow[];
  clientSegments: ClientSegmentRow[];
  quoteDetails: MarketQuoteDetailRow[];
  itemDetails: MarketItemDetailRow[];
  totals: {
    totalQuotes: number;
    confirmedSales: number;
    conversionRate: number;
    quotedAmount: number;
    confirmedAmount: number;
    estimatedMargin: number;
    b2bCount: number;
    b2cCount: number;
    b2bAmount: number;
    b2cAmount: number;
  };
}

const MONTH_NAMES_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const translateStatus = (status?: string, signature?: any): string => {
  const s = (status || '').toLowerCase();
  if (s === 'paid') return 'Pagada';
  if (s === 'approved' || s === 'confirmed' || !!signature) return 'Aprobada / Firmada';
  if (s === 'sent' || s === 'enviado' || s === 'pending') return 'Enviada / Pipeline';
  if (s === 'rejected') return 'Rechazada';
  if (s === 'expired') return 'Vencida';
  return 'Borrador';
};

export const buildMarketAnalysisData = (
  previousQuotes: any[],
  clients: any[],
  isConfirmedStatus: (status: any, signature: any) => boolean,
  selectedYear: number | 'all' = 'all'
): MarketAnalysisData => {
  const yearSet = new Set<number>();
  previousQuotes.forEach(q => {
    const d = resolveQuoteDate(q.createdAt || q.clientInfo?.date);
    yearSet.add(d.getFullYear());
  });
  const availableYears = Array.from(yearSet).sort((a, b) => b - a);

  // Match helper against CRM clients
  const findMatchedClient = (q: any) => {
    const info = q.clientInfo || {};
    const qPhone = normPhone(info.phone);
    const qRut = normRut(info.rut);
    const qEmail = (info.email || '').trim().toLowerCase();
    const qComp = (info.company || '').trim().toLowerCase();
    const qName = (info.name || q.clientName || '').trim().toLowerCase();

    return clients.find(c => {
      if (qPhone && normPhone(c.phone) === qPhone) return true;
      if (qRut && normRut(c.rut) === qRut) return true;
      if (qEmail && (c.email || '').trim().toLowerCase() === qEmail) return true;
      if (qComp && (c.company || '').trim().toLowerCase() === qComp) return true;
      if (qName && (c.name || '').trim().toLowerCase() === qName) return true;
      return false;
    });
  };

  const filteredQuotes = previousQuotes.filter(q => {
    if (selectedYear === 'all') return true;
    const d = resolveQuoteDate(q.createdAt || q.clientInfo?.date);
    return d.getFullYear() === selectedYear;
  });

  const quarters: QuarterKey[] = ['Q1', 'Q2', 'Q3', 'Q4'];
  const qBuckets: Record<QuarterKey, {
    totalQuotes: number;
    confirmedSales: number;
    quotedAmount: number;
    confirmedAmount: number;
    totalCost: number;
    estimatedMargin: number;
    b2bSalesAmount: number;
    b2cSalesAmount: number;
    productRevenue: Record<string, number>;
  }> = {
    Q1: { totalQuotes: 0, confirmedSales: 0, quotedAmount: 0, confirmedAmount: 0, totalCost: 0, estimatedMargin: 0, b2bSalesAmount: 0, b2cSalesAmount: 0, productRevenue: {} },
    Q2: { totalQuotes: 0, confirmedSales: 0, quotedAmount: 0, confirmedAmount: 0, totalCost: 0, estimatedMargin: 0, b2bSalesAmount: 0, b2cSalesAmount: 0, productRevenue: {} },
    Q3: { totalQuotes: 0, confirmedSales: 0, quotedAmount: 0, confirmedAmount: 0, totalCost: 0, estimatedMargin: 0, b2bSalesAmount: 0, b2cSalesAmount: 0, productRevenue: {} },
    Q4: { totalQuotes: 0, confirmedSales: 0, quotedAmount: 0, confirmedAmount: 0, totalCost: 0, estimatedMargin: 0, b2bSalesAmount: 0, b2cSalesAmount: 0, productRevenue: {} },
  };

  const productMap = new Map<string, ProductSeasonRow>();
  const clientAggMap = new Map<string, {
    clientKey: string;
    displayName: string;
    company: string;
    rut: string;
    phone: string;
    email: string;
    location: string;
    clientType: 'Empresa / B2B' | 'Persona / B2C';
    totalQuotes: number;
    confirmedCount: number;
    q1Amount: number;
    q2Amount: number;
    q3Amount: number;
    q4Amount: number;
    totalConfirmedAmount: number;
    productTotals: Record<string, number>;
  }>();

  // Seed clients from CRM even if they haven't quoted yet
  clients.forEach(c => {
    const key = normRut(c.rut) || normPhone(c.phone) || (c.email || '').trim().toLowerCase() || (c.company || c.name || c.id).trim().toLowerCase();
    if (!key) return;
    const cType = inferClientType(c.company, c.name, c.rut);
    clientAggMap.set(key, {
      clientKey: key,
      displayName: c.name || c.company || 'Cliente CRM',
      company: c.company || '',
      rut: c.rut || '',
      phone: c.phone || '',
      email: c.email || '',
      location: c.address || '',
      clientType: cType,
      totalQuotes: 0,
      confirmedCount: 0,
      q1Amount: 0,
      q2Amount: 0,
      q3Amount: 0,
      q4Amount: 0,
      totalConfirmedAmount: 0,
      productTotals: {},
    });
  });

  const quoteDetails: MarketQuoteDetailRow[] = [];
  const itemDetails: MarketItemDetailRow[] = [];

  filteredQuotes.forEach(q => {
    const d = resolveQuoteDate(q.createdAt || q.clientInfo?.date);
    const quarter = getQuarterFromDate(d);
    const season = QUARTER_META[quarter].season;
    const info = q.clientInfo || {};
    const matchedClient = findMatchedClient(q);

    const company = info.company || matchedClient?.company || '';
    const name = info.name || matchedClient?.name || q.clientName || 'Cliente';
    const rut = info.rut || matchedClient?.rut || '';
    const phone = info.phone || matchedClient?.phone || '';
    const email = info.email || matchedClient?.email || '';
    const location = info.destinationCity || matchedClient?.address || 'No especificada';
    const clientType = inferClientType(company, name, rut);

    const isConfirmed = isConfirmedStatus(q.status, q.signature);
    const totalAmount = Math.round(Number(q.totalProposal || q.totalBruto || 0));
    const totalCost = Math.round(Number(q.totalCost || 0));
    const marginAmount = Number(q.totalMargin) > 0
      ? Math.round(Number(q.totalMargin))
      : Math.max(0, totalAmount - totalCost);

    const items = Array.isArray(q.items) ? q.items : [];
    const totalUnits = items.reduce((acc: number, it: any) => acc + (Number(it.quantity) || 1), 0);
    const productsSummary = items
      .map((it: any) => `${it.name || it.description || 'Producto'} (x${Number(it.quantity) || 1})`)
      .join(' | ') || 'Sin detalle de ítems';

    // Update Quarter bucket
    const qb = qBuckets[quarter];
    qb.totalQuotes += 1;
    qb.quotedAmount += totalAmount;
    if (isConfirmed) {
      qb.confirmedSales += 1;
      qb.confirmedAmount += totalAmount;
      qb.totalCost += totalCost;
      qb.estimatedMargin += marginAmount;
      if (clientType === 'Empresa / B2B') {
        qb.b2bSalesAmount += totalAmount;
      } else {
        qb.b2cSalesAmount += totalAmount;
      }
    }

    // Update Client aggregation
    const cKey =
      normRut(rut) ||
      normPhone(phone) ||
      email.trim().toLowerCase() ||
      (company || name).trim().toLowerCase() ||
      q.id;

    let cAgg = clientAggMap.get(cKey);
    if (!cAgg) {
      cAgg = {
        clientKey: cKey,
        displayName: name,
        company,
        rut,
        phone,
        email,
        location,
        clientType,
        totalQuotes: 0,
        confirmedCount: 0,
        q1Amount: 0,
        q2Amount: 0,
        q3Amount: 0,
        q4Amount: 0,
        totalConfirmedAmount: 0,
        productTotals: {},
      };
      clientAggMap.set(cKey, cAgg);
    }
    cAgg.totalQuotes += 1;
    if (isConfirmed) {
      cAgg.confirmedCount += 1;
      cAgg.totalConfirmedAmount += totalAmount;
      if (quarter === 'Q1') cAgg.q1Amount += totalAmount;
      if (quarter === 'Q2') cAgg.q2Amount += totalAmount;
      if (quarter === 'Q3') cAgg.q3Amount += totalAmount;
      if (quarter === 'Q4') cAgg.q4Amount += totalAmount;
    }

    const statusLabel = translateStatus(q.status, q.signature);
    const dateStr = d.toISOString().split('T')[0];
    const quoteRef = q.quoteRefId || q.id || '-';

    quoteDetails.push({
      dateStr,
      year: d.getFullYear(),
      quarter,
      season,
      monthName: MONTH_NAMES_ES[d.getMonth()] || '',
      quoteRef,
      clientName: name,
      company: company || name,
      rut,
      clientType,
      location,
      statusLabel,
      isConfirmed,
      productsSummary,
      totalUnits,
      totalAmount,
      totalCost,
      marginAmount,
      promoterName: info.promoterName || info.closerName || 'Directo',
    });

    // Process line items
    items.forEach((it: any) => {
      const prodName = (it.name || it.description || 'Producto sin nombre').trim();
      const qty = Number(it.quantity) || 1;
      const unitPrice = Math.round(Number(it.unitPrice) || 0);
      const subtotal = Math.round(qty * unitPrice);

      itemDetails.push({
        dateStr,
        year: d.getFullYear(),
        quarter,
        season,
        quoteRef,
        clientName: company || name,
        clientType,
        location,
        statusLabel,
        isConfirmed,
        productName: prodName,
        quantity: qty,
        unitPrice,
        subtotal,
      });

      let pRow = productMap.get(prodName);
      if (!pRow) {
        pRow = {
          productName: prodName,
          quotedQty: 0,
          confirmedQty: 0,
          q1Qty: 0,
          q1Amount: 0,
          q2Qty: 0,
          q2Amount: 0,
          q3Qty: 0,
          q3Amount: 0,
          q4Qty: 0,
          q4Amount: 0,
          totalAmount: 0,
          peakQuarter: '-',
          peakSeason: '-',
        };
        productMap.set(prodName, pRow);
      }

      pRow.quotedQty += qty;

      if (isConfirmed) {
        pRow.confirmedQty += qty;
        pRow.totalAmount += subtotal;
        if (quarter === 'Q1') { pRow.q1Qty += qty; pRow.q1Amount += subtotal; }
        if (quarter === 'Q2') { pRow.q2Qty += qty; pRow.q2Amount += subtotal; }
        if (quarter === 'Q3') { pRow.q3Qty += qty; pRow.q3Amount += subtotal; }
        if (quarter === 'Q4') { pRow.q4Qty += qty; pRow.q4Amount += subtotal; }

        qb.productRevenue[prodName] = (qb.productRevenue[prodName] || 0) + subtotal;
        cAgg!.productTotals[prodName] = (cAgg!.productTotals[prodName] || 0) + subtotal;
      }
    });
  });

  const quarterlySummary: QuarterSummaryRow[] = quarters.map(qKey => {
    const b = qBuckets[qKey];
    const topProdEntry = Object.entries(b.productRevenue).sort((a, b) => b[1] - a[1])[0];
    return {
      quarter: qKey,
      label: QUARTER_META[qKey].label,
      season: QUARTER_META[qKey].season,
      totalQuotes: b.totalQuotes,
      confirmedSales: b.confirmedSales,
      conversionRate: b.totalQuotes > 0 ? Math.round((b.confirmedSales / b.totalQuotes) * 100) : 0,
      quotedAmount: b.quotedAmount,
      confirmedAmount: b.confirmedAmount,
      totalCost: b.totalCost,
      estimatedMargin: b.estimatedMargin,
      avgTicket: b.confirmedSales > 0 ? Math.round(b.confirmedAmount / b.confirmedSales) : 0,
      topProduct: topProdEntry ? topProdEntry[0] : 'Sin ventas cerradas',
      b2bSalesAmount: b.b2bSalesAmount,
      b2cSalesAmount: b.b2cSalesAmount,
      b2bSharePct: b.confirmedAmount > 0 ? Math.round((b.b2bSalesAmount / b.confirmedAmount) * 100) : 0,
    };
  });

  const productSeasonality: ProductSeasonRow[] = Array.from(productMap.values())
    .map(p => {
      const qValues: { q: QuarterKey; amt: number; qty: number }[] = [
        { q: 'Q1', amt: p.q1Amount, qty: p.q1Qty },
        { q: 'Q2', amt: p.q2Amount, qty: p.q2Qty },
        { q: 'Q3', amt: p.q3Amount, qty: p.q3Qty },
        { q: 'Q4', amt: p.q4Amount, qty: p.q4Qty },
      ];
      const best = qValues.sort((a, b) => (b.amt - a.amt) || (b.qty - a.qty))[0];
      const hasMovement = best && (best.amt > 0 || best.qty > 0);
      const peakQuarter: QuarterKey | '-' = hasMovement ? best.q : '-';
      return {
        ...p,
        peakQuarter,
        peakSeason: hasMovement ? QUARTER_META[best.q].season : 'Solo cotizado / Sin cierre',
      };
    })
    .sort((a, b) => (b.totalAmount - a.totalAmount) || (b.quotedQty - a.quotedQty));

  const clientSegments: ClientSegmentRow[] = Array.from(clientAggMap.values())
    .map(c => {
      const topProds = Object.entries(c.productTotals)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name]) => name)
        .join(', ') || 'Sin compras cerradas';
      const avgTicket = c.confirmedCount > 0 ? c.totalConfirmedAmount / c.confirmedCount : 0;
      const recurrence: ClientSegmentRow['recurrence'] =
        c.confirmedCount >= 2 ? 'Recurrente' : c.confirmedCount === 1 ? 'Ocasional' : 'Prospecto';
      return {
        clientKey: c.clientKey,
        displayName: c.displayName,
        company: c.company || c.displayName,
        rut: c.rut,
        phone: c.phone,
        email: c.email,
        location: c.location || 'No especificada',
        clientType: c.clientType,
        ticketTier: c.confirmedCount > 0 ? getTicketSegment(avgTicket) : 'Prospecto sin cierre',
        recurrence,
        totalQuotes: c.totalQuotes,
        confirmedCount: c.confirmedCount,
        conversionRate: c.totalQuotes > 0 ? Math.round((c.confirmedCount / c.totalQuotes) * 100) : 0,
        q1Amount: c.q1Amount,
        q2Amount: c.q2Amount,
        q3Amount: c.q3Amount,
        q4Amount: c.q4Amount,
        totalConfirmedAmount: c.totalConfirmedAmount,
        topProducts: topProds,
      };
    })
    .sort((a, b) => (b.totalConfirmedAmount - a.totalConfirmedAmount) || (b.totalQuotes - a.totalQuotes));

  const totalQuotes = quarterlySummary.reduce((acc, r) => acc + r.totalQuotes, 0);
  const confirmedSales = quarterlySummary.reduce((acc, r) => acc + r.confirmedSales, 0);
  const quotedAmount = quarterlySummary.reduce((acc, r) => acc + r.quotedAmount, 0);
  const confirmedAmount = quarterlySummary.reduce((acc, r) => acc + r.confirmedAmount, 0);
  const estimatedMargin = quarterlySummary.reduce((acc, r) => acc + r.estimatedMargin, 0);
  const b2bClients = clientSegments.filter(c => c.clientType === 'Empresa / B2B');
  const b2cClients = clientSegments.filter(c => c.clientType === 'Persona / B2C');

  return {
    availableYears,
    selectedYear,
    quarterlySummary,
    productSeasonality,
    clientSegments,
    quoteDetails: quoteDetails.sort((a, b) => b.dateStr.localeCompare(a.dateStr)),
    itemDetails: itemDetails.sort((a, b) => b.dateStr.localeCompare(a.dateStr)),
    totals: {
      totalQuotes,
      confirmedSales,
      conversionRate: totalQuotes > 0 ? Math.round((confirmedSales / totalQuotes) * 100) : 0,
      quotedAmount,
      confirmedAmount,
      estimatedMargin,
      b2bCount: b2bClients.length,
      b2cCount: b2cClients.length,
      b2bAmount: quarterlySummary.reduce((acc, r) => acc + r.b2bSalesAmount, 0),
      b2cAmount: quarterlySummary.reduce((acc, r) => acc + r.b2cSalesAmount, 0),
    },
  };
};

export const exportMarketAnalysisExcel = (data: MarketAnalysisData) => {
  const wb = XLSX.utils.book_new();
  const yearLabel = data.selectedYear === 'all' ? 'Historico_Completo' : String(data.selectedYear);

  // 1. HOJA RESUMEN Q1-Q4 (Editable con Fórmulas)
  const summaryRows: any[][] = [
    ['REPORTE DE ANÁLISIS DE MERCADO & PROCESO CRM (Q1 - Q2 - Q3 - Q4)'],
    [`Periodo Analizado: ${data.selectedYear === 'all' ? 'Todos los Años' : data.selectedYear}`, `Generado: ${new Date().toLocaleDateString('es-CL')}`, 'Archivo 100% Editable (Fórmulas activas en totales)'],
    [],
    [
      'Trimestre',
      'Temporada',
      'Cotizaciones Totales',
      'Ventas Confirmadas',
      'Tasa de Cierre (%)',
      'Monto Cotizado ($)',
      'Ventas Confirmadas ($)',
      'Costo Directo ($)',
      'Margen Estimado ($)',
      'Ticket Promedio ($)',
      'Ventas Empresas B2B ($)',
      'Ventas Personas B2C ($)',
      'Producto Estrella del Trimestre',
      'Conclusiones / Estrategia (Editable)'
    ],
    ...data.quarterlySummary.map((q, idx) => {
      const rowNum = 5 + idx;
      return [
        q.label,
        q.season,
        q.totalQuotes,
        q.confirmedSales,
        { f: `IF(C${rowNum}>0, ROUND(D${rowNum}/C${rowNum}*100, 1), 0)` },
        q.quotedAmount,
        q.confirmedAmount,
        q.totalCost,
        { f: `G${rowNum}-H${rowNum}` },
        { f: `IF(D${rowNum}>0, ROUND(G${rowNum}/D${rowNum}, 0), 0)` },
        q.b2bSalesAmount,
        q.b2cSalesAmount,
        q.topProduct,
        ''
      ];
    }),
    [
      'TOTAL ANUAL',
      'Consolidado Q1-Q4',
      { f: 'SUM(C5:C8)' },
      { f: 'SUM(D5:D8)' },
      { f: 'IF(C9>0, ROUND(D9/C9*100, 1), 0)' },
      { f: 'SUM(F5:F8)' },
      { f: 'SUM(G5:G8)' },
      { f: 'SUM(H5:H8)' },
      { f: 'SUM(I5:I8)' },
      { f: 'IF(D9>0, ROUND(G9/D9, 0), 0)' },
      { f: 'SUM(K5:K8)' },
      { f: 'SUM(L5:L8)' },
      'Ver Hoja Productos',
      ''
    ],
    [],
    ['SEGMENTACIÓN GENERAL DE CLIENTES'],
    ['Tipo de Cliente', 'Cantidad en CRM/Ventas', 'Monto Total Comprado ($)', '% Participación Ventas'],
    ['Empresas / B2B', data.totals.b2bCount, data.totals.b2bAmount, { f: 'IF((C13+C14)>0, ROUND(C13/(C13+C14)*100, 1), 0)' }],
    ['Personas / B2C', data.totals.b2cCount, data.totals.b2cAmount, { f: 'IF((C13+C14)>0, ROUND(C14/(C13+C14)*100, 1), 0)' }],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [
    { wch: 18 }, { wch: 24 }, { wch: 18 }, { wch: 18 }, { wch: 16 },
    { wch: 18 }, { wch: 20 }, { wch: 16 }, { wch: 18 }, { wch: 18 },
    { wch: 20 }, { wch: 20 }, { wch: 30 }, { wch: 36 }
  ];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen Q1-Q4');

  // 2. HOJA PRODUCTOS X TEMPORADA
  const prodStartRow = 4;
  const prodEndRow = prodStartRow + Math.max(data.productSeasonality.length, 1) - 1;
  const prodRows: any[][] = [
    ['MOVIMIENTO DE PRODUCTOS POR TEMPORADA (Q1 - Q2 - Q3 - Q4)'],
    ['Identifica qué productos se mueven en qué trimestre, volumen cotizado vs vendido y temporada pico.'],
    [
      'Producto',
      'Unid. Cotizadas',
      'Unid. Vendidas',
      'Q1 Unid.',
      'Q1 Ventas ($)',
      'Q2 Unid.',
      'Q2 Ventas ($)',
      'Q3 Unid.',
      'Q3 Ventas ($)',
      'Q4 Unid.',
      'Q4 Ventas ($)',
      'Total Vendido ($)',
      'Temporada Pico',
      'Categoría (Editable)',
      'Acción / Stock Sugerido (Editable)'
    ],
    ...(data.productSeasonality.length > 0
      ? data.productSeasonality.map((p, idx) => {
          const r = prodStartRow + idx;
          return [
            p.productName,
            p.quotedQty,
            { f: `D${r}+F${r}+H${r}+J${r}` },
            p.q1Qty,
            p.q1Amount,
            p.q2Qty,
            p.q2Amount,
            p.q3Qty,
            p.q3Amount,
            p.q4Qty,
            p.q4Amount,
            { f: `E${r}+G${r}+I${r}+K${r}` },
            `${p.peakQuarter} (${p.peakSeason})`,
            '',
            ''
          ];
        })
      : [['Sin productos registrados en el periodo', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '-', '', '']]),
    [
      'TOTAL PRODUCTOS',
      { f: `SUM(B${prodStartRow}:B${prodEndRow})` },
      { f: `SUM(C${prodStartRow}:C${prodEndRow})` },
      { f: `SUM(D${prodStartRow}:D${prodEndRow})` },
      { f: `SUM(E${prodStartRow}:E${prodEndRow})` },
      { f: `SUM(F${prodStartRow}:F${prodEndRow})` },
      { f: `SUM(G${prodStartRow}:G${prodEndRow})` },
      { f: `SUM(H${prodStartRow}:H${prodEndRow})` },
      { f: `SUM(I${prodStartRow}:I${prodEndRow})` },
      { f: `SUM(J${prodStartRow}:J${prodEndRow})` },
      { f: `SUM(K${prodStartRow}:K${prodEndRow})` },
      { f: `SUM(L${prodStartRow}:L${prodEndRow})` },
      '',
      '',
      ''
    ]
  ];
  const wsProducts = XLSX.utils.aoa_to_sheet(prodRows);
  wsProducts['!cols'] = [
    { wch: 36 }, { wch: 14 }, { wch: 14 },
    { wch: 10 }, { wch: 15 }, { wch: 10 }, { wch: 15 },
    { wch: 10 }, { wch: 15 }, { wch: 10 }, { wch: 15 },
    { wch: 18 }, { wch: 28 }, { wch: 22 }, { wch: 30 }
  ];
  XLSX.utils.book_append_sheet(wb, wsProducts, 'Productos x Temporada');

  // 3. HOJA CLIENTES Y SEGMENTOS
  const clientStartRow = 4;
  const clientEndRow = clientStartRow + Math.max(data.clientSegments.length, 1) - 1;
  const clientRows: any[][] = [
    ['ANÁLISIS DE CLIENTES Y SEGMENTACIÓN DE MERCADO'],
    ['Clasificación automática B2B/B2C, recurrencia, ticket y compras por trimestre. Puedes editar Rubro y Notas.'],
    [
      'Cliente / Contacto',
      'Empresa / Razón Social',
      'RUT',
      'Clase de Cliente',
      'Nivel de Ticket',
      'Frecuencia',
      'Ciudad / Ubicación',
      'Teléfono',
      'Email',
      'Cotizaciones',
      'Compras Cerradas',
      'Cierre (%)',
      'Q1 ($)',
      'Q2 ($)',
      'Q3 ($)',
      'Q4 ($)',
      'Total Comprado ($)',
      'Productos que Compra',
      'Rubro / Industria (Editable)',
      'Notas Comerciales (Editable)'
    ],
    ...(data.clientSegments.length > 0
      ? data.clientSegments.map((c, idx) => {
          const r = clientStartRow + idx;
          return [
            c.displayName,
            c.company,
            c.rut,
            c.clientType,
            c.ticketTier,
            c.recurrence,
            c.location,
            c.phone,
            c.email,
            c.totalQuotes,
            c.confirmedCount,
            { f: `IF(J${r}>0, ROUND(K${r}/J${r}*100, 1), 0)` },
            c.q1Amount,
            c.q2Amount,
            c.q3Amount,
            c.q4Amount,
            { f: `M${r}+N${r}+O${r}+P${r}` },
            c.topProducts,
            '',
            ''
          ];
        })
      : [['Sin clientes registrados', '', '', '', '', '', '', '', '', 0, 0, 0, 0, 0, 0, 0, 0, '-', '', '']]),
    [
      'TOTAL CLIENTES', '', '', '', '', '', '', '', '',
      { f: `SUM(J${clientStartRow}:J${clientEndRow})` },
      { f: `SUM(K${clientStartRow}:K${clientEndRow})` },
      '',
      { f: `SUM(M${clientStartRow}:M${clientEndRow})` },
      { f: `SUM(N${clientStartRow}:N${clientEndRow})` },
      { f: `SUM(O${clientStartRow}:O${clientEndRow})` },
      { f: `SUM(P${clientStartRow}:P${clientEndRow})` },
      { f: `SUM(Q${clientStartRow}:Q${clientEndRow})` },
      '', '', ''
    ]
  ];
  const wsClients = XLSX.utils.aoa_to_sheet(clientRows);
  wsClients['!cols'] = [
    { wch: 24 }, { wch: 26 }, { wch: 14 }, { wch: 16 }, { wch: 20 }, { wch: 13 },
    { wch: 22 }, { wch: 15 }, { wch: 24 }, { wch: 12 }, { wch: 14 }, { wch: 11 },
    { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 18 }, { wch: 32 },
    { wch: 24 }, { wch: 30 }
  ];
  XLSX.utils.book_append_sheet(wb, wsClients, 'Clientes y Segmentos');

  // 4. HOJA DETALLE COTIZACIONES CRM
  const quoteRows: any[][] = [
    [
      'Fecha', 'Año', 'Trimestre', 'Temporada', 'Mes', 'Ref. Cotización',
      'Cliente', 'Empresa', 'RUT', 'Clase Cliente', 'Ubicación',
      'Estado CRM', 'Confirmada', 'Productos', 'Unidades',
      'Monto Venta ($)', 'Costo ($)', 'Margen ($)', 'Promotor / Canal', 'Observaciones (Editable)'
    ],
    ...data.quoteDetails.map(q => [
      q.dateStr, q.year, q.quarter, q.season, q.monthName, q.quoteRef,
      q.clientName, q.company, q.rut, q.clientType, q.location,
      q.statusLabel, q.isConfirmed ? 'SÍ' : 'NO', q.productsSummary, q.totalUnits,
      q.totalAmount, q.totalCost, q.marginAmount, q.promoterName, ''
    ])
  ];
  const wsQuotes = XLSX.utils.aoa_to_sheet(quoteRows);
  wsQuotes['!cols'] = [
    { wch: 12 }, { wch: 8 }, { wch: 10 }, { wch: 22 }, { wch: 12 }, { wch: 14 },
    { wch: 22 }, { wch: 24 }, { wch: 14 }, { wch: 15 }, { wch: 20 },
    { wch: 18 }, { wch: 11 }, { wch: 40 }, { wch: 10 },
    { wch: 16 }, { wch: 14 }, { wch: 14 }, { wch: 18 }, { wch: 30 }
  ];
  XLSX.utils.book_append_sheet(wb, wsQuotes, 'Detalle Cotizaciones CRM');

  // 5. HOJA DETALLE PRODUCTOS (Para Tablas Dinámicas)
  const itemRows: any[][] = [
    [
      'Fecha', 'Año', 'Trimestre', 'Temporada', 'Ref. Cotización',
      'Cliente / Empresa', 'Clase Cliente', 'Ubicación', 'Estado CRM', 'Venta Confirmada',
      'Producto', 'Cantidad', 'Precio Unitario ($)', 'Subtotal ($)', 'Categoría (Editable)'
    ],
    ...data.itemDetails.map(it => [
      it.dateStr, it.year, it.quarter, it.season, it.quoteRef,
      it.clientName, it.clientType, it.location, it.statusLabel, it.isConfirmed ? 'SÍ' : 'NO',
      it.productName, it.quantity, it.unitPrice, it.subtotal, ''
    ])
  ];
  const wsItems = XLSX.utils.aoa_to_sheet(itemRows);
  wsItems['!cols'] = [
    { wch: 12 }, { wch: 8 }, { wch: 10 }, { wch: 22 }, { wch: 14 },
    { wch: 26 }, { wch: 15 }, { wch: 20 }, { wch: 18 }, { wch: 15 },
    { wch: 34 }, { wch: 10 }, { wch: 16 }, { wch: 16 }, { wch: 24 }
  ];
  XLSX.utils.book_append_sheet(wb, wsItems, 'Base Productos (Dinámica)');

  XLSX.writeFile(wb, `Analisis_Mercado_CRM_${yearLabel}.xlsx`);
};

export const openMarketAnalysisPdfReport = (data: MarketAnalysisData) => {
  const fmt = (n: number) => '$' + Math.round(n || 0).toLocaleString('es-CL');
  const yearTitle = data.selectedYear === 'all' ? 'Histórico Completo' : `Año ${data.selectedYear}`;

  const qRowsHtml = data.quarterlySummary.map(q => `
    <tr>
      <td><strong>${q.label}</strong><br><span class="sub">${q.season}</span></td>
      <td class="num">${q.totalQuotes}</td>
      <td class="num">${q.confirmedSales}</td>
      <td class="num"><strong>${q.conversionRate}%</strong></td>
      <td class="num">${fmt(q.quotedAmount)}</td>
      <td class="num green"><strong>${fmt(q.confirmedAmount)}</strong></td>
      <td class="num">${fmt(q.estimatedMargin)}</td>
      <td class="num">${fmt(q.avgTicket)}</td>
      <td>${q.topProduct}</td>
    </tr>
  `).join('');

  const topProdsHtml = data.productSeasonality.slice(0, 20).map(p => `
    <tr>
      <td><strong>${p.productName}</strong></td>
      <td class="num">${p.quotedQty}</td>
      <td class="num"><strong>${p.confirmedQty}</strong></td>
      <td class="num">${p.q1Qty} u.<br><span class="sub">${fmt(p.q1Amount)}</span></td>
      <td class="num">${p.q2Qty} u.<br><span class="sub">${fmt(p.q2Amount)}</span></td>
      <td class="num">${p.q3Qty} u.<br><span class="sub">${fmt(p.q3Amount)}</span></td>
      <td class="num">${p.q4Qty} u.<br><span class="sub">${fmt(p.q4Amount)}</span></td>
      <td class="num green"><strong>${fmt(p.totalAmount)}</strong></td>
      <td><span class="badge">${p.peakQuarter}</span> ${p.peakSeason}</td>
    </tr>
  `).join('');

  const topClientsHtml = data.clientSegments.slice(0, 20).map(c => `
    <tr>
      <td><strong>${c.company}</strong><br><span class="sub">${c.displayName} ${c.rut ? '• ' + c.rut : ''}</span></td>
      <td><span class="badge ${c.clientType.includes('B2B') ? 'b2b' : 'b2c'}">${c.clientType}</span></td>
      <td>${c.recurrence}<br><span class="sub">${c.ticketTier}</span></td>
      <td>${c.location}</td>
      <td class="num">${c.totalQuotes} / ${c.confirmedCount}</td>
      <td class="num green"><strong>${fmt(c.totalConfirmedAmount)}</strong></td>
      <td>${c.topProducts}</td>
    </tr>
  `).join('');

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Análisis de Mercado CRM Q1-Q4 (${yearTitle})</title>
  <style>
    * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
    body { margin: 0; padding: 24px; color: #0f172a; background: #f8fafc; font-size: 12px; }
    .toolbar { position: sticky; top: 0; z-index: 50; background: #0f172a; color: #fff; padding: 12px 18px; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; box-shadow: 0 10px 25px rgba(15,23,42,0.18); }
    .toolbar button { background: #4f46e5; color: #fff; border: none; padding: 9px 16px; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 12px; }
    .toolbar button:hover { background: #4338ca; }
    .sheet { max-width: 1050px; margin: 0 auto; background: #fff; padding: 28px; border-radius: 14px; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
    h1 { margin: 0 0 4px 0; font-size: 20px; text-transform: uppercase; letter-spacing: 0.04em; }
    h2 { margin: 22px 0 8px 0; font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em; color: #312e81; border-bottom: 2px solid #e2e8f0; padding-bottom: 4px; }
    .meta { color: #64748b; font-size: 11px; margin-bottom: 16px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 18px; }
    .kpi { background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; }
    .kpi .lbl { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .kpi .val { font-size: 17px; font-weight: 800; margin-top: 3px; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 11px; }
    th { background: #f1f5f9; text-align: left; padding: 7px 8px; font-size: 10px; text-transform: uppercase; color: #475569; border-bottom: 1px solid #cbd5e1; }
    td { padding: 7px 8px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .green { color: #059669; }
    .sub { font-size: 10px; color: #64748b; }
    .badge { display: inline-block; padding: 2px 6px; border-radius: 6px; font-size: 9px; font-weight: 700; background: #e0e7ff; color: #3730a3; }
    .badge.b2b { background: #dbeafe; color: #1e40af; }
    .badge.b2c { background: #dcfce7; color: #166534; }
    .editable-box { border: 1.5px dashed #818cf8; background: #eef2ff; border-radius: 10px; padding: 12px; min-height: 75px; margin-top: 8px; outline: none; line-height: 1.5; }
    .editable-hint { font-size: 10px; color: #4f46e5; font-weight: 700; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .sheet { box-shadow: none; padding: 0; max-width: 100%; }
      .editable-box { border: 1px solid #cbd5e1; background: #f8fafc; }
      .editable-hint { display: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div>
      <strong>Vista Previa Editable para PDF — Análisis de Mercado Q1-Q4</strong>
      <div style="font-size:11px;opacity:0.8">Puedes hacer clic en cualquier texto o en las notas de abajo para editar antes de guardar el PDF.</div>
    </div>
    <button onclick="window.print()">🖨️ Guardar como PDF / Imprimir</button>
  </div>
  <div class="sheet">
    <h1 contenteditable="true">Informe de Análisis de Mercado &amp; Proceso CRM (${yearTitle})</h1>
    <div class="meta">Generado el ${new Date().toLocaleDateString('es-CL')} • Desglose Trimestral Q1 - Q2 - Q3 - Q4</div>

    <div class="kpis">
      <div class="kpi"><div class="lbl">Cotizaciones / Ventas</div><div class="val">${data.totals.totalQuotes} / ${data.totals.confirmedSales} (${data.totals.conversionRate}%)</div></div>
      <div class="kpi"><div class="lbl">Ventas Confirmadas</div><div class="val">${fmt(data.totals.confirmedAmount)}</div></div>
      <div class="kpi"><div class="lbl">Clientes B2B vs B2C</div><div class="val">${data.totals.b2bCount} B2B • ${data.totals.b2cCount} B2C</div></div>
      <div class="kpi"><div class="lbl">Participación B2B</div><div class="val">${data.totals.confirmedAmount > 0 ? Math.round((data.totals.b2bAmount / data.totals.confirmedAmount) * 100) : 0}% de ingresos</div></div>
    </div>

    <h2>1. Evolución por Trimestre y Temporada (Q1 - Q4)</h2>
    <table>
      <thead>
        <tr>
          <th>Trimestre / Temporada</th>
          <th class="num">Cotiz.</th>
          <th class="num">Cerradas</th>
          <th class="num">Cierre %</th>
          <th class="num">Cotizado</th>
          <th class="num">Vendido</th>
          <th class="num">Margen Est.</th>
          <th class="num">Ticket Prom.</th>
          <th>Producto Estrella</th>
        </tr>
      </thead>
      <tbody>${qRowsHtml}</tbody>
    </table>

    <h2>2. Movimiento de Productos por Temporada (Top 20)</h2>
    <table>
      <thead>
        <tr>
          <th>Producto</th>
          <th class="num">Cotiz.</th>
          <th class="num">Vend.</th>
          <th class="num">Q1</th>
          <th class="num">Q2</th>
          <th class="num">Q3</th>
          <th class="num">Q4</th>
          <th class="num">Total ($)</th>
          <th>Temporada Pico</th>
        </tr>
      </thead>
      <tbody>${topProdsHtml || '<tr><td colspan="9">Sin datos de productos en este período.</td></tr>'}</tbody>
    </table>

    <h2>3. Perfil y Clase de Clientes (Top 20)</h2>
    <table>
      <thead>
        <tr>
          <th>Cliente / Empresa</th>
          <th>Clase</th>
          <th>Perfil / Ticket</th>
          <th>Ubicación</th>
          <th class="num">Cot / Comp</th>
          <th class="num">Total ($)</th>
          <th>Productos Principales</th>
        </tr>
      </thead>
      <tbody>${topClientsHtml || '<tr><td colspan="7">Sin datos de clientes en este período.</td></tr>'}</tbody>
    </table>

    <h2>4. Conclusiones y Decisiones de Mercado <span class="editable-hint">(Haz clic para editar antes de imprimir/PDF)</span></h2>
    <div class="editable-box" contenteditable="true">
      • Temporada más fuerte observada:<br>
      • Productos a potenciar o importar para el próximo trimestre:<br>
      • Segmento de clientes más rentable (B2B / B2C / Zona):
    </div>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
};
