import Papa from 'papaparse';
import {
  ColumnSummary,
  ColumnType,
  DatasetAnalysis,
  DatasetInsight,
  DataCleaningOptions,
  CleaningAuditSummary,
  CorrelationCell,
  CorrelationMatrix,
  DataQualityReport
} from './types';

/**
 * Format bytes into human readable string
 */
export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/** Missing markers commonly found in CSV/Excel exports. */
export function isMissingValue(v: any): boolean {
  if (v === null || v === undefined) return true;
  if (typeof v === 'number') return isNaN(v);
  if (typeof v === 'string') {
    const t = v.trim();
    return t === '' || /^(na|n\/a|null|none|nan|-|--|\?|missing)$/i.test(t);
  }
  return false;
}

/**
 * Parse a numeric cell exactly as displayed: "₹1,20,000", "$1,200.50",
 * "(500)" (accounting negative), "12%" (face value 12), "1.2k".
 * Returns null for missing/non-numeric instead of Number('')===0 traps.
 */
export function parseNumericValue(v: any): number | null {
  if (isMissingValue(v) || typeof v === 'boolean' || v instanceof Date) return null;
  if (typeof v === 'number') return isFinite(v) ? v : null;
  if (typeof v !== 'string') return null;
  let t = v.trim().replace(/\s+/g, '');
  let sign = 1;
  if (/^\(.*\)$/.test(t)) { sign = -1; t = t.slice(1, -1); }
  t = t.replace(/^[₹$€£¥]/, '').replace(/%$/, '').replace(/,/g, '');
  const suffix = t.match(/^([+-]?(?:\d+\.?\d*|\.\d+))([kKmMbB])$/);
  if (suffix) {
    const mult = { k: 1e3, m: 1e6, b: 1e9 }[suffix[2].toLowerCase() as 'k'|'m'|'b'];
    return sign * parseFloat(suffix[1]) * mult;
  }
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(t)) return null;
  const n = Number(t);
  return isFinite(n) ? sign * n : null;
}

/** Parse a date cell; returns epoch ms or null. Avoids Date.parse guessing on plain words/numbers. */
export function parseDateValue(v: any, isDateName = false): number | null {
  if (isMissingValue(v)) return null;
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v.getTime();
  if (typeof v === 'number') {
    // Excel serial dates (only trusted when the column name says date/time)
    if (isDateName && v > 20000 && v < 80000) return Math.round((v - 25569) * 86400000);
    return null;
  }
  if (typeof v !== 'string') return null;
  const t = v.trim();
  const iso = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (iso) {
    const d = new Date(Date.UTC(+iso[1], +iso[2] - 1, +iso[3], +(iso[4] || 0), +(iso[5] || 0), +(iso[6] || 0)));
    return isNaN(d.getTime()) ? null : d.getTime();
  }
  // dd/mm/yyyy or dd-mm-yyyy (day-first, common in Indian exports); swap only if day part > 12 is impossible the other way
  const dmy = t.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    let day = +dmy[1], month = +dmy[2];
    if (month > 12 && day <= 12) { const tmp = day; day = month; month = tmp; }
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const d = new Date(Date.UTC(+dmy[3], month - 1, day));
    return isNaN(d.getTime()) ? null : d.getTime();
  }
  if (/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(t) && /\d/.test(t)) {
    const parsed = Date.parse(t);
    return isNaN(parsed) ? null : parsed;
  }
  return null;
}

function inferColumnType(name: string, numericCount: number, dateCount: number, validCount: number, uniqueCount: number): ColumnType {
  if (validCount === 0) return 'text';
  const isDateName = /(^|_|\s)(date|time|created|updated|shipped|delivery|timestamp)($|_|\s)/i.test(name.trim());
  if (dateCount / validCount > 0.85 && (isDateName || numericCount / validCount <= 0.85)) return 'datetime';
  if (isDateName && dateCount / validCount > 0.5) return 'datetime';
  if (numericCount / validCount > 0.85) return 'numeric';
  if (uniqueCount <= 50 || uniqueCount / validCount < 0.2) return 'categorical';
  return 'text';
}

/**
 * Compute detailed column metrics using single-pass iteration
 */
