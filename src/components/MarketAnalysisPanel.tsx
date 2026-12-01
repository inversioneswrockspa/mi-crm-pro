import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  TrendingUp,
  Users,
  Package,
  Calendar,
  Filter
} from 'lucide-react';
import {
  buildMarketAnalysisData,
  exportMarketAnalysisExcel,
  openMarketAnalysisPdfReport
} from '../lib/marketAnalysis';

interface MarketAnalysisPanelProps {
  previousQuotes: any[];
  clients?: any[];
  isConfirmedStatus: (status: any, signature: any) => boolean;
  compact?: boolean;
}

export const MarketAnalysisPanel: React.FC<MarketAnalysisPanelProps> = ({
  previousQuotes = [],
  clients = [],
  isConfirmedStatus,
  compact = false
}) => {
  const [selectedYear, setSelectedYear] = useState<number | 'all'>('all');
  const [activeView, setActiveView] = useState<'quarters' | 'products' | 'clients'>('quarters');

  const analysis = useMemo(
    () => buildMarketAnalysisData(previousQuotes, clients, isConfirmedStatus, selectedYear),
    [previousQuotes, clients, isConfirmedStatus, selectedYear]
  );

  const fmt = (n: number) =>
    '$' + Math.round(n || 0).toLocaleString('es-CL');

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 md:p-6 space-y-5">
      {/* Header + Export Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 text-[10px] font-black uppercase tracking-widest mb-1">
            <TrendingUp size={14} /> Inteligencia de Mercado & Estacionalidad
          </div>
          <h3 className="text-sm md:text-base font-black text-slate-900 uppercase tracking-tight">
            Análisis CRM Q1 · Q2 · Q3 · Q4 (Productos, Temporadas y Clientes)
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Descarga tu base editable en Excel con fórmulas activas o genera un informe PDF editable para analizar qué se vende en cada temporada y qué tipo de cliente compra.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
            <Filter size={13} className="text-slate-400" />
            <select
              value={selectedYear === 'all' ? 'all' : String(selectedYear)}
              onChange={(e) =>
                setSelectedYear(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              className="bg-transparent text-xs font-bold text-slate-700 outline-none"
            >
              <option value="all">Todos los años</option>
              {analysis.availableYears.map((y) => (
                <option key={y} value={y}>
                  Año {y}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => exportMarketAnalysisExcel(analysis)}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-2 shadow-sm transition-all active:scale-95"
          >
            <FileSpreadsheet size={15} /> Exportar Excel Editable (.xlsx)
          </button>

          <button
            onClick={() => openMarketAnalysisPdfReport(analysis)}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-2 shadow-sm transition-all active:scale-95"
          >
            <FileText size={15} /> PDF Editable / Imprimir
          </button>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
          <button
            onClick={() => setActiveView('quarters')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all ${
              activeView === 'quarters'
                ? 'bg-white text-indigo-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Calendar size={12} /> Trimestres Q1–Q4
          </button>
          <button
            onClick={() => setActiveView('products')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all ${
              activeView === 'products'
                ? 'bg-white text-indigo-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Package size={12} /> Productos x Temporada ({analysis.productSeasonality.length})
          </button>
          <button
            onClick={() => setActiveView('clients')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all ${
              activeView === 'clients'
                ? 'bg-white text-indigo-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users size={12} /> Clases de Clientes ({analysis.clientSegments.length})
          </button>
        </div>

        <div className="flex items-center gap-3 text-[10px] font-bold text-slate-500">
          <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-lg border border-blue-100">
            B2B Empresas: {analysis.totals.b2bCount} ({fmt(analysis.totals.b2bAmount)})
          </span>
          <span className="bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg border border-emerald-100">
            B2C Personas: {analysis.totals.b2cCount} ({fmt(analysis.totals.b2cAmount)})
          </span>
        </div>
      </div>

      {/* View 1: Quarters Q1-Q4 */}
      {activeView === 'quarters' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {analysis.quarterlySummary.map((q) => (
            <div
              key={q.quarter}
              className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 hover:border-indigo-200 transition-all flex flex-col justify-between space-y-3"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-lg">
                    {q.label}
                  </span>
                  <span className="text-[10px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-lg">
                    {q.conversionRate}% cierre
                  </span>
                </div>
                <p className="text-[10px] font-bold text-slate-500 uppercase mt-1.5">
                  {q.season}
                </p>
              </div>

              <div className="space-y-1.5 bg-white p-3 rounded-xl border border-slate-100">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-500 font-medium">Vendido:</span>
                  <span className="font-mono font-black text-emerald-600">{fmt(q.confirmedAmount)}</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-500 font-medium">Cotizado:</span>
                  <span className="font-mono font-bold text-slate-700">{fmt(q.quotedAmount)}</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-500 font-medium">Operaciones:</span>
                  <span className="font-bold text-slate-800">
                    {q.confirmedSales} / {q.totalQuotes}
                  </span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-500 font-medium">Ticket Prom.:</span>
                  <span className="font-mono font-bold text-indigo-600">{fmt(q.avgTicket)}</span>
                </div>
              </div>

              <div className="text-[10px] pt-1 border-t border-slate-200/70 space-y-1">
                <div className="text-slate-500">
                  <strong className="text-slate-700">Estrella:</strong>{' '}
                  <span className="line-clamp-1">{q.topProduct}</span>
                </div>
                <div className="text-slate-500">
                  <strong className="text-slate-700">Mix Cliente:</strong> {q.b2bSharePct}% B2B /{' '}
                  {100 - q.b2bSharePct}% B2C
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* View 2: Products by Quarter */}
      {activeView === 'products' && (
        <div className="overflow-x-auto">
          {analysis.productSeasonality.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 italic bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No hay productos registrados en cotizaciones para este período.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-600 text-[10px] font-black uppercase tracking-wider">
                  <th className="p-3 rounded-l-xl">Producto</th>
                  <th className="p-3 text-right">Cotiz.</th>
                  <th className="p-3 text-right">Q1</th>
                  <th className="p-3 text-right">Q2</th>
                  <th className="p-3 text-right">Q3</th>
                  <th className="p-3 text-right">Q4</th>
                  <th className="p-3 text-right">Total ($)</th>
                  <th className="p-3 rounded-r-xl">Temporada Pico</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analysis.productSeasonality.slice(0, compact ? 10 : 25).map((p, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="p-3 font-bold text-slate-800 max-w-[240px] truncate">
                      {p.productName}
                    </td>
                    <td className="p-3 text-right font-mono text-slate-500">{p.quotedQty} u.</td>
                    <td className="p-3 text-right font-mono">{p.q1Qty} u.</td>
                    <td className="p-3 text-right font-mono">{p.q2Qty} u.</td>
                    <td className="p-3 text-right font-mono">{p.q3Qty} u.</td>
                    <td className="p-3 text-right font-mono">{p.q4Qty} u.</td>
                    <td className="p-3 text-right font-mono font-black text-emerald-600">
                      {fmt(p.totalAmount)}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {p.peakQuarter}
                      </span>{' '}
                      <span className="text-[10px] text-slate-500">{p.peakSeason}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* View 3: Client Segmentation */}
      {activeView === 'clients' && (
        <div className="overflow-x-auto">
          {analysis.clientSegments.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 italic bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No hay clientes registrados en este período.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-600 text-[10px] font-black uppercase tracking-wider">
                  <th className="p-3 rounded-l-xl">Cliente / Empresa</th>
                  <th className="p-3">Clase</th>
                  <th className="p-3">Perfil / Frecuencia</th>
                  <th className="p-3">Ubicación</th>
                  <th className="p-3 text-right">Cierre</th>
                  <th className="p-3 text-right">Total Comprado</th>
                  <th className="p-3 rounded-r-xl">Qué Compra</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analysis.clientSegments.slice(0, compact ? 10 : 25).map((c) => (
                  <tr key={c.clientKey} className="hover:bg-slate-50">
                    <td className="p-3">
                      <div className="font-bold text-slate-900">{c.company}</div>
                      <div className="text-[10px] text-slate-400">
                        {c.displayName} {c.rut ? `• ${c.rut}` : ''}
                      </div>
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                          c.clientType.includes('B2B')
                            ? 'bg-blue-50 text-blue-700 border border-blue-100'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                        }`}
                      >
                        {c.clientType}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="font-bold text-slate-700 text-[11px]">{c.recurrence}</div>
                      <div className="text-[10px] text-slate-400">{c.ticketTier}</div>
                    </td>
                    <td className="p-3 text-slate-600 text-[11px]">{c.location}</td>
                    <td className="p-3 text-right font-mono">
                      {c.confirmedCount}/{c.totalQuotes} ({c.conversionRate}%)
                    </td>
                    <td className="p-3 text-right font-mono font-black text-emerald-600">
                      {fmt(c.totalConfirmedAmount)}
                    </td>
                    <td className="p-3 text-[11px] text-slate-600 max-w-[220px] truncate">
                      {c.topProducts}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};
