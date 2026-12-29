export type ColumnType = 'numeric' | 'categorical' | 'datetime' | 'text';

export interface CategoryFrequency {
  value: string;
  count: number;
  percentage: number;
}

export interface ColumnSummary {
  name: string;
  type: ColumnType;
  nullCount: number;
  nullPercentage: number;
  uniqueCount: number;
  isIdColumn?: boolean;
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  sum?: number;
  q1?: number;
  q3?: number;
  stdDev?: number;
  outlierCount?: number;
  sampleValues: (string | number)[];
  topCategories?: CategoryFrequency[];
}

export interface DatasetInsight {
  id: string;
  title: string;
  description: string;
  type: 'trend' | 'anomaly' | 'correlation' | 'distribution' | 'quality';
  importance: 'high' | 'medium' | 'info';
}

export interface DatasetAnalysis {
  fileName: string;
  fileSize: string;
  rowCount: number;
  columnCount: number;
  columns: ColumnSummary[];
  data: Record<string, any>[];
  insights: DatasetInsight[];
  qualityScore: number;
}

export interface DynamicChartData {
  type: 'bar' | 'line' | 'area' | 'pie' | 'scatter' | 'radar' | 'composed';
  title: string;
  description?: string;
  xAxisKey: string;
  yAxisKey: string | string[];
  data: Record<string, any>[];
  colors?: string[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  chart?: DynamicChartData;
  table?: {
    headers: string[];
    rows: any[][];
  };
  sqlQuery?: string;
  /** Locally computed calculation proof: formula, rows used, missing excluded. */
  proof?: string;
}

export interface ColumnQuality {
  name: string;
  type: ColumnType;
  missingCount: number;
  missingPercentage: number;
  validCount: number;
  uniqueCount: number;
  outlierCount: number;
  status: 'good' | 'warning' | 'poor';
}

export interface DataQualityReport {
  score: number;
  scoreExplanation: string;
  rowCount: number;
  columnCount: number;
  totalMissingCells: number;
  totalCells: number;
  avgMissingPercentage: number;
  duplicateRows: number;
  duplicatePercentage: number;
  totalOutliers: number;
  columns: ColumnQuality[];
}

export interface DataCleaningOptions {
  removeDuplicates: boolean;
  imputeMissingValues: boolean;
  dropHighNullColumns: boolean;
  trimWhitespace: boolean;
  removeOutliers: boolean;
}

export interface CleaningAuditSummary {
  originalRowCount: number;
  cleanedRowCount: number;
  duplicatesRemoved: number;
  missingValuesImputed: number;
  columnsDropped: string[];
  outliersRemoved: number;
  qualityScoreBefore: number;
  qualityScoreAfter: number;
}

export interface CorrelationCell {
  colA: string;
  colB: string;
  coefficient: number; // -1.0 to +1.0
}

export interface CorrelationMatrix {
  columns: string[];
  cells: CorrelationCell[];
}

export interface DataFilterState {
  categoryFilter?: string;
  categoryValue?: string;
  searchTerm?: string;
}

export type AppTab = 'dashboard' | 'table' | 'chat' | 'insights' | 'vision' | 'classifier';

export interface ExtractedImageMetric {
  label: string;
  value: string | number;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
}

export interface ImageAnalysisResult {
  imageId: string;
  fileName: string;
  fileSize: string;
  imageUrl: string;
  imageType: 'chart' | 'table' | 'infographic' | 'receipt' | 'diagram' | 'general';
  summary: string;
  keyInsights: string[];
  metrics: ExtractedImageMetric[];
  extractedTable?: {
    headers: string[];
    rows: (string | number)[][];
    dataObjects: Record<string, any>[];
  };
  chart?: DynamicChartData;
  detectedVisuals?: {
    dimensions?: string;
    aspectRatio?: string;
    colorPalette?: string[];
    format?: string;
  };
  providerUsed?: string;
}

export interface ClassificationPrediction {
  label: string;
  confidence: number; // percentage (e.g. 94.5)
  category?: string;
  description?: string;
}

export interface ImageClassificationResult {
  id: string;
  fileName: string;
  fileSize: string;
  imageUrl: string;
  timestamp: string;
  domain: string;
  primaryCategory: string;
  primarySubcategory: string;
  confidenceScore: number;
  topPredictions: ClassificationPrediction[];
  tags: string[];
  visualCharacteristics: {
    dimensions: string;
    aspectRatio: string;
    brightness: 'Dark' | 'Balanced' | 'Vibrant' | 'High Brightness';
    contrast: 'Soft' | 'Standard' | 'High Dynamic Range';
    dominantColors: string[];
    complexity: 'Minimalist' | 'Moderate' | 'Intricate';
    edgeDensity?: number;
  };
  explanation: string;
  potentialUseCases: string[];
  recommendedActions: string[];
  providerUsed: string;
}