function computeColumnSummary(name: string, data: Record<string, any>[], totalRows: number): ColumnSummary {
  let nullCount = 0;
  let sum = 0;
  const numericValues: number[] = [];
  const freqMap = new Map<string, number>();
  const sampleValues: any[] = [];
  const isDateName = /(^|_|\s)(date|time|created|updated|shipped|delivery|timestamp)($|_|\s)/i.test(name.trim());
  let dateCount = 0;

  for (let i = 0; i < data.length; i++) {
    const v = data[i]?.[name];
    if (isMissingValue(v)) { nullCount++; continue; }
    if (sampleValues.length < 5 && !sampleValues.includes(v)) sampleValues.push(v);
    const num = parseNumericValue(v);
    if (num !== null) { numericValues.push(num); sum += num; }
    if (parseDateValue(v, isDateName) !== null) dateCount++;
    const key = v instanceof Date ? v.toISOString() : String(v).trim();
    freqMap.set(key, (freqMap.get(key) || 0) + 1);
  }

  const validCount = totalRows - nullCount;
  const nullPercentage = totalRows ? Number(((nullCount / totalRows) * 100).toFixed(1)) : 0;
  const uniqueCount = freqMap.size; // exact, never estimated
  const colType = inferColumnType(name, numericValues.length, dateCount, validCount, uniqueCount);
  const isIdName = /(^|_|\s)(id|uuid|guid|sku|ref|index)($|_|\s)|(_id|Id)$/.test(name.trim());
  const isIdCol = isIdName || (validCount > 50 && uniqueCount >= validCount * 0.98 && colType === 'numeric');

  const summary: ColumnSummary = { name, type: colType, nullCount, nullPercentage, uniqueCount, isIdColumn: isIdCol, sampleValues };

  if (colType === 'numeric' && numericValues.length > 0) {
    const sorted = [...numericValues].sort((x, y) => x - y);
    summary.min = sorted[0];
    summary.max = sorted[sorted.length - 1];
    if (!isIdCol) {
      const mean = sum / numericValues.length;
      const q = (p: number) => {
        const idx = (sorted.length - 1) * p;
        const lo = Math.floor(idx), hi = Math.ceil(idx);
        return lo === hi ? sorted[lo] : sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
      };
      const q1 = q(0.25), q3 = q(0.75), iqr = q3 - q1;
      summary.sum = Number(sum.toFixed(2));
      summary.mean = Number(mean.toFixed(2));
      summary.median = Number(q(0.5).toFixed(2)); // exact median over all rows
      summary.q1 = Number(q1.toFixed(2));
      summary.q3 = Number(q3.toFixed(2));
      summary.stdDev = Number(Math.sqrt(numericValues.reduce((acc, x) => acc + (x - mean) ** 2, 0) / numericValues.length).toFixed(2));
      summary.outlierCount = iqr === 0 ? 0 : sorted.filter(x => x < q1 - 1.5 * iqr || x > q3 + 1.5 * iqr).length;
    }
  } else if ((colType === 'categorical' || colType === 'text') && validCount > 0) {
    summary.topCategories = [...freqMap.entries()]
      .sort((x, y) => y[1] - x[1])
      .slice(0, 5)
      .map(([value, count]) => ({ value, count, percentage: Number(((count / validCount) * 100).toFixed(1)) }));
  }
  return summary;
}

/**
 * Generate AI Insights automatically based on column stats
 */
