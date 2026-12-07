import * as XLSX from 'xlsx';
import { collection, getDocs, query, where, Timestamp } from 'firebase/firestore';
import { db, auth } from './firebase';

const COLLECTIONS_TO_EXPORT = [
  { name: 'presupuestos', sheet: 'Cotizaciones' },
  { name: 'clientes', sheet: 'Clientes' },
  { name: 'catalog', sheet: 'Catalogo' },
  { name: 'expenses', sheet: 'Gastos' },
  { name: 'purchases', sheet: 'Compras' },
  { name: 'importaciones', sheet: 'Importaciones' },
  { name: 'cashTransactions', sheet: 'Caja' },
  { name: 'creditLines', sheet: 'Creditos' },
  { name: 'mermas', sheet: 'Mermas' },
  { name: 'promoters', sheet: 'Promotores' },
];

const MAX_CELL_LENGTH = 32000;

function sanitizeText(text: string): string {
  if (text.startsWith('data:image/') || text.startsWith('data:application/')) {
    return '[Imagen/Archivo base64 omitido]';
  }
  if (text.length > MAX_CELL_LENGTH) {
    return text.slice(0, MAX_CELL_LENGTH) + '... [truncado]';
  }
  return text;
}

function formatValue(val: any): any {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return sanitizeText(val);
  if (val instanceof Timestamp) {
    return val.toDate().toISOString().replace('T', ' ').slice(0, 19);
  }
  if (typeof val === 'object' && typeof val.toDate === 'function') {
    return val.toDate().toISOString().replace('T', ' ').slice(0, 19);
  }
  if (typeof val === 'object' && 'seconds' in val && typeof val.seconds === 'number') {
    return new Date(val.seconds * 1000).toISOString().replace('T', ' ').slice(0, 19);
  }
  if (val instanceof Date) {
    return val.toISOString().replace('T', ' ').slice(0, 19);
  }
  if (Array.isArray(val) || typeof val === 'object') {
    try {
      return sanitizeText(JSON.stringify(val));
    } catch {
      return sanitizeText(String(val));
    }
  }
  return val;
}

function flattenDoc(id: string, data: Record<string, any>): Record<string, any> {
  const flat: Record<string, any> = { docId: id };
  for (const [key, value] of Object.entries(data)) {
    if (key === 'signature' && typeof value === 'string' && value.length > 100) {
      flat[key] = '[Firma digital]';
      continue;
    }
    if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Timestamp) && !(value instanceof Date) && !('seconds' in value)) {
      for (const [subKey, subVal] of Object.entries(value)) {
        flat[`${key}_${subKey}`] = formatValue(subVal);
      }
    } else {
      flat[key] = formatValue(value);
    }
  }
  return flat;
}

export async function exportAllCrmDataToExcel(): Promise<{ totalRecords: number; fileName: string }> {
  if (!auth.currentUser) {
    throw new Error('Debes iniciar sesión para exportar los datos.');
  }

  const effectiveUid = localStorage.getItem('impersonatedUserId') || auth.currentUser.uid;
  const wb = XLSX.utils.book_new();
  let totalRecords = 0;
  const summaryRows: Array<{ Coleccion: string; Hoja: string; Registros: number }> = [];
  const quoteDetailRows: Array<Record<string, any>> = [];

  for (const col of COLLECTIONS_TO_EXPORT) {
    try {
      const q = query(collection(db, col.name), where('ownerId', '==', effectiveUid));
      const snap = await getDocs(q);

      const rows: Record<string, any>[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        rows.push(flattenDoc(docSnap.id, data));

        if (col.name === 'presupuestos' && Array.isArray(data.items)) {
          const clientName = data.clientName || data.clientInfo?.company || data.clientInfo?.name || '';
          const quoteDate = formatValue(data.createdAt || data.date);
          data.items.forEach((item: any, idx: number) => {
            quoteDetailRows.push({
              cotizacionId: docSnap.id,
              quoteRefId: data.id || docSnap.id,
              fecha: quoteDate,
              estado: data.status || 'draft',
              cliente: clientName,
              itemIndex: idx + 1,
              producto: item.name || item.description || '',
              cantidad: item.quantity ?? 0,
              precioUnitario: item.unitPrice ?? 0,
              costoUnitario: item.unitCost ?? 0,
              subtotal: (item.quantity ?? 0) * (item.unitPrice ?? 0),
            });
          });
        }
      });

      totalRecords += rows.length;
      summaryRows.push({ Coleccion: col.name, Hoja: col.sheet, Registros: rows.length });

      const ws = rows.length > 0
        ? XLSX.utils.json_to_sheet(rows)
        : XLSX.utils.json_to_sheet([{ Mensaje: `Sin registros en ${col.name}` }]);

      XLSX.utils.book_append_sheet(wb, ws, col.sheet.slice(0, 31));
    } catch (err) {
      console.warn(`No se pudo exportar la colección ${col.name}:`, err);
      summaryRows.push({ Coleccion: col.name, Hoja: col.sheet, Registros: 0 });
    }
  }

  if (quoteDetailRows.length > 0) {
    const wsDetail = XLSX.utils.json_to_sheet(quoteDetailRows);
    XLSX.utils.book_append_sheet(wb, wsDetail, 'Cotizaciones_Items');
  }

  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen');

  const today = new Date().toISOString().slice(0, 10);
  const fileName = `CRM_Respaldo_Completo_${today}.xlsx`;
  XLSX.writeFile(wb, fileName);

  return { totalRecords, fileName };
}
