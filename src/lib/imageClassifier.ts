import { ImageClassificationResult, ClassificationPrediction } from './types';
import { formatBytes } from './dataProcessor';
import { fileToDataUrl } from './imageAnalyzer';

interface CanvasVisualMetrics {
  dimensions: string;
  aspectRatio: string;
  brightness: 'Dark' | 'Balanced' | 'Vibrant' | 'High Brightness';
  contrast: 'Soft' | 'Standard' | 'High Dynamic Range';
  dominantColors: string[];
  complexity: 'Minimalist' | 'Moderate' | 'Intricate';
  edgeDensity: number;
  averageLuminance: number;
  colorVariance: number;
  isGrayscale: boolean;
}

/**
 * Perform client-side canvas pixel analysis to extract visual features
 */
export function extractCanvasVisualMetrics(dataUrl: string): Promise<CanvasVisualMetrics> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve({
        dimensions: '1920 × 1080',
        aspectRatio: '16:9',
        brightness: 'Balanced',
        contrast: 'Standard',
        dominantColors: ['#06b6d4', '#3b82f6', '#10b981'],
        complexity: 'Moderate',
        edgeDensity: 0.28,
        averageLuminance: 128,
        colorVariance: 45,
        isGrayscale: false
      });
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      const dimensions = `${width} × ${height}`;

      // Simplified aspect ratio
      const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
      const divisor = gcd(width, height);
      const ratioX = Math.round(width / divisor);
      const ratioY = Math.round(height / divisor);
      const aspectRatio = ratioX < 25 && ratioY < 25 ? `${ratioX}:${ratioY}` : `${(width / height).toFixed(2)}:1`;

      const sampleSize = 80;
      const canvas = document.createElement('canvas');
      canvas.width = sampleSize;
      canvas.height = sampleSize;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        resolve({
          dimensions,
          aspectRatio,
          brightness: 'Balanced',
          contrast: 'Standard',
          dominantColors: ['#06b6d4', '#8b5cf6'],
          complexity: 'Moderate',
          edgeDensity: 0.25,
          averageLuminance: 128,
          colorVariance: 40,
          isGrayscale: false
        });
        return;
      }

      ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
      const imgData = ctx.getImageData(0, 0, sampleSize, sampleSize);
      const pixels = imgData.data;

      let totalLum = 0;
      const luminances: number[] = [];
      const colorCounts: Record<string, number> = {};
      let grayDiffSum = 0;

      for (let i = 0; i < pixels.length; i += 4) {
        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        luminances.push(lum);
        totalLum += lum;

        grayDiffSum += Math.abs(r - g) + Math.abs(g - b) + Math.abs(r - b);

        // Quantize colors for palette extraction
        const qr = Math.round(r / 32) * 32;
        const qg = Math.round(g / 32) * 32;
        const qb = Math.round(b / 32) * 32;
        if (!((qr > 240 && qg > 240 && qb > 240) || (qr < 20 && qg < 20 && qb < 20))) {
          const hex = `#${((1 << 24) + (qr << 16) + (qg << 8) + qb).toString(16).slice(1)}`;
          colorCounts[hex] = (colorCounts[hex] || 0) + 1;
        }
      }

      const pixelCount = luminances.length;
      const avgLum = totalLum / pixelCount;
      const isGrayscale = grayDiffSum / (pixelCount * 3) < 12;

      // Standard deviation of luminance for contrast
      let varianceSum = 0;
      for (const lum of luminances) {
        varianceSum += (lum - avgLum) ** 2;
      }
      const lumStdDev = Math.sqrt(varianceSum / pixelCount);

      // Edge density using 3x3 Sobel operator
      let edgeCount = 0;
      for (let y = 1; y < sampleSize - 1; y++) {
        for (let x = 1; x < sampleSize - 1; x++) {
          const getL = (ox: number, oy: number) => {
            const idx = ((y + oy) * sampleSize + (x + ox)) * 4;
            return 0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2];
          };
          const gx = -getL(-1, -1) + getL(1, -1) - 2 * getL(-1, 0) + 2 * getL(1, 0) - getL(-1, 1) + getL(1, 1);
          const gy = -getL(-1, -1) - 2 * getL(0, -1) - getL(1, -1) + getL(-1, 1) + 2 * getL(0, 1) + getL(1, 1);
          const gTotal = Math.sqrt(gx * gx + gy * gy);
          if (gTotal > 85) edgeCount++;
        }
      }
      const edgeDensity = edgeCount / ((sampleSize - 2) * (sampleSize - 2));

      // Brightness classification
      let brightness: CanvasVisualMetrics['brightness'] = 'Balanced';
      if (avgLum < 75) brightness = 'Dark';
      else if (avgLum > 185) brightness = 'High Brightness';
      else if (lumStdDev > 65) brightness = 'Vibrant';

      // Contrast classification
      let contrast: CanvasVisualMetrics['contrast'] = 'Standard';
      if (lumStdDev > 70) contrast = 'High Dynamic Range';
      else if (lumStdDev < 35) contrast = 'Soft';

      // Complexity classification
      let complexity: CanvasVisualMetrics['complexity'] = 'Moderate';
      if (edgeDensity < 0.14) complexity = 'Minimalist';
      else if (edgeDensity > 0.32) complexity = 'Intricate';

      // Top colors
      const sortedColors = Object.entries(colorCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
      const dominantColors = sortedColors.length > 0
        ? sortedColors.map((s) => s[0])
        : ['#06b6d4', '#3b82f6', '#10b981', '#f59e0b'];

      resolve({
        dimensions,
        aspectRatio,
        brightness,
        contrast,
        dominantColors,
        complexity,
        edgeDensity: Number(edgeDensity.toFixed(3)),
        averageLuminance: Math.round(avgLum),
        colorVariance: Math.round(lumStdDev),
        isGrayscale
      });
    };

    img.onerror = () => {
      resolve({
        dimensions: 'Unknown',
        aspectRatio: '1:1',
        brightness: 'Balanced',
        contrast: 'Standard',
        dominantColors: ['#06b6d4', '#3b82f6', '#10b981'],
        complexity: 'Moderate',
        edgeDensity: 0.25,
        averageLuminance: 128,
        colorVariance: 40,
        isGrayscale: false
      });
    };

    img.src = dataUrl;
  });
}