function generateDatasetInsights(columns: ColumnSummary[], totalRows: number, data: Record<string, any>[]): DatasetInsight[] {
  const insights: DatasetInsight[] = [];
  let insightId = 1;

  // 1. Missing Data Check
  const highNullCols = columns.filter(c => c.nullPercentage > 15);
  if (highNullCols.length > 0) {
    insights.push({
      id: `ins-${insightId++}`,
      title: 'Missing Data Detected',
      description: `Columns (${highNullCols.map(c => c.name).join(', ')}) contain over 15% missing entries. Data cleaning or imputation recommended.`,
      type: 'quality',
      importance: 'high'
    });
  }

  // 2. High Dominant Category Check
  columns.forEach(col => {
    if (col.topCategories && col.topCategories.length > 0) {
      const top = col.topCategories[0];
      if (top.percentage >= 65 && totalRows > 10) {
        insights.push({
          id: `ins-${insightId++}`,
          title: `Dominant Pattern in ${col.name}`,
          description: `"${top.value}" accounts for ${top.percentage}% of all records in ${col.name}.`,
          type: 'distribution',
          importance: 'medium'
        });
      }
    }
  });

  // 3. Numeric Extreme Variance & Outliers
  const numericCols = columns.filter(c => c.type === 'numeric' && c.min !== undefined && c.max !== undefined && c.mean !== undefined);
  numericCols.forEach(col => {
    if (col.outlierCount && col.outlierCount > 0) {
      insights.push({
        id: `ins-${insightId++}`,
        title: `Outliers Detected in ${col.name}`,
        description: `${col.outlierCount} value(s) in ${col.name} lie outside 1.5×IQR (Q1=${col.q1}, Q3=${col.q3}, median=${col.median}). Check them before trusting the mean (${col.mean}).`,
        type: 'anomaly',
        importance: 'high'
      });
    }
  });

  // 4. Time series detection
  const dateCol = columns.find(c => c.type === 'datetime');
  const numCol = numericCols[0];
  if (dateCol && numCol) {
    insights.push({
      id: `ins-${insightId++}`,
      title: 'Temporal Trend Ready',
      description: `Dataset contains time-series column (${dateCol.name}) paired with metric (${numCol.name}), enabling trend forecasting and period analysis.`,
      type: 'trend',
      importance: 'info'
    });
  }

  // 5. Strongest actual Pearson correlation (computed, not assumed)
  if (numericCols.length >= 2 && data.length > 5) {
    const matrix = computeCorrelationMatrix(columns, data);
    const strongest = matrix.cells
      .filter(c => c.colA < c.colB)
      .sort((x, y) => Math.abs(y.coefficient) - Math.abs(x.coefficient))[0];
    if (strongest && Math.abs(strongest.coefficient) >= 0.5) {
      insights.push({
        id: `ins-${insightId++}`,
        title: `${strongest.coefficient > 0 ? 'Positive' : 'Negative'} Correlation: ${strongest.colA} vs ${strongest.colB}`,
        description: `Pearson r = ${strongest.coefficient} between ${strongest.colA} and ${strongest.colB} (paired non-missing rows only). Correlation is not causation.`,
        type: 'correlation',
        importance: 'medium'
      });
    }
  }

  return insights;
}

/**
 * Calculate dataset quality score (0 to 100)
 */
function calculateQualityScore(columns: ColumnSummary[], totalRows: number): number {
  if (totalRows === 0 || columns.length === 0) return 0;
  const avgNullPct = columns.reduce((acc, c) => acc + c.nullPercentage, 0) / columns.length;
  const rawScore = 100 - avgNullPct * 1.5;
  return Math.max(0, Math.min(100, Math.round(rawScore)));
}

/** Exact duplicate-row key (type-tagged, missing normalised). Shared by cleaning + quality report. */
export function duplicateRowKey(row: Record<string, any>): string {
  return JSON.stringify(Object.keys(row).sort().map(k => [k, isMissingValue(row[k]) ? null : typeof row[k] + ':' + String(row[k]).trim()]));
}

export function countDuplicateRows(data: Record<string, any>[]): number {
  const seen = new Set<string>();
  let duplicates = 0;
  data.forEach(row => {
    const key = duplicateRowKey(row);
    if (seen.has(key)) duplicates++;
    else seen.add(key);
  });
  return duplicates;
}

/**
 * Data quality report card data. Score formula is unchanged from
 * calculateQualityScore (100 - avg missing % x 1.5, clamped 0-100);
 * duplicates and IQR outliers are reported separately alongside it.
 */
