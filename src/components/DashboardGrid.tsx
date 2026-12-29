'use client';

import React, { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useData } from '@/context/DataContext';
import { DynamicChartData } from '@/lib/types';
import { parseNumericValue, parseDateValue, isMissingValue } from '@/lib/dataProcessor';
import { BarChart3, Filter, X, MousePointerClick } from 'lucide-react';

const DynamicChart = dynamic(
  () => import('./DynamicChart').then((mod) => mod.DynamicChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-[420px] rounded-2xl bg-slate-900/40 animate-pulse border border-slate-800 flex items-center justify-center text-slate-500 text-xs font-semibold">
        Loading Visualization...
      </div>
    ),
  }
);

export const DashboardGrid: React.FC = () => {
  const { currentDataset, filteredDataset, filters, setFilters, clearFilters } = useData();
  const ds = filteredDataset || currentDataset;

  const handlePointClick = (columnName: string, clickedValue: string) => {
    if (
      filters.categoryFilter === columnName &&
      filters.categoryValue?.toLowerCase() === clickedValue.toLowerCase()
    ) {
      clearFilters();
    } else {
      setFilters({
        categoryFilter: columnName,
        categoryValue: clickedValue
      });
    }
  };

  const charts = useMemo(() => {
    if (!ds) return [];

    const { columns, data } = ds;

    // Filter non-ID columns for meaningful metric calculations
    const nonIdNumericCols = columns.filter(c => c.type === 'numeric' && !c.isIdColumn);
    const allNumericCols = columns.filter(c => c.type === 'numeric');
    const numericCols = nonIdNumericCols.length > 0 ? nonIdNumericCols : allNumericCols;

    const catCols = columns.filter(c => (c.type === 'categorical' || c.type === 'text') && !c.isIdColumn);
    const dateCol = columns.find(c => c.type === 'datetime');
    const labelCol = catCols[0] || columns.find(c => c.type === 'text') || columns[0];

    const generatedCharts: DynamicChartData[] = [];

    // Chart 1: Bar Chart - Primary Metric by Primary Category
    if (catCols.length > 0 && numericCols.length > 0) {
      const catCol = catCols[0];
      const numCol = numericCols[0];

      const grouped: Record<string, number> = {};
      data.forEach(row => {
        const v = parseNumericValue(row[numCol.name]);
        if (v === null) return;
        const k = isMissingValue(row[catCol.name]) ? 'Unknown' : String(row[catCol.name]).trim();
        grouped[k] = (grouped[k] || 0) + v;
      });

      const chartData = Object.entries(grouped)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([name, value]) => ({
          [catCol.name]: name,
          [numCol.name]: Number(value.toFixed(2))
        }));

      generatedCharts.push({
        type: 'bar',
        title: `Total ${numCol.name} by ${catCol.name}`,
        description: `Sum of ${numCol.name} grouped by top ${catCol.name} categories.`,
        xAxisKey: catCol.name,
        yAxisKey: numCol.name,
        data: chartData
      });
    } else if (catCols.length > 0) {
      // Fallback: Category Frequency Count
      const catCol = catCols[0];
      const freqMap: Record<string, number> = {};
      data.forEach(row => {
        const k = String(row[catCol.name] || 'Unknown');
        freqMap[k] = (freqMap[k] || 0) + 1;
      });

      const chartData = Object.entries(freqMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([name, count]) => ({
          [catCol.name]: name,
          'Record Count': count
        }));

      generatedCharts.push({
        type: 'bar',
        title: `Record Volume by ${catCol.name}`,
        description: `Distribution of dataset entries across top ${catCol.name} values.`,
        xAxisKey: catCol.name,
        yAxisKey: 'Record Count',
        data: chartData
      });
    }

    // Chart 2: Area / Line Trend Chart - Metric Progression
    if (numericCols.length > 0) {
      const numCol = numericCols[0];
      const tCol = dateCol || catCols[0] || labelCol;

      const byPeriod = new Map<string, { t: number; total: number }>();
      data.forEach((row, idx) => {
        const v = parseNumericValue(row[numCol.name]);
        if (v === null) return;
        const ts = dateCol ? parseDateValue(row[tCol.name], true) : null;
        const key = ts !== null ? new Date(ts).toISOString().slice(0, 10)
          : isMissingValue(row[tCol.name]) ? `Row #${idx + 1}` : String(row[tCol.name]).trim();
        const cur = byPeriod.get(key) || { t: ts ?? idx, total: 0 };
        cur.total += v; byPeriod.set(key, cur);
      });
      let periodEntries = [...byPeriod.entries()].sort((a, b) => a[1].t - b[1].t);
      if (dateCol && periodEntries.length > 60) {
        const byMonth = new Map<string, { t: number; total: number }>();
        periodEntries.forEach(([k, v]) => {
          const mk = k.slice(0, 7);
          const cur = byMonth.get(mk) || { t: v.t, total: 0 };
          cur.total += v.total; byMonth.set(mk, cur);
        });
        periodEntries = [...byMonth.entries()].sort((a, b) => a[0].localeCompare(b[0]));
      }
      const chartData = periodEntries.map(([k, v]) => ({
        [tCol.name]: k,
        [numCol.name]: Number(v.total.toFixed(2))
      }));

      generatedCharts.push({
        type: dateCol ? 'line' : 'area',
        title: dateCol ? `Total ${numCol.name} over ${tCol.name}` : `${numCol.name} by ${tCol.name}`,
        description: `Summed ${numCol.name} per ${dateCol ? 'period, chronological' : 'category'}; missing values excluded.`,
        xAxisKey: tCol.name,
        yAxisKey: numCol.name,
        data: chartData
      });
    }

    // Chart 3: Pie / Doughnut Share Chart
    const firstCat = catCols[0];
    if (firstCat && firstCat.topCategories && firstCat.topCategories.length > 0) {
      const topCats = firstCat.topCategories;
      const shownCount = topCats.reduce((acc, c) => acc + c.count, 0);
      const otherCount = Math.max(0, (data.length - firstCat.nullCount) - shownCount);
      const chartData = topCats.map(c => ({
        name: c.value,
        count: c.count
      }));
      if (otherCount > 0) chartData.push({ name: 'Other', count: otherCount });

      generatedCharts.push({
        type: 'pie',
        title: `${firstCat.name} Distribution & Market Share`,
        description: `Proportional percentage breakdown of values in ${firstCat.name}.`,
        xAxisKey: 'name',
        yAxisKey: 'count',
        data: chartData
      });
    }

    // Chart 4: Scatter Correlation Plot (if 2 numeric columns exist or numeric vs index)
    if (numericCols.length >= 2) {
      const colX = numericCols[0];
      const colY = numericCols[1];

      const chartData = data
        .map(r => ({ r, x: parseNumericValue(r[colX.name]), y: parseNumericValue(r[colY.name]) }))
        .filter((d): d is { r: Record<string, any>; x: number; y: number } => d.x !== null && d.y !== null)
        .slice(0, 200)
        .map(({ r, x, y }) => ({
          [colX.name]: x,
          [colY.name]: y,
          name: isMissingValue(r[labelCol.name]) ? 'Record' : String(r[labelCol.name])
        }));

      generatedCharts.push({
        type: 'scatter',
        title: `Correlation Analysis: ${colX.name} vs ${colY.name}`,
        description: `Scatter relationship mapping ${colX.name} against ${colY.name}.`,
        xAxisKey: colX.name,
        yAxisKey: colY.name,
        data: chartData
      });
    } else if (catCols.length >= 2) {
      // Fallback Scatter/Distribution for Secondary Category
      const secondCat = catCols[1];
      const freqMap: Record<string, number> = {};
      data.forEach(r => {
        const k = String(r[secondCat.name] || 'N/A');
        freqMap[k] = (freqMap[k] || 0) + 1;
      });

      const chartData = Object.entries(freqMap).map(([name, count]) => ({
        name,
        count
      }));

      generatedCharts.push({
        type: 'pie',
        title: `${secondCat.name} Secondary Breakdown`,
        description: `Category distribution for ${secondCat.name}.`,
        xAxisKey: 'name',
        yAxisKey: 'count',
        data: chartData
      });
    }

    // Chart 5: Composed Overlay Chart (Dual Metrics or Metric + Avg)
    if (catCols.length > 0 && numericCols.length >= 2) {
      const catCol = catCols[0];
      const col1 = numericCols[0];
      const col2 = numericCols[1];

      const groupedDual: Record<string, { a: number; b: number }> = {};
      data.forEach(row => {
        const k = isMissingValue(row[catCol.name]) ? 'Unknown' : String(row[catCol.name]).trim();
        groupedDual[k] = groupedDual[k] || { a: 0, b: 0 };
        const va = parseNumericValue(row[col1.name]); if (va !== null) groupedDual[k].a += va;
        const vb = parseNumericValue(row[col2.name]); if (vb !== null) groupedDual[k].b += vb;
      });
      const chartData = Object.entries(groupedDual)
        .sort((x, y) => y[1].a - x[1].a).slice(0, 8)
        .map(([k, v]) => ({
          [catCol.name]: k,
          [col1.name]: Number(v.a.toFixed(2)),
          [col2.name]: Number(v.b.toFixed(2))
        }));

      generatedCharts.push({
        type: 'composed',
        title: `Dual-Metric Comparison (${col1.name} & ${col2.name})`,
        description: `Combined Bar & Line overlay comparing ${col1.name} and ${col2.name}.`,
        xAxisKey: catCol.name,
        yAxisKey: [col1.name, col2.name],
        data: chartData
      });
    }

    // Chart 6: Radar / Multi-Attribute Performance Matrix
    if (catCols.length > 0 && numericCols.length > 0) {
      const catCol = catCols[0];
      const numCol = numericCols[0];

      const groupedRadar: Record<string, number> = {};
      data.forEach(row => {
        const v = parseNumericValue(row[numCol.name]);
        if (v === null) return;
        const k = isMissingValue(row[catCol.name]) ? 'Unknown' : String(row[catCol.name]).trim();
        groupedRadar[k] = (groupedRadar[k] || 0) + v;
      });
      const chartData = Object.entries(groupedRadar)
        .sort((x, y) => y[1] - x[1]).slice(0, 6)
        .map(([k, v]) => ({
          [catCol.name]: k,
          [numCol.name]: Number(v.toFixed(2))
        }));

      generatedCharts.push({
        type: 'radar',
        title: `${numCol.name} Radar Performance Matrix`,
        description: `Multi-dimensional radar visualization across top categories.`,
        xAxisKey: catCol.name,
        yAxisKey: numCol.name,
        data: chartData
      });
    }

    // Chart 7: Leaderboard Ranking Bar Chart (Top 5 Records)
    if (numericCols.length > 0) {
      const numCol = numericCols[0];
      const nameCol = labelCol;

      const topRecords = data
        .map(r => ({ r, v: parseNumericValue(r[numCol.name]) }))
        .filter((d): d is { r: Record<string, any>; v: number } => d.v !== null)
        .sort((a, b) => b.v - a.v)
        .slice(0, 5)
        .map(({ r, v }) => ({
          [nameCol.name]: isMissingValue(r[nameCol.name]) ? 'Record' : String(r[nameCol.name]),
          [numCol.name]: v
        }));

      generatedCharts.push({
        type: 'bar',
        title: `Top 5 Highest Performing Records by ${numCol.name}`,
        description: `Leaderboard ranking of top entries sorted by ${numCol.name}.`,
        xAxisKey: nameCol.name,
        yAxisKey: numCol.name,
        data: topRecords
      });
    }

    // Chart 8: Statistical Profile & Metric Ranges Summary (8th Visualization to complete the 2x4 grid!)
    if (numericCols.length > 0) {
      const statData = numericCols.slice(0, 5).map(col => {
        const mean = col.mean !== undefined ? Math.round(col.mean) : 0;
        const max = col.max !== undefined ? col.max : 0;
        return {
          Metric: col.name,
          Average: mean,
          Maximum: max
        };
      });

      generatedCharts.push({
        type: 'composed',
        title: `Key Numerical Metrics Summary (Average vs Maximum)`,
        description: `Comparison of average vs max peak values across dataset attributes.`,
        xAxisKey: 'Metric',
        yAxisKey: ['Average', 'Maximum'],
        data: statData
      });
    } else {
      // Fallback 8th Chart: Overview Data Quality & Row Counts
      generatedCharts.push({
        type: 'bar',
        title: `Dataset Column Field Completeness`,
        description: `Total valid entries recorded per dataset attribute column.`,
        xAxisKey: 'Column',
        yAxisKey: 'ValidRows',
        data: columns.map(c => ({
          Column: c.name,
          ValidRows: data.length - c.nullCount
        }))
      });
    }

    return generatedCharts;
  }, [ds]);

  if (!ds) return null;

  return (
    <div className="space-y-6">
      {/* Active Cross-Filter Alert Banner */}
      {filters.categoryFilter && filters.categoryValue && (
        <div className="flex items-center justify-between p-3.5 px-5 rounded-2xl bg-gradient-to-r from-cyan-500/15 via-teal-500/10 to-transparent border border-cyan-500/30 text-cyan-700 dark:text-cyan-300 text-xs font-semibold backdrop-blur-md shadow-lg animate-in fade-in duration-200">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-600 dark:text-cyan-300">
              <Filter className="w-4 h-4" />
            </div>
            <span>
              Active Interactive Cross-Filter: <strong className="text-slate-900 dark:text-white font-bold">{filters.categoryFilter}</strong> = <span className="underline font-bold text-cyan-600 dark:text-cyan-400">"{filters.categoryValue}"</span>
            </span>
          </div>
          <button
            onClick={clearFilters}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-800 dark:text-cyan-200 font-bold transition shadow-sm"
          >
            <X className="w-4 h-4" /> Reset Interactive Filter
          </button>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 backdrop-blur-md shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Interactive Visual Dashboard Suite</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
              {charts.length} automated charts generated • <span className="text-cyan-600 dark:text-cyan-400 font-bold">Click any bar, slice, or data point</span> to dynamically filter all other charts
            </p>
          </div>
        </div>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border border-cyan-500/20 w-fit flex items-center gap-1.5">
          <MousePointerClick className="w-3.5 h-3.5" /> Interactive Cross-Filtering Ready
        </span>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {charts.map((chart, idx) => (
          <DynamicChart
            key={idx}
            chartData={chart}
            onPointClick={handlePointClick}
            selectedColumn={filters.categoryFilter}
            selectedValue={filters.categoryValue}
          />
        ))}
      </div>
    </div>
  );
};
