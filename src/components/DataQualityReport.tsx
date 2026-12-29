'use client';

import React, { useMemo, useState } from 'react';
import { useData } from '@/context/DataContext';
import { GlassCard } from './GlassCard';
import { buildDataQualityReport, executeDataCleaning, exportToCsv } from '@/lib/dataProcessor';
import { CleaningAuditSummary, DataCleaningOptions } from '@/lib/types';
import { ShieldCheck, Download, Printer, Sparkles, AlertTriangle, CheckCircle2 } from 'lucide-react';

const RECOMMENDED_CLEANING: DataCleaningOptions = {
  removeDuplicates: true,
  imputeMissingValues: true,
  dropHighNullColumns: false,
  trimWhitespace: true,
  removeOutliers: false
};

export const DataQualityReport: React.FC = () => {
  const { currentDataset, filteredDataset, applyDataCleaning } = useData();
  const [lastAudit, setLastAudit] = useState<CleaningAuditSummary | null>(null);
  const [lastAction, setLastAction] = useState<string>('');

  const ds = filteredDataset || currentDataset;
  const report = useMemo(() => (ds ? buildDataQualityReport(ds) : null), [ds]);
  if (!ds || !report || !currentDataset) return null;

  const isFiltered = filteredDataset !== null && currentDataset !== null && filteredDataset.rowCount !== currentDataset.rowCount;

  const handleApplyCleaning = () => {
    const audit = applyDataCleaning(RECOMMENDED_CLEANING);
    if (audit) {
      setLastAudit(audit);
      setLastAction('Recommended cleaning applied to the dataset');
    }
  };

  const handleDownloadCleaned = () => {
    // Clean a copy with the recommended options; the on-screen dataset is not changed.
    const { cleanedAnalysis, audit } = executeDataCleaning(currentDataset, RECOMMENDED_CLEANING);
    exportToCsv(cleanedAnalysis.data, cleanedAnalysis.fileName);
    setLastAudit(audit);
    setLastAction('Cleaned CSV downloaded (on-screen data unchanged)');
  };

  const statusStyle = (status: 'good' | 'warning' | 'poor') =>
    status === 'poor'
      ? 'text-rose-600 dark:text-rose-400'
      : status === 'warning'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-emerald-600 dark:text-emerald-400';

  return (
    <GlassCard className="p-6 space-y-4">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Data Quality Report</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Score <b>{report.score}/100</b>. {report.scoreExplanation}
              {isFiltered ? ' Showing the currently filtered rows.' : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 print:hidden">
          <button
            onClick={handleApplyCleaning}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 transition"
            title="Remove duplicates, fill missing values (median / top category), trim whitespace"
          >
            <Sparkles className="w-4 h-4" />
            Apply recommended cleaning
          </button>
          <button
            onClick={handleDownloadCleaned}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl text-slate-950 bg-gradient-to-r from-cyan-400 to-teal-300 hover:from-cyan-300 hover:to-teal-200 transition"
            title="Download a cleaned copy as CSV"
          >
            <Download className="w-4 h-4" />
            Download cleaned CSV
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition"
            title="Print this dashboard / save as PDF"
          >
            <Printer className="w-4 h-4" />
            Print / PDF report
          </button>
        </div>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
          <p className="font-semibold text-slate-500 dark:text-slate-400">Missing cells</p>
          <p className="text-base font-bold text-slate-900 dark:text-white">
            {report.totalMissingCells.toLocaleString()} <span className="text-xs font-medium text-slate-500">/ {report.totalCells.toLocaleString()} ({report.avgMissingPercentage}% avg per column)</span>
          </p>
        </div>
        <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
          <p className="font-semibold text-slate-500 dark:text-slate-400">Duplicate rows</p>
          <p className="text-base font-bold text-slate-900 dark:text-white">
            {report.duplicateRows.toLocaleString()} <span className="text-xs font-medium text-slate-500">({report.duplicatePercentage}% of {report.rowCount.toLocaleString()} rows)</span>
          </p>
        </div>
        <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
          <p className="font-semibold text-slate-500 dark:text-slate-400">Outliers (1.5×IQR)</p>
          <p className="text-base font-bold text-slate-900 dark:text-white">{report.totalOutliers.toLocaleString()}</p>
        </div>
        <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
          <p className="font-semibold text-slate-500 dark:text-slate-400">Rows × Columns</p>
          <p className="text-base font-bold text-slate-900 dark:text-white">{report.rowCount.toLocaleString()} × {report.columnCount}</p>
        </div>
      </div>

      {lastAudit && (
        <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <b>{lastAction}:</b> rows {lastAudit.originalRowCount.toLocaleString()} → {lastAudit.cleanedRowCount.toLocaleString()},
          duplicates removed {lastAudit.duplicatesRemoved.toLocaleString()},
          missing filled {lastAudit.missingValuesImputed.toLocaleString()},
          outliers removed {lastAudit.outliersRemoved.toLocaleString()},
          quality {lastAudit.qualityScoreBefore}/100 → {lastAudit.qualityScoreAfter}/100.
        </div>
      )}

      {/* Per-column table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 uppercase font-semibold">
            <tr>
              <th className="p-2.5">Column</th>
              <th className="p-2.5">Type</th>
              <th className="p-2.5">Missing</th>
              <th className="p-2.5">Valid rows</th>
              <th className="p-2.5">Unique</th>
              <th className="p-2.5">Outliers (IQR)</th>
              <th className="p-2.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {report.columns.map(col => (
              <tr key={col.name} className="border-t border-slate-200/60 dark:border-slate-800/60 text-slate-700 dark:text-slate-300">
                <td className="p-2.5 font-semibold text-slate-900 dark:text-white">{col.name}</td>
                <td className="p-2.5 capitalize">{col.type}</td>
                <td className="p-2.5">{col.missingCount.toLocaleString()} ({col.missingPercentage}%)</td>
                <td className="p-2.5">{col.validCount.toLocaleString()}</td>
                <td className="p-2.5">{col.uniqueCount.toLocaleString()}</td>
                <td className="p-2.5">{col.type === 'numeric' ? col.outlierCount.toLocaleString() : '—'}</td>
                <td className={`p-2.5 font-semibold ${statusStyle(col.status)}`}>
                  <span className="inline-flex items-center gap-1">
                    {col.status === 'good' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                    {col.status === 'good' ? 'Good' : col.status === 'warning' ? 'Check' : 'Poor'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
        Recommended cleaning removes exact duplicate rows, fills missing numeric values with the column median and missing
        categories with the most frequent value, and trims whitespace. It does not drop columns or remove outliers —
        use Clean Data for those options.
      </p>
    </GlassCard>
  );
};