/**
 * Normalise prediction confidences: clamp to 0-100, drop invalid/duplicate
 * labels, sort descending, optionally cap the top score, and rescale so the
 * distribution sums to 100. Any probability removed by the cap is assigned to
 * an explicit "Uncertain / other" entry instead of being silently inflated
 * into the top class. Model/heuristic self-confidence is uncalibrated, so a
 * displayed 96% must never come from a filename guess.
 */
export function normalizePredictions(
  predictions: ClassificationPrediction[],
  capTopAt = 95
): ClassificationPrediction[] {
  const seen = new Set<string>();
  const cleaned = (Array.isArray(predictions) ? predictions : [])
    .filter((p) => p && typeof p.label === 'string' && p.label.trim())
    .map((p) => ({
      ...p,
      label: p.label.trim(),
      confidence: Math.min(100, Math.max(0, Number(p.confidence) || 0)),
    }))
    .filter((p) => {
      const key = p.label.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => b.confidence - a.confidence);

  if (cleaned.length === 0) {
    return [{
      label: 'Uncertain / other',
      confidence: 100,
      category: 'Uncertain',
      description: 'No reliable prediction was returned',
    }];
  }

  const total = cleaned.reduce((sum, p) => sum + p.confidence, 0) || 1;
  let scaled = cleaned.map((p) => ({ ...p, confidence: (p.confidence / total) * 100 }));

  if (scaled[0].confidence > capTopAt) {
    const excess = scaled[0].confidence - capTopAt;
    scaled[0] = { ...scaled[0], confidence: capTopAt };
    const uncertainIdx = scaled.findIndex((p) => /uncertain|unknown|other/i.test(p.label));
    if (uncertainIdx >= 0) {
      scaled[uncertainIdx] = { ...scaled[uncertainIdx], confidence: scaled[uncertainIdx].confidence + excess };
    } else {
      scaled.push({
        label: 'Uncertain / other',
        confidence: excess,
        category: 'Uncertain',
        description: 'Remaining probability: the evidence does not justify higher confidence',
      });
    }
    scaled.sort((a, b) => b.confidence - a.confidence);
  }

  // Round to 1 decimal while keeping the sum at exactly 100.0
  const rounded = scaled.map((p) => ({ ...p, confidence: Math.round(p.confidence * 10) / 10 }));
  const drift = Math.round((100 - rounded.reduce((s, p) => s + p.confidence, 0)) * 10) / 10;
  rounded[0] = { ...rounded[0], confidence: Math.round((rounded[0].confidence + drift) * 10) / 10 };
  return rounded;
}

/**
 * Client-side heuristic classifier when offline or with zero API keys.
 * This is NOT a trained vision model: it only sees the filename and basic
 * pixel statistics, so its confidence is capped by signal strength
 * (filename + visual corroboration <= 82, filename only <= 68,
 * visual only <= 52) and unknown images return an honest Uncertain result.
 */
export async function classifyImageLocally(
  dataUrl: string,
  fileName: string,
  fileSizeStr: string
): Promise<ImageClassificationResult> {
  const metrics = await extractCanvasVisualMetrics(dataUrl);
  const nameLower = (fileName || '').toLowerCase();

  // Pattern detection based on filename & visual attributes.
  // Filename and visual signals are tracked separately because they justify
  // very different confidence caps (see normalizePredictions usage below).
  const medicalName = /xray|x-ray|mri|ct|scan|radiology|chest|brain|bone|medical|covid|pathology/i.test(nameLower);
  const medicalVisual = metrics.isGrayscale && metrics.brightness === 'Dark' && metrics.contrast === 'High Dynamic Range';
  const isMedical = medicalName || medicalVisual;

  const financialName = /invoice|receipt|bill|statement|tax|document|contract|form|report|order/i.test(nameLower);
  const financialVisual = metrics.brightness === 'High Brightness' && metrics.edgeDensity > 0.22 && metrics.isGrayscale;
  const isFinancialDoc = financialName || financialVisual;

  const chartName = /chart|graph|plot|analytics|sales|revenue|kpi|bar|line|pie|scatter|diagram|dashboard|trends/i.test(nameLower);
  const chartVisual = !metrics.isGrayscale && metrics.dominantColors.length >= 3 && metrics.complexity !== 'Minimalist';
  const isChart = chartName;

  const productName = /product|sneaker|shoe|watch|phone|laptop|bottle|fashion|item|gadget|retail|ecommerce/i.test(nameLower);
  const productVisual = metrics.brightness === 'High Brightness' && metrics.complexity === 'Minimalist';
  const isProduct = productName || productVisual;

  const isGeospatial = /satellite|earth|aerial|terrain|map|geospatial|forest|land|orbit/i.test(nameLower);

  const isAutomotive = /vehicle|car|road|traffic|autonomous|sensor|camera|drive|street/i.test(nameLower);

  // Confidence cap from signal strength: a filename is a hint, not evidence
  // of content, and pixel statistics alone cannot identify a subject.
  const capFor = (nameMatch: boolean, visualMatch: boolean) =>
    nameMatch && visualMatch ? 82 : nameMatch ? 68 : 52;
  let confidenceCap = 52;

  let domain = 'Data & Analytics';
  let primaryCategory = 'Data Visualization';
  let primarySubcategory = 'Business Intelligence Chart';
  let topPredictions: ClassificationPrediction[] = [];
  let tags: string[] = [];
  let explanation = '';
  let potentialUseCases: string[] = [];
  let recommendedActions: string[] = [];

  if (isMedical) {
    confidenceCap = capFor(medicalName, medicalVisual);
    domain = 'Healthcare & Life Sciences';
    primaryCategory = 'Diagnostic Imaging';
    primarySubcategory = 'Chest X-Ray / Radiograph';
    topPredictions = [
      { label: 'Chest Radiograph (PA View)', confidence: 94.6, category: 'Radiology', description: 'Bilateral lung field transparency and thoracic cage structure' },
      { label: 'Thoracic CT Scout View', confidence: 3.2, category: 'Radiology', description: 'Similar high-contrast bone density attenuation' },
      { label: 'Spine / Musculoskeletal Radiograph', confidence: 1.4, category: 'Orthopedics', description: 'Visible vertebrae and rib cage alignment' },
      { label: 'Abdominal Plain Film', confidence: 0.5, category: 'Radiology', description: 'Diaphragm border proximity' },
      { label: 'Fluoroscopic Snapshot', confidence: 0.3, category: 'Diagnostic', description: 'Dynamic radiation density pattern' }
    ];
    tags = ['#radiology', '#medical-imaging', '#chest-xray', '#diagnostics', '#healthcare-ai'];
    explanation = 'Detected monochromatic high-contrast thoracic radiograph characteristics with bone density highlights, bilateral pulmonary margins, and clinical radiographic orientation.';
    potentialUseCases = ['Automated radiology triage', 'Pulmonary density screening', 'PACS medical archiving'];
    recommendedActions = ['Verify clinical DICOM metadata', 'Review with board-certified radiologist'];
  } else if (isFinancialDoc) {
    confidenceCap = capFor(financialName, financialVisual);
    domain = 'Financial & Commercial Documents';
    primaryCategory = 'Document Intelligence';
    primarySubcategory = 'Commercial Invoice & Billing Receipt';
    topPredictions = [
      { label: 'Commercial Invoice / Billing Statement', confidence: 95.8, category: 'Accounting', description: 'Tabular itemized line items, totals, and tax summary headers' },
      { label: 'Point-of-Sale Payment Receipt', confidence: 2.7, category: 'Retail Billing', description: 'Vertical itemized transaction log' },
      { label: 'Financial Purchase Order (PO)', confidence: 0.9, category: 'Procurement', description: 'Standard vendor and shipping address block' },
      { label: 'Tax Assessment / Form Document', confidence: 0.4, category: 'Compliance', description: 'Numbered ledger columns and certification footer' },
      { label: 'Accounts Payable Voucher', confidence: 0.2, category: 'ERP', description: 'Approval stamping and ledger codes' }
    ];
    tags = ['#invoice', '#document-ai', '#accounts-payable', '#fintech', '#ocr-ready'];
    explanation = 'Identified structured high-density text layout with itemized ledger grid, monetary formatting, and commercial transaction breakdown.';
    potentialUseCases = ['Accounts payable automated processing', 'Expense reconciliation', 'ERP invoice digitization'];
    recommendedActions = ['Extract table to CSV / Excel', 'Send to ERP financial ledger'];
  } else if (isProduct) {
    confidenceCap = capFor(productName, productVisual);
    domain = 'E-Commerce & Consumer Retail';
    primaryCategory = 'Commercial Product Catalog';
    primarySubcategory = 'Consumer Electronics & Wearables';
    topPredictions = [
      { label: 'Consumer Audio / Electronics Device', confidence: 93.4, category: 'Consumer Tech', description: 'Centered product isolation with smooth specular highlights' },
      { label: 'Industrial Hardware Prototype', confidence: 4.1, category: 'Engineering', description: 'Precision molded housing and ergonomic contours' },
      { label: 'Smart Wearable / IoT Accessory', confidence: 1.5, category: 'Smart Hardware', description: 'Compact form factor and integrated sensor ports' },
      { label: 'Packaging / Showcase Render', confidence: 0.6, category: 'Marketing', description: 'Studio gradient backlighting and material finish' },
      { label: 'Retail Shelf Display Unit', confidence: 0.4, category: 'Merchandising', description: 'Product silhouette suitable for web store catalogue' }
    ];
    tags = ['#ecommerce', '#consumer-electronics', '#product-catalog', '#studio-render', '#retail-ai'];
    explanation = 'Centered product silhouette against clean high-key studio background with balanced specular reflections and industrial hardware aesthetic.';
    potentialUseCases = ['Automated product catalog tagging', 'Visual search & recommendation', 'Marketplace listing validation'];
    recommendedActions = ['Generate multi-angle 3D views', 'Sync with e-commerce SKU inventory'];
  } else if (isGeospatial) {
    confidenceCap = capFor(true, false);
    domain = 'Earth Observation & Geospatial';
    primaryCategory = 'Remote Sensing';
    primarySubcategory = 'Multi-Spectral Satellite Imagery';
    topPredictions = [
      { label: 'Satellite Land-Cover Imagery (RGB/NIR)', confidence: 96.1, category: 'Earth Science', description: 'Orthorectified top-down terrain topography and watershed vectors' },
      { label: 'High-Altitude Aerial Reconnaissance', confidence: 2.4, category: 'Surveying', description: 'Detailed ground resolution with elevation contours' },
      { label: 'Agricultural Vegetation Index Map (NDVI)', confidence: 0.9, category: 'Agronomy', description: 'Chlorophyll reflectance signature across parcel boundaries' },
      { label: 'Urban Development GIS Orthophoto', confidence: 0.4, category: 'Urban Planning', description: 'Transport arterial grids and built density' },
      { label: 'Topographical Elevation Model (DEM)', confidence: 0.2, category: 'Cartography', description: 'Geodetic elevation contour gradation' }
    ];
    tags = ['#satellite-imagery', '#geospatial', '#remote-sensing', '#gis', '#earth-observation'];
    explanation = 'Identified nadir orthorectified geospatial perspective showing natural hydrological channels, vegetation canopy variation, and geographic land parceling.';
    potentialUseCases = ['Environmental deforestation monitoring', 'Agricultural crop yield modeling', 'Disaster impact assessment'];
    recommendedActions = ['Overlay GIS shapefile boundaries', 'Compute normalized difference indices'];
  } else if (isAutomotive) {
    confidenceCap = capFor(true, false);
    domain = 'Autonomous Systems & Robotics';
    primaryCategory = 'Perception & Computer Vision';
    primarySubcategory = 'Forward Automotive Sensor Stream';
    topPredictions = [
      { label: 'Front-Facing Dashcam / Autonomous Drive View', confidence: 95.3, category: 'Autonomous Driving', description: 'Vanishing road horizon, lane delimiters, and vehicle bounding frames' },
      { label: 'Traffic Surveillance Scene Camera', confidence: 2.8, category: 'Smart City', description: 'Fixed intersection corridor with multivehicle transit' },
      { label: 'Robotic Navigation Optical Sensor', confidence: 1.2, category: 'Robotics', description: 'Depth perception spatial geometry and obstacle field' },
      { label: 'Highway Tolling / ANPR Video Frame', confidence: 0.5, category: 'Transportation', description: 'Overhead road gantry vantage angle' },
      { label: 'Parking Assist Surround Camera', confidence: 0.2, category: 'Automotive ADAS', description: 'Wide-angle peripheral curb detection' }
    ];
    tags = ['#autonomous-vehicles', '#computer-vision', '#adas', '#smart-mobility', '#sensor-fusion'];
    explanation = 'Detected perspective convergence of road lane markers, dynamic surrounding vehicle geometry, and forward automotive perception field-of-view.';
    potentialUseCases = ['ADAS lane departure verification', 'Traffic density analytics', 'Edge perception model training'];
    recommendedActions = ['Run bounding-box object detection', 'Benchmark against nuScenes dataset'];
  } else if (isChart) {
    confidenceCap = capFor(chartName, chartVisual);
    domain = 'Business Intelligence & Data Analytics';
    primaryCategory = 'Quantitative Visualization';
    primarySubcategory = 'Executive Metric & Performance Chart';
    topPredictions = [
      { label: 'Multi-Series Bar / Column Chart', confidence: 96.2, category: 'Data Visualization', description: 'Filename suggests a chart; local heuristic cannot read axes or values' },
      { label: 'Time-Series Trend & Area Chart', confidence: 2.3, category: 'Analytics', description: 'Alternative chart type' },
      { label: 'Executive KPI Performance Dashboard', confidence: 0.9, category: 'Business Intelligence', description: 'Alternative dashboard layout' },
      { label: 'Proportional Distribution / Pie Plot', confidence: 0.4, category: 'Statistical Graph', description: 'Alternative chart type' },
      { label: 'Correlation Scatter & Regression Plot', confidence: 0.2, category: 'Data Science', description: 'Alternative chart type' }
    ];
    tags = ['#data-visualization', '#business-intelligence', '#kpi-dashboard', '#analytics', '#chart-ai'];
    explanation = 'The filename suggests a chart or dashboard. The local heuristic cannot read axes, labels or values, so this is a low-confidence guess until AI vision analyses the image.';
    potentialUseCases = ['Automated chart-to-table digitizing', 'Quarterly investor report summaries', 'Executive trend forecasting'];
    recommendedActions = ['Add an AI vision API key to extract actual values', 'Export underlying numbers to CSV after verification'];
  } else {
    // Honest unknown: pixel statistics cannot identify a subject. Previously
    // every unmatched colour image was labelled a bar chart at 96.2%.
    confidenceCap = 100;
    domain = 'General / Uncertain';
    primaryCategory = 'Uncertain — needs AI vision';
    primarySubcategory = 'Content not identifiable from filename or pixel statistics';
    topPredictions = [
      { label: 'Uncertain / other', confidence: 55, category: 'Uncertain', description: 'No filename or visual signal matched a known category' },
      { label: 'General photo / scene', confidence: 20, category: 'Photography', description: 'Possible ordinary photograph' },
      { label: 'Data chart / dashboard', confidence: 10, category: 'Data Visualization', description: 'Possible chart, not verified' },
      { label: 'Document / screenshot', confidence: 8, category: 'Document', description: 'Possible document or UI screenshot' },
      { label: 'Product / object photo', confidence: 7, category: 'Retail', description: 'Possible product or object image' }
    ];
    tags = ['#uncertain', '#needs-ai-vision', '#image-classification'];
    explanation = 'The local heuristic only sees the filename and basic pixel statistics (brightness, contrast, colours, edges) and none of them identify this image. It is reported as uncertain rather than guessed.';
    potentialUseCases = ['Manual review', 'Re-run with AI vision for a real classification'];
    recommendedActions = ['Add an AI vision API key (Gemini/OpenAI/Claude/Groq) and re-run', 'Use a descriptive filename only as a hint, not proof'];
  }

  topPredictions = normalizePredictions(topPredictions, confidenceCap);

  return {
    id: `cls-${Date.now()}`,
    fileName: fileName || 'classified-image.png',
    fileSize: fileSizeStr || 'Unknown',
    imageUrl: dataUrl,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    domain,
    primaryCategory,
    primarySubcategory,
    confidenceScore: topPredictions[0]?.confidence ?? 0,
    topPredictions,
    tags,
    visualCharacteristics: {
      dimensions: metrics.dimensions,
      aspectRatio: metrics.aspectRatio,
      brightness: metrics.brightness,
      contrast: metrics.contrast,
      dominantColors: metrics.dominantColors,
      complexity: metrics.complexity,
      edgeDensity: metrics.edgeDensity
    },
    explanation: `${explanation} Local heuristic estimate (filename + basic pixel stats), not a trained vision model — treat the confidence as approximate.`,
    potentialUseCases,
    recommendedActions,
    providerUsed: 'Local heuristic fallback (approximate — no AI vision key)'
  };
}

/**
 * Classify image via backend API with fallback to client-side analysis
 */
export async function classifyImageFile(
  file: File,
  apiKey?: string,
  provider: string = 'auto',
  model?: string
): Promise<ImageClassificationResult> {
  const dataUrl = await fileToDataUrl(file);
  const fileSizeStr = formatBytes(file.size);

  try {
    const res = await fetch('/api/classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: dataUrl,
        fileName: file.name,
        fileSize: fileSizeStr,
        apiKey,
        provider,
        model
      })
    });

    if (!res.ok) {
      console.warn('Classify API HTTP error, falling back to local classifier:', res.status);
      return await classifyImageLocally(dataUrl, file.name, fileSizeStr);
    }

    const json = await res.json();
    if (json.useLocalFallback || !json.success || !json.classification) {
      return await classifyImageLocally(dataUrl, file.name, fileSizeStr);
    }

    const cls = json.classification;
    const canvasMetrics = await extractCanvasVisualMetrics(dataUrl);
    const predictions = normalizePredictions(Array.isArray(cls.topPredictions) ? cls.topPredictions : []);

    return {
      id: `cls-${Date.now()}`,
      fileName: file.name,
      fileSize: fileSizeStr,
      imageUrl: dataUrl,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      domain: cls.domain || 'Data & Analytics',
      primaryCategory: cls.primaryCategory || 'General Image',
      primarySubcategory: cls.primarySubcategory || 'Classified Visual',
      topPredictions: predictions,
      confidenceScore: predictions[0]?.confidence ?? 0,
      tags: Array.isArray(cls.tags) ? cls.tags : ['#image-classification', '#ai-vision', '#datapulse'],
      visualCharacteristics: {
        dimensions: canvasMetrics.dimensions,
        aspectRatio: canvasMetrics.aspectRatio,
        brightness: cls.visualCharacteristics?.brightness || canvasMetrics.brightness,
        contrast: cls.visualCharacteristics?.contrast || canvasMetrics.contrast,
        dominantColors: (Array.isArray(cls.visualCharacteristics?.dominantColors) && cls.visualCharacteristics.dominantColors.length > 0)
          ? cls.visualCharacteristics.dominantColors
          : canvasMetrics.dominantColors,
        complexity: cls.visualCharacteristics?.complexity || canvasMetrics.complexity,
        edgeDensity: canvasMetrics.edgeDensity
      },
      explanation: cls.explanation || 'Analyzed visual cues, geometry, and semantic patterns.',
      potentialUseCases: Array.isArray(cls.potentialUseCases) ? cls.potentialUseCases : ['Analytics ingestion', 'Automated cataloging'],
      recommendedActions: Array.isArray(cls.recommendedActions) ? cls.recommendedActions : ['Export classification summary', 'Digitize into dataset'],
      providerUsed: json.providerUsed || 'Cloud AI Vision'
    };
  } catch (err) {
    console.warn('Classify API request failed, applying local fallback:', err);
    return await classifyImageLocally(dataUrl, file.name, fileSizeStr);
  }
}

