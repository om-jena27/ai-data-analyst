import { ChatMessage, DatasetAnalysis, DynamicChartData } from './types';
import { parseNumericValue, parseDateValue, isMissingValue } from './dataProcessor';

/**
 * Smart Client-Side NLP Data Query Engine
 * Accurately calculates aggregations, top metrics, and builds dynamic charts from natural language questions
 */
export function queryDatasetLocally(userQuery: string, dataset: DatasetAnalysis): { text: string; proof: string; chart?: DynamicChartData; table?: { headers: string[]; rows: any[][] } } {
  const queryLower = userQuery.toLowerCase();
  const { data, columns, rowCount } = dataset;

  const nonIdNumericCols = columns.filter(c => c.type === 'numeric' && !c.isIdColumn);
  const allNumericCols = columns.filter(c => c.type === 'numeric');
  const numericCols = nonIdNumericCols.length > 0 ? nonIdNumericCols : allNumericCols;

  const catCols = columns.filter(c => (c.type === 'categorical' || c.type === 'text') && !c.isIdColumn);
  const dateCol = columns.find(c => c.type === 'datetime');

  // Helper to find column mentioned in query
  // Whole-word / whole-phrase match (so "average" does not match an "Age" column),
  // longest column name first so "Revenue Total" beats "Revenue".
  const findMentionedCol = (cols: typeof columns) => {
    const norm = (t: string) => ' ' + t.toLowerCase().replace(/[_-]+/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ') + ' ';
    const q = norm(queryLower);
    return [...cols].sort((a, b) => b.name.length - a.name.length)
      .find(c => q.includes(norm(c.name)));
  };

  const mentionedNumCol = findMentionedCol(numericCols) || numericCols[0];
  // Only group by a category the user actually asked about ("by region", "per category", named column)
  const explicitCatCol = findMentionedCol(catCols);
  const wantsBreakdown = /\b(by|per|breakdown|group|each)\b/.test(queryLower);
  const mentionedCatCol = explicitCatCol || (wantsBreakdown ? catCols[0] : undefined);

  // Calculation proof helpers: exact rows used / missing excluded, computed locally.
  const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });
  const numericUse = (colName: string) => {
    let used = 0;
    data.forEach(r => { if (parseNumericValue(r[colName]) !== null) used++; });
    return { used, excluded: rowCount - used };
  };

  // 1. Total / Sum Queries ("total revenue", "sum of profit", "how much total")
  if (queryLower.includes('total') || queryLower.includes('sum') || queryLower.includes('overall')) {
    const numCol = findMentionedCol(numericCols) || numericCols.find(c => c.sum !== undefined) || numericCols[0];
    if (numCol && numCol.sum !== undefined) {
      const formattedSum = numCol.sum.toLocaleString(undefined, { maximumFractionDigits: 2 });
      
      // If category also mentioned, group by category
      if (mentionedCatCol && numCol) {
        const grouped: Record<string, number> = {};
        data.forEach(row => {
          const val = parseNumericValue(row[numCol.name]);
          if (val === null) return; // missing excluded, not 0
          const key = isMissingValue(row[mentionedCatCol.name]) ? 'Unknown' : String(row[mentionedCatCol.name]).trim();
          grouped[key] = (grouped[key] || 0) + val;
        });

        const chartData = Object.entries(grouped)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10)
          .map(([name, value]) => ({
            [mentionedCatCol.name]: name,
            [numCol.name]: Number(value.toFixed(2))
          }));

        const use = numericUse(numCol.name);
        return {
          proof: `Proof: Total ${numCol.name} = sum of ${use.used.toLocaleString()} non-missing values = ${formattedSum}. Rows used: ${use.used.toLocaleString()} of ${rowCount.toLocaleString()}; missing/non-numeric excluded: ${use.excluded.toLocaleString()}. Grouped by ${mentionedCatCol.name}; group totals add up to the same total.`,
          text: `The total **${numCol.name}** across all ${rowCount.toLocaleString()} records is **${formattedSum}**.\n\nHere is the breakdown by **${mentionedCatCol.name}**:`,
          chart: {
            type: 'bar',
            title: `Total ${numCol.name} by ${mentionedCatCol.name}`,
            xAxisKey: mentionedCatCol.name,
            yAxisKey: numCol.name,
            data: chartData
          },
          table: {
            headers: [mentionedCatCol.name, `Total ${numCol.name}`],
            rows: chartData.map(d => [d[mentionedCatCol.name], d[numCol.name].toLocaleString()])
          }
        };
      }

      const use = numericUse(numCol.name);
      return {
        proof: `Proof: Total ${numCol.name} = sum of ${use.used.toLocaleString()} non-missing values = ${formattedSum}. Rows used: ${use.used.toLocaleString()} of ${rowCount.toLocaleString()}; missing/non-numeric excluded: ${use.excluded.toLocaleString()}.`,
        text: `The overall **${numCol.name}** calculated across ${rowCount.toLocaleString()} records is **${formattedSum}** (Mean: ${numCol.mean}, Min: ${numCol.min}, Max: ${numCol.max}).`
      };
    }
  }

  // 2. Average / Mean Queries ("average salary", "mean profit", "avg rating")
  if (queryLower.includes('average') || queryLower.includes('avg') || queryLower.includes('mean')) {
    const numCol = findMentionedCol(numericCols) || numericCols[0];
    if (numCol && numCol.mean !== undefined) {
      if (mentionedCatCol) {
        const groupedSums: Record<string, number> = {};
        const groupedCounts: Record<string, number> = {};
        data.forEach(row => {
          const val = parseNumericValue(row[numCol.name]);
          if (val === null) return; // missing must not dilute the average
          const key = isMissingValue(row[mentionedCatCol.name]) ? 'Unknown' : String(row[mentionedCatCol.name]).trim();
          groupedSums[key] = (groupedSums[key] || 0) + val;
          groupedCounts[key] = (groupedCounts[key] || 0) + 1;
        });

        const chartData = Object.keys(groupedSums)
          .map(key => ({
            [mentionedCatCol.name]: key,
            [`Avg_${numCol.name}`]: Number((groupedSums[key] / groupedCounts[key]).toFixed(2))
          }))
          .sort((a, b) => (b[`Avg_${numCol.name}`] as number) - (a[`Avg_${numCol.name}`] as number))
          .slice(0, 10);

        const use = numericUse(numCol.name);
        return {
          proof: `Proof: Average ${numCol.name} = sum ${fmt(numCol.sum ?? 0)} / ${use.used.toLocaleString()} non-missing rows = ${numCol.mean}. Missing/non-numeric excluded: ${use.excluded.toLocaleString()} of ${rowCount.toLocaleString()} rows. Each group average = group sum / group non-missing rows.`,
          text: `The overall average **${numCol.name}** is **${numCol.mean}**.\n\nBelow is the average **${numCol.name}** broken down by **${mentionedCatCol.name}**:`,
          chart: {
            type: 'bar',
            title: `Average ${numCol.name} by ${mentionedCatCol.name}`,
            xAxisKey: mentionedCatCol.name,
            yAxisKey: `Avg_${numCol.name}`,
            data: chartData
          }
        };
      }

      const use = numericUse(numCol.name);
      return {
        proof: `Proof: Average ${numCol.name} = sum ${fmt(numCol.sum ?? 0)} / ${use.used.toLocaleString()} non-missing rows = ${numCol.mean}. Missing/non-numeric excluded: ${use.excluded.toLocaleString()} of ${rowCount.toLocaleString()} rows.`,
        text: `The average **${numCol.name}** is **${numCol.mean}** (Median: ${numCol.median}).`
      };
    }
  }

  // 3. Highest / Top / Ranking Queries ("top 5", "highest revenue", "best performing")
  if (queryLower.includes('top') || queryLower.includes('highest') || queryLower.includes('best') || queryLower.includes('max')) {
    const numCol = findMentionedCol(numericCols) || numericCols[0];
    const catCol = findMentionedCol(catCols) || catCols[0] || columns[0];

    if (numCol) {
      const sortedRows = data
        .map(r => ({ r, v: parseNumericValue(r[numCol.name]) }))
        .filter((x): x is { r: Record<string, any>; v: number } => x.v !== null)
        .sort((a, b) => b.v - a.v)
        .slice(0, 5);

      const chartData = sortedRows.map(({ r, v }) => ({
        [catCol.name]: isMissingValue(r[catCol.name]) ? 'N/A' : String(r[catCol.name]),
        [numCol.name]: v
      }));

      const use = numericUse(numCol.name);
      return {
        proof: `Proof: Sorted ${use.used.toLocaleString()} non-missing ${numCol.name} values in descending order and took the first ${sortedRows.length}. Missing/non-numeric excluded: ${use.excluded.toLocaleString()} of ${rowCount.toLocaleString()} rows.`,
        text: `Here are the **Top 5 records** ordered by **${numCol.name}**:`,
        chart: {
          type: 'bar',
          title: `Top 5 Records by ${numCol.name}`,
          xAxisKey: catCol.name,
          yAxisKey: numCol.name,
          data: chartData
        },
        table: {
          headers: [catCol.name, numCol.name],
          rows: sortedRows.map(({ r, v }) => [r[catCol.name], v])
        }
      };
    }
  }

  // 4. Trend / Time-Series Queries ("trend", "over time", "monthly", "by date")
  if ((queryLower.includes('trend') || queryLower.includes('time') || queryLower.includes('date') || queryLower.includes('month')) && (dateCol || catCols[0]) && numericCols[0]) {
    const tCol = dateCol || catCols[0];
    const numCol = mentionedNumCol || numericCols[0];

    // Aggregate by period and sort chronologically (never raw first-30 rows)
    const byPeriod = new Map<string, { t: number; total: number }>();
    const monthly = queryLower.includes('month');
    data.forEach(r => {
      const val = parseNumericValue(r[numCol.name]);
      if (val === null) return;
      const ts = parseDateValue(r[tCol.name], true);
      if (ts !== null) {
        const d = new Date(ts);
        const key = monthly || !dateCol ? d.toISOString().slice(0, 7) : d.toISOString().slice(0, 10);
        const cur = byPeriod.get(key) || { t: ts, total: 0 };
        cur.total += val; byPeriod.set(key, cur);
      } else if (!dateCol && !isMissingValue(r[tCol.name])) {
        const key = String(r[tCol.name]).trim();
        const cur = byPeriod.get(key) || { t: 0, total: 0 };
        cur.total += val; byPeriod.set(key, cur);
      }
    });
    // If daily periods are too many to read, roll up to months
    let entries = [...byPeriod.entries()].sort((x, y) => x[1].t - y[1].t || x[0].localeCompare(y[0]));
    if (dateCol && !monthly && entries.length > 60) {
      const byMonth = new Map<string, { t: number; total: number }>();
      entries.forEach(([k, v]) => {
        const mk = k.slice(0, 7);
        const cur = byMonth.get(mk) || { t: v.t, total: 0 };
        cur.total += v.total; byMonth.set(mk, cur);
      });
      entries = [...byMonth.entries()].sort((x, y) => x[0].localeCompare(y[0]));
    }
    const sortedData = entries.map(([k, v]) => ({
      [tCol.name]: k,
      [numCol.name]: Number(v.total.toFixed(2))
    }));

    const use = numericUse(numCol.name);
    return {
      proof: `Proof: Each period total = sum of non-missing ${numCol.name} in that period, sorted chronologically (${sortedData.length} periods). Rows with a numeric value: ${use.used.toLocaleString()} of ${rowCount.toLocaleString()}; missing/non-numeric excluded: ${use.excluded.toLocaleString()}.`,
      text: `Total **${numCol.name}** per period over **${tCol.name}** (chronological, missing values excluded):`,
      chart: {
        type: 'line',
        title: `Total ${numCol.name} over ${tCol.name}`,
        xAxisKey: tCol.name,
        yAxisKey: numCol.name,
        data: sortedData
      }
    };
  }

  // 5. Distribution / Proportion Queries ("pie chart", "distribution", "breakdown", "percentage")
  if (queryLower.includes('distribution') || queryLower.includes('pie') || queryLower.includes('breakdown') || queryLower.includes('share')) {
    const catCol = mentionedCatCol || catCols[0];
    if (catCol && catCol.topCategories) {
      const shown = catCol.topCategories.reduce((acc, c) => acc + c.count, 0);
      const otherCount = Math.max(0, (rowCount - catCol.nullCount) - shown);
      const chartData = catCol.topCategories.map(c => ({
        name: c.value,
        value: c.count
      }));
      if (otherCount > 0) chartData.push({ name: 'Other', value: otherCount });

      return {
        proof: `Proof: Share % = category count / ${(rowCount - catCol.nullCount).toLocaleString()} non-missing rows x 100. Missing excluded: ${catCol.nullCount.toLocaleString()} of ${rowCount.toLocaleString()} rows.${otherCount > 0 ? ` Categories beyond the top ${catCol.topCategories.length} are combined as Other (${otherCount.toLocaleString()} rows) so shares sum to 100%.` : ''}`,
        text: `Distribution of records across **${catCol.name}**:`,
        chart: {
          type: 'pie',
          title: `${catCol.name} Distribution`,
          xAxisKey: 'name',
          yAxisKey: 'value',
          data: chartData
        },
        table: {
          headers: [catCol.name, 'Count', 'Share %'],
          rows: catCol.topCategories.map(c => [c.value, c.count, `${c.percentage}%`])
        }
      };
    }
  }

  // 6. Generic Summary Fallback
  const colOverview = columns.map(c => {
    const isIdStr = c.isIdColumn ? ' (Key / ID)' : '';
    const statsStr = c.mean !== undefined && !c.isIdColumn ? `, mean=${c.mean}` : '';
    return `- **${c.name}** (${c.type}${isIdStr}): ${c.nullCount} missing, ${c.uniqueCount} unique values${statsStr}`;
  }).join('\n');

  const metricName = numericCols[0]?.name || 'Quantity';
  const categoryName = catCols[0]?.name || 'Category';

  const totalMissing = columns.reduce((acc, c) => acc + c.nullCount, 0);
  return {
    proof: `Proof: Counts computed over all ${rowCount.toLocaleString()} rows and ${columns.length} columns. Missing cells: ${totalMissing.toLocaleString()} of ${(rowCount * columns.length).toLocaleString()} total cells; column means use non-missing values only.`,
    text: `Based on your dataset **${dataset.fileName}** (${rowCount.toLocaleString()} rows, ${columns.length} columns):\n\n${colOverview}\n\n*Tip: Try asking specific questions like "What is the total ${metricName}?", "Show average ${metricName} by ${categoryName}", or "Show top 5 records by ${metricName}".*`
  };
}