export function buildDataQualityReport(analysis: DatasetAnalysis): DataQualityReport {
  const { columns, rowCount, columnCount, qualityScore, data } = analysis;
  const totalMissingCells = columns.reduce((acc, c) => acc + c.nullCount, 0);
  const totalCells = rowCount * columnCount;
  const avgMissingPercentage = columnCount
    ? Number((columns.reduce((acc, c) => acc + c.nullPercentage, 0) / columnCount).toFixed(1))
    : 0;
  const duplicateRows = countDuplicateRows(data);
  const totalOutliers = columns.reduce((acc, c) => acc + (c.outlierCount || 0), 0);
  return {
    score: qualityScore,
    scoreExplanation: `Score = 100 - (average missing ${avgMissingPercentage}% per column x 1.5), clamped to 0-100. Duplicate rows and IQR outliers are counted below separately and do not change this score.`,
    rowCount,
    columnCount,
    totalMissingCells,
    totalCells,
    avgMissingPercentage,
    duplicateRows,
    duplicatePercentage: rowCount ? Number(((duplicateRows / rowCount) * 100).toFixed(1)) : 0,
    totalOutliers,
    columns: columns.map(c => ({
      name: c.name,
      type: c.type,
      missingCount: c.nullCount,
      missingPercentage: c.nullPercentage,
      validCount: rowCount - c.nullCount,
      uniqueCount: c.uniqueCount,
      outlierCount: c.outlierCount || 0,
      status: c.nullPercentage > 15 ? 'poor' : c.nullPercentage > 0 || (c.outlierCount || 0) > 0 ? 'warning' : 'good'
    }))
  };
}

/**
 * Process Raw Array of Objects into DatasetAnalysis with memory-safe sampling
 */
export function analyzeDataArray(data: Record<string, any>[], fileName: string, fileSizeStr: string): DatasetAnalysis {
  if (!data || data.length === 0) {
    throw new Error('File contains no valid rows or empty data.');
  }

  // Drop rows that are entirely missing (blank CSV lines etc.) so counts are real
  data = data.filter(row => row && typeof row === 'object' && Object.values(row).some(v => !isMissingValue(v)));
  if (data.length === 0) throw new Error('File contains no valid rows or empty data.');
  const totalRows = data.length;

  const colNamesSet = new Set<string>();
  for (let i = 0; i < totalRows; i++) {
    Object.keys(data[i]).forEach(k => { if (k && k !== '__parsed_extra') colNamesSet.add(k); });
  }
  const colNames = Array.from(colNamesSet);

  const columns: ColumnSummary[] = colNames.map(colName => {
    return computeColumnSummary(colName, data, totalRows);
  });

  const insights = generateDatasetInsights(columns, totalRows, data);
  const qualityScore = calculateQualityScore(columns, totalRows);

  return {
    fileName,
    fileSize: fileSizeStr,
    rowCount: totalRows,
    columnCount: columns.length,
    columns,
    data,
    insights,
    qualityScore
  };
}

/**
 * Parse uploaded file (CSV, Excel, JSON)
 */
export async function parseUploadedFile(file: File): Promise<DatasetAnalysis> {
  const fileName = file.name;
  const fileSizeStr = formatBytes(file.size);
  const extension = fileName.split('.').pop()?.toLowerCase();

  if (extension === 'csv' || extension === 'txt') {
    const text = await file.text();
    return new Promise((resolve, reject) => {
      Papa.parse(text, {
        header: true,
        skipEmptyLines: 'greedy',
        transformHeader: (h: string) => h.trim(),
        complete: (results) => {
          try {
            const parsed = analyzeDataArray(results.data as Record<string, any>[], fileName, fileSizeStr);
            resolve(parsed);
          } catch (err: any) {
            reject(err);
          }
        },
        error: (err: any) => {
          reject(new Error(`CSV Parse Error: ${err.message}`));
        }
      });
    });
  } else if (extension === 'xlsx' || extension === 'xls') {
    const XLSX = await import('xlsx');
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array', cellDates: true });
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: null }) as Record<string, any>[];
    return analyzeDataArray(jsonData, fileName, fileSizeStr);
  } else if (extension === 'json') {
    const text = await file.text();
    let jsonData = JSON.parse(text);
    if (!Array.isArray(jsonData)) {
      if (typeof jsonData === 'object' && jsonData !== null) {
        // try to find first array property
        const arrayKey = Object.keys(jsonData).find(k => Array.isArray(jsonData[k]));
        if (arrayKey) {
          jsonData = jsonData[arrayKey];
        } else {
          jsonData = [jsonData];
        }
      }
    }
    return analyzeDataArray(jsonData, fileName, fileSizeStr);
  } else {
    throw new Error(`Unsupported file format .${extension}. Please upload CSV, Excel (.xlsx/.xls), or JSON.`);
  }
}