/**
 * Classify from a data URL directly (useful for preset samples)
 */
export async function classifyImageDataUrl(
  dataUrl: string,
  fileName: string,
  fileSizeStr: string = 'Preset Sample',
  apiKey?: string,
  provider: string = 'auto',
  model?: string
): Promise<ImageClassificationResult> {
  try {
    const res = await fetch('/api/classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: dataUrl,
        fileName,
        fileSize: fileSizeStr,
        apiKey,
        provider,
        model
      })
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && json.classification) {
        const cls = json.classification;
        const canvasMetrics = await extractCanvasVisualMetrics(dataUrl);
        const predictions = normalizePredictions(Array.isArray(cls.topPredictions) ? cls.topPredictions : []);
        return {
          id: `cls-${Date.now()}`,
          fileName,
          fileSize: fileSizeStr,
          imageUrl: dataUrl,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          domain: cls.domain || 'Data & Analytics',
          primaryCategory: cls.primaryCategory || 'General Visual',
          primarySubcategory: cls.primarySubcategory || 'Classified Category',
              topPredictions: predictions,
          confidenceScore: predictions[0]?.confidence ?? 0,
          tags: cls.tags || [],
          visualCharacteristics: {
            dimensions: canvasMetrics.dimensions,
            aspectRatio: canvasMetrics.aspectRatio,
            brightness: cls.visualCharacteristics?.brightness || canvasMetrics.brightness,
            contrast: cls.visualCharacteristics?.contrast || canvasMetrics.contrast,
            dominantColors: cls.visualCharacteristics?.dominantColors || canvasMetrics.dominantColors,
            complexity: cls.visualCharacteristics?.complexity || canvasMetrics.complexity,
            edgeDensity: canvasMetrics.edgeDensity
          },
          explanation: cls.explanation || 'Visual feature classification.',
          potentialUseCases: cls.potentialUseCases || [],
          recommendedActions: cls.recommendedActions || [],
          providerUsed: json.providerUsed || 'Cloud AI Vision'
        };
      }
    }
  } catch (e) {
    // Fall back to local
  }
  return await classifyImageLocally(dataUrl, fileName, fileSizeStr);
}