/**
 * Main AI Query Handler (tries API route, falls back gracefully to Local NLP Engine)
 */
export async function askAiAnalyst(
  userQuery: string,
  dataset: DatasetAnalysis,
  apiKey?: string,
  provider?: string,
  model?: string
): Promise<ChatMessage> {
  const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const localComputed = queryDatasetLocally(userQuery, dataset);
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: userQuery,
        datasetSummary: {
          fileName: dataset.fileName,
          rowCount: dataset.rowCount,
          columnCount: dataset.columnCount,
          columns: dataset.columns,
          sampleData: dataset.data.slice(0, 10),
          localComputedAnswer: localComputed.text,
          localComputedChart: localComputed.chart || null
        },
        apiKey: apiKey || undefined,
        provider: provider || 'auto',
        model: model || undefined
      })
    });

    const json = await response.json().catch(() => ({}));

    if (response.ok && json.text) {
      const providerSuffix = json.providerUsed ? `\n\n*(Powered by ${json.providerUsed})*` : '';
      return {
        id: `msg-${Date.now()}`,
        sender: 'ai',
        text: json.text + providerSuffix,
        timestamp,
        chart: json.chart,
        table: json.table || localComputed.table,
        sqlQuery: json.sqlQuery,
        proof: localComputed.proof
      };
    }

    // If API key was provided but request returned an error, alert user
    if (apiKey && json.error) {
      const localResult = localComputed;
      return {
        id: `msg-${Date.now()}`,
        sender: 'ai',
        text: `⚠️ **AI API Error**: ${json.error}\n\n*Falling back to built-in local NLP Data Engine:*\n\n${localResult.text}`,
        timestamp,
        chart: localResult.chart,
        table: localResult.table,
        proof: localResult.proof
      };
    }
  } catch (e: any) {
    console.warn('API Route failed, falling back to local NLP engine:', e);
  }

  // Fallback to client-side smart engine
  const localResult = localComputed;
  return {
    id: `msg-${Date.now()}`,
    sender: 'ai',
    text: localResult.text,
    timestamp,
    chart: localResult.chart,
    table: localResult.table,
    proof: localResult.proof
  };
}