/**
 * Execute User Data Cleaning Transformations
 */
export function executeDataCleaning(
  analysis: DatasetAnalysis,
  options: DataCleaningOptions
): { cleanedAnalysis: DatasetAnalysis; audit: CleaningAuditSummary } {
  const originalRowCount = analysis.rowCount;
  const qualityScoreBefore = analysis.qualityScore;

  let rows: Record<string, any>[] = analysis.data.map(r => ({ ...r }));
  let columns = [...analysis.columns];
  let duplicatesRemoved = 0;
  let missingValuesImputed = 0;
  let columnsDropped: string[] = [];
  let outliersRemoved = 0;

  // 1. Trim Whitespace
  if (options.trimWhitespace) {
    rows = rows.map(row => {
      const cleanedRow: Record<string, any> = {};
      Object.entries(row).forEach(([k, v]) => {
        if (typeof v === 'string') {
          cleanedRow[k] = v.trim().replace(/\s+/g, ' ');
        } else {
          cleanedRow[k] = v;
        }
      });
      return cleanedRow;
    });
  }

  // 2. Drop High-Null Columns (>40% missing)
  if (options.dropHighNullColumns) {
    const highNullCols = columns.filter(c => c.nullPercentage > 40).map(c => c.name);
    if (highNullCols.length > 0) {
      columnsDropped = highNullCols;
      rows = rows.map(row => {
        const cleanedRow = { ...row };
        highNullCols.forEach(colName => delete cleanedRow[colName]);
        return cleanedRow;
      });
    }
  }

  // 3. Impute Missing Values (Mean for numeric, Mode/Unknown for text)
  if (options.imputeMissingValues) {
    const colSummaryMap = new Map(columns.map(c => [c.name, c]));
    rows = rows.map(row => {
      const cleanedRow = { ...row };
      Object.keys(cleanedRow).forEach(colName => {
        const val = cleanedRow[colName];
        const isNull = isMissingValue(val);

        if (isNull) {
          const colInfo = colSummaryMap.get(colName);
          if (colInfo?.type === 'numeric' && colInfo.median !== undefined) {
            cleanedRow[colName] = colInfo.median; // median resists outliers, unlike mean
            missingValuesImputed++;
          } else if (colInfo?.topCategories && colInfo.topCategories.length > 0) {
            cleanedRow[colName] = colInfo.topCategories[0].value;
            missingValuesImputed++;
          } else if (colInfo?.type !== 'datetime') {
            cleanedRow[colName] = 'Unknown';
            missingValuesImputed++;
          } // datetime: leave missing rather than inventing a date
        }
      });
      return cleanedRow;
    });
  }

  // 4. Remove Duplicate Rows
  if (options.removeDuplicates) {
    const seen = new Set<string>();
    const deduplicatedRows: Record<string, any>[] = [];

    rows.forEach(row => {
      const rowKey = duplicateRowKey(row);
      if (!seen.has(rowKey)) {
        seen.add(rowKey);
        deduplicatedRows.push(row);
      } else {
        duplicatesRemoved++;
      }
    });

    rows = deduplicatedRows;
  }

  // 5. Remove Extreme Outliers (IQR rule, robust to skew; missing values are kept, not treated as 0)
  if (options.removeOutliers) {
    const numericCols = columns.filter(c => c.type === 'numeric' && !c.isIdColumn && c.q1 !== undefined && c.q3 !== undefined);
    if (numericCols.length > 0) {
      const initialCount = rows.length;
      rows = rows.filter(row => numericCols.every(col => {
        const val = parseNumericValue(row[col.name]);
        if (val === null) return true;
        const iqr = col.q3! - col.q1!;
        if (iqr === 0) return true;
        return val >= col.q1! - 1.5 * iqr && val <= col.q3! + 1.5 * iqr;
      }));
      outliersRemoved = initialCount - rows.length;
    }
  }

  const cleanedAnalysis = analyzeDataArray(rows, `Cleaned_${analysis.fileName}`, analysis.fileSize);

  const audit: CleaningAuditSummary = {
    originalRowCount,
    cleanedRowCount: cleanedAnalysis.rowCount,
    duplicatesRemoved,
    missingValuesImputed,
    columnsDropped,
    outliersRemoved,
    qualityScoreBefore,
    qualityScoreAfter: cleanedAnalysis.qualityScore
  };

  return { cleanedAnalysis, audit };
}

/**
 * Compute Pearson Correlation Matrix for numeric attributes
 */
export function computeCorrelationMatrix(columns: ColumnSummary[], data: Record<string, any>[]): CorrelationMatrix {
  const numericCols = columns.filter(c => c.type === 'numeric' && !c.isIdColumn).map(c => c.name);

  if (numericCols.length < 2) {
    return { columns: [], cells: [] };
  }

  const colsToUse = numericCols.slice(0, 6); // Limit to top 6 numeric columns for clean grid
  const cells: CorrelationCell[] = [];

  for (let i = 0; i < colsToUse.length; i++) {
    for (let j = 0; j < colsToUse.length; j++) {
      const colA = colsToUse[i];
      const colB = colsToUse[j];

      if (i === j) {
        cells.push({ colA, colB, coefficient: 1.0 });
        continue;
      }

      // Collect valid numeric pairs
      const pairs: [number, number][] = [];
      data.forEach(r => {
        const valA = parseNumericValue(r[colA]);
        const valB = parseNumericValue(r[colB]);
        if (valA !== null && valB !== null) pairs.push([valA, valB]); // missing is excluded, never 0
      });

      if (pairs.length < 3) {
        cells.push({ colA, colB, coefficient: 0 });
        continue;
      }

      const meanA = pairs.reduce((acc, p) => acc + p[0], 0) / pairs.length;
      const meanB = pairs.reduce((acc, p) => acc + p[1], 0) / pairs.length;

      let num = 0;
      let denA = 0;
      let denB = 0;

      pairs.forEach(([x, y]) => {
        const diffA = x - meanA;
        const diffB = y - meanB;
        num += diffA * diffB;
        denA += diffA * diffA;
        denB += diffB * diffB;
      });

      const den = Math.sqrt(denA * denB);
      const r = den === 0 ? 0 : Number(Math.max(-1, Math.min(1, num / den)).toFixed(3));
      cells.push({ colA, colB, coefficient: r });
    }
  }

  return { columns: colsToUse, cells };
}

/**
 * Export data array to CSV file download
 */
export function exportToCsv(data: Record<string, any>[], fileName: string) {
  const csvStr = Papa.unparse(data);
  const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', fileName.replace(/\.[^/.]+$/, '') + '.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Parse raw CSV or JSON text retrieved from remote URL or Google Sheets
 */
export function parseCsvOrJsonString(rawText: string, fileName: string, fileSizeStr?: string): Promise<DatasetAnalysis> {
  const size = fileSizeStr || formatBytes(new Blob([rawText]).size);
  const trimmed = rawText.trim();

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      let jsonData = JSON.parse(trimmed);
      if (!Array.isArray(jsonData)) {
        if (typeof jsonData === 'object' && jsonData !== null) {
          const arrayKey = Object.keys(jsonData).find(k => Array.isArray(jsonData[k]));
          jsonData = arrayKey ? jsonData[arrayKey] : [jsonData];
        }
      }
      return Promise.resolve(analyzeDataArray(jsonData, fileName, size));
    } catch (e) {
      // Fallback to CSV parse if not valid JSON
    }
  }

  return new Promise((resolve, reject) => {
    Papa.parse(rawText, {
      header: true,
      skipEmptyLines: 'greedy',
      dynamicTyping: true,
      complete: (results) => {
        try {
          if (!results.data || results.data.length === 0) {
            return reject(new Error('Parsed dataset is empty or contained no valid records.'));
          }
          const analysis = analyzeDataArray(results.data as Record<string, any>[], fileName, size);
          resolve(analysis);
        } catch (err) {
          reject(err);
        }
      },
      error: (err: any) => {
        reject(new Error(`CSV Parse Error: ${err.message}`));
      }
    });
  });
}
