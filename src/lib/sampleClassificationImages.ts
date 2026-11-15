/**
 * Preset sample images for instant 1-click Image Classification testing
 */

// 1. Medical Diagnostic Chest Radiograph Scan
const sampleMedicalScanSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="100%" height="100%">
  <defs>
    <radialGradient id="lungGlowL" cx="35%" cy="45%" r="30%">
      <stop offset="0%" stop-color="#475569" stop-opacity="0.9"/>
      <stop offset="70%" stop-color="#1e293b" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="#020617"/>
    </radialGradient>
    <radialGradient id="lungGlowR" cx="65%" cy="45%" r="30%">
      <stop offset="0%" stop-color="#475569" stop-opacity="0.9"/>
      <stop offset="70%" stop-color="#1e293b" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="#020617"/>
    </radialGradient>
    <linearGradient id="spineGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#94a3b8"/>
      <stop offset="50%" stop-color="#cbd5e1"/>
      <stop offset="100%" stop-color="#64748b"/>
    </linearGradient>
  </defs>
  <rect width="600" height="600" fill="#020617"/>

  <!-- Clinical DICOM HUD overlays -->
  <text x="25" y="35" fill="#38bdf8" font-family="monospace" font-size="12" font-weight="bold">ST. JUDE RADIOLOGY • DICOM 3.0</text>
  <text x="25" y="55" fill="#94a3b8" font-family="monospace" font-size="10">STUDY: CHEST_PA_PORTABLE</text>
  <text x="25" y="70" fill="#64748b" font-family="monospace" font-size="10">KV: 120 | MAS: 3.2 | EXP: 14MS</text>
  <text x="540" y="35" fill="#38bdf8" font-family="monospace" font-size="14" font-weight="bold">R</text>
  <text x="520" y="580" fill="#64748b" font-family="monospace" font-size="10">1024x1024 16-BIT</text>

  <!-- Rib cage and thoracic outlines -->
  <path d="M 120 180 C 120 120, 220 100, 300 100 C 380 100, 480 120, 480 180 C 500 280, 500 420, 460 500 C 380 540, 220 540, 140 500 C 100 420, 100 280, 120 180 Z" fill="#0f172a" stroke="#334155" stroke-width="2"/>
  
  <!-- Left and Right Lung Fields -->
  <path d="M 150 190 Q 260 180 280 320 Q 285 450 180 470 C 130 420 125 280 150 190 Z" fill="url(#lungGlowL)" opacity="0.85"/>
  <path d="M 450 190 Q 340 180 320 320 Q 315 450 420 470 C 470 420 475 280 450 190 Z" fill="url(#lungGlowR)" opacity="0.85"/>

  <!-- Cardiac Silhouette -->
  <path d="M 285 300 Q 350 330 365 420 Q 300 470 240 450 Q 255 360 285 300 Z" fill="#334155" opacity="0.95" stroke="#475569" stroke-width="1.5"/>

  <!-- Spinal Column vertebrae segments -->
  <rect x="290" y="110" width="20" height="25" rx="3" fill="url(#spineGrad)" opacity="0.6"/>
  <rect x="289" y="145" width="22" height="25" rx="3" fill="url(#spineGrad)" opacity="0.65"/>
  <rect x="288" y="180" width="24" height="26" rx="3" fill="url(#spineGrad)" opacity="0.7"/>
  <rect x="288" y="215" width="24" height="26" rx="3" fill="url(#spineGrad)" opacity="0.75"/>
  <rect x="287" y="250" width="26" height="26" rx="3" fill="url(#spineGrad)" opacity="0.8"/>
  <rect x="287" y="285" width="26" height="26" rx="3" fill="url(#spineGrad)" opacity="0.8"/>
  <rect x="286" y="320" width="28" height="26" rx="3" fill="url(#spineGrad)" opacity="0.8"/>
  <rect x="286" y="355" width="28" height="26" rx="3" fill="url(#spineGrad)" opacity="0.8"/>

  <!-- Bilateral Rib arcs -->
  <path d="M 285 160 Q 200 170 145 220" stroke="#cbd5e1" stroke-width="6" stroke-linecap="round" fill="none" opacity="0.45"/>
  <path d="M 315 160 Q 400 170 455 220" stroke="#cbd5e1" stroke-width="6" stroke-linecap="round" fill="none" opacity="0.45"/>
  <path d="M 285 200 Q 180 220 135 290" stroke="#cbd5e1" stroke-width="7" stroke-linecap="round" fill="none" opacity="0.5"/>
  <path d="M 315 200 Q 420 220 465 290" stroke="#cbd5e1" stroke-width="7" stroke-linecap="round" fill="none" opacity="0.5"/>
  <path d="M 285 245 Q 170 270 140 360" stroke="#cbd5e1" stroke-width="8" stroke-linecap="round" fill="none" opacity="0.5"/>
  <path d="M 315 245 Q 430 270 460 360" stroke="#cbd5e1" stroke-width="8" stroke-linecap="round" fill="none" opacity="0.5"/>
  
  <!-- Diaphragm domes -->
  <path d="M 110 490 Q 200 440 280 470" stroke="#94a3b8" stroke-width="4" fill="none" opacity="0.7"/>
  <path d="M 320 470 Q 400 440 490 490" stroke="#94a3b8" stroke-width="4" fill="none" opacity="0.7"/>
</svg>
`;

// 2. Commercial Invoice Document
const sampleInvoiceSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 750" width="100%" height="100%">
  <defs>
    <filter id="docShadow" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-opacity="0.15"/>
    </filter>
  </defs>
  <rect width="600" height="750" fill="#0f172a"/>
  
  <!-- White document sheet -->
  <rect x="40" y="30" width="520" height="690" rx="8" fill="#ffffff" filter="url(#docShadow)"/>
  
  <!-- Header Bar -->
  <rect x="40" y="30" width="520" height="70" rx="8" fill="#0284c7"/>
  <text x="70" y="72" fill="#ffffff" font-family="sans-serif" font-size="22" font-weight="bold">NEXUS ENTERPRISE SOLUTIONS</text>
  <text x="430" y="72" fill="#e0f2fe" font-family="sans-serif" font-size="16" font-weight="bold">INVOICE</text>
  
  <!-- Invoice Meta details -->
  <text x="70" y="130" fill="#0f172a" font-family="sans-serif" font-size="13" font-weight="bold">Billed To:</text>
  <text x="70" y="150" fill="#475569" font-family="sans-serif" font-size="11">Apex Global Technologies Inc.</text>
  <text x="70" y="166" fill="#475569" font-family="sans-serif" font-size="11">742 Evergreen Terrace, Suite 400</text>
  <text x="70" y="182" fill="#475569" font-family="sans-serif" font-size="11">San Francisco, CA 94107</text>
  
  <text x="360" y="130" fill="#0f172a" font-family="sans-serif" font-size="11" font-weight="bold">Invoice Number:</text>
  <text x="460" y="130" fill="#0284c7" font-family="sans-serif" font-size="11" font-weight="bold">INV-2026-8942</text>
  <text x="360" y="150" fill="#64748b" font-family="sans-serif" font-size="11">Issue Date:</text>
  <text x="460" y="150" fill="#334155" font-family="sans-serif" font-size="11">Nov 12, 2026</text>
  <text x="360" y="170" fill="#64748b" font-family="sans-serif" font-size="11">Payment Terms:</text>
  <text x="460" y="170" fill="#334155" font-family="sans-serif" font-size="11">Net 30 Days</text>
  
  <!-- Table Header -->
  <rect x="65" y="220" width="470" height="32" rx="4" fill="#f1f5f9"/>
  <text x="80" y="241" fill="#334155" font-family="sans-serif" font-size="11" font-weight="bold">ITEM DESCRIPTION</text>
  <text x="310" y="241" fill="#334155" font-family="sans-serif" font-size="11" font-weight="bold">QTY</text>
  <text x="380" y="241" fill="#334155" font-family="sans-serif" font-size="11" font-weight="bold">UNIT</text>
  <text x="470" y="241" fill="#334155" font-family="sans-serif" font-size="11" font-weight="bold">AMOUNT</text>
  
  <!-- Table Rows -->
  <text x="80" y="280" fill="#0f172a" font-family="sans-serif" font-size="11">AI Data Processing & Analytics API (Tier 3)</text>
  <text x="315" y="280" fill="#475569" font-family="sans-serif" font-size="11">12</text>
  <text x="380" y="280" fill="#475569" font-family="sans-serif" font-size="11">$250.00</text>
  <text x="470" y="280" fill="#0f172a" font-family="sans-serif" font-size="11" font-weight="bold">$3,000.00</text>
  <line x1="65" y1="298" x2="535" y2="298" stroke="#e2e8f0"/>
  
  <text x="80" y="325" fill="#0f172a" font-family="sans-serif" font-size="11">Enterprise Cloud Infrastructure Hosting</text>
  <text x="315" y="325" fill="#475569" font-family="sans-serif" font-size="11">1</text>
  <text x="380" y="325" fill="#475569" font-family="sans-serif" font-size="11">$1,850.00</text>
  <text x="470" y="325" fill="#0f172a" font-family="sans-serif" font-size="11" font-weight="bold">$1,850.00</text>
  <line x1="65" y1="343" x2="535" y2="343" stroke="#e2e8f0"/>

  <text x="80" y="370" fill="#0f172a" font-family="sans-serif" font-size="11">Custom Machine Learning Vision Tuning</text>
  <text x="315" y="370" fill="#475569" font-family="sans-serif" font-size="11">40</text>
  <text x="380" y="370" fill="#475569" font-family="sans-serif" font-size="11">$95.00</text>
  <text x="470" y="370" fill="#0f172a" font-family="sans-serif" font-size="11" font-weight="bold">$3,800.00</text>
  <line x1="65" y1="388" x2="535" y2="388" stroke="#e2e8f0"/>
  
  <!-- Totals Box -->
  <rect x="330" y="440" width="205" height="120" rx="6" fill="#f8fafc" stroke="#cbd5e1"/>
  <text x="345" y="468" fill="#64748b" font-family="sans-serif" font-size="11">Subtotal:</text>
  <text x="480" y="468" fill="#334155" font-family="sans-serif" font-size="11">$8,650.00</text>
  <text x="345" y="492" fill="#64748b" font-family="sans-serif" font-size="11">Tax (8.25%):</text>
  <text x="480" y="492" fill="#334155" font-family="sans-serif" font-size="11">$713.63</text>
  <line x1="345" y1="506" x2="520" y2="506" stroke="#cbd5e1"/>
  <text x="345" y="534" fill="#0f172a" font-family="sans-serif" font-size="13" font-weight="bold">Total Due:</text>
  <text x="460" y="534" fill="#0284c7" font-family="sans-serif" font-size="15" font-weight="bold">$9,363.63</text>
  
  <!-- Footer Note & Barcode -->
  <rect x="70" y="620" width="220" height="20" fill="#334155"/>
  <text x="70" y="660" fill="#94a3b8" font-family="sans-serif" font-size="9">Thank you for your business. Remit payment to account ending #9102.</text>
</svg>
`;

// 3. Consumer Retail E-Commerce Tech Product
const sampleProductSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="100%" height="100%">
  <defs>
    <linearGradient id="headbandGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#1e293b"/>
      <stop offset="50%" stop-color="#475569"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
    <radialGradient id="cupGrad" cx="40%" cy="40%" r="60%">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="60%" stop-color="#0284c7"/>
      <stop offset="100%" stop-color="#0c4a6e"/>
    </radialGradient>
    <radialGradient id="cushionGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="80%" stop-color="#1e293b"/>
      <stop offset="100%" stop-color="#334155"/>
    </radialGradient>
  </defs>
  <rect width="600" height="600" fill="#f8fafc"/>
  
  <!-- Subtle Studio Backdrop Shadow -->
  <ellipse cx="300" cy="510" rx="180" ry="24" fill="#94a3b8" opacity="0.3"/>

  <!-- Headband Arc -->
  <path d="M 170 310 C 170 120, 430 120, 430 310" stroke="url(#headbandGrad)" stroke-width="28" fill="none" stroke-linecap="round"/>
  <path d="M 195 240 C 220 145, 380 145, 405 240" stroke="#0ea5e9" stroke-width="5" fill="none" opacity="0.8"/>

  <!-- Left Ear Cup Assembly -->
  <g transform="translate(145, 310) rotate(-12)">
    <rect x="-24" y="-15" width="48" height="30" rx="6" fill="#334155"/>
    <ellipse cx="0" cy="35" rx="46" ry="68" fill="url(#cupGrad)"/>
    <ellipse cx="0" cy="35" rx="34" ry="52" fill="url(#cushionGrad)"/>
    <circle cx="0" cy="35" r="14" fill="#0284c7" opacity="0.6"/>
  </g>

  <!-- Right Ear Cup Assembly -->
  <g transform="translate(455, 310) rotate(12)">
    <rect x="-24" y="-15" width="48" height="30" rx="6" fill="#334155"/>
    <ellipse cx="0" cy="35" rx="46" ry="68" fill="url(#cupGrad)"/>
    <ellipse cx="0" cy="35" rx="34" ry="52" fill="url(#cushionGrad)"/>
    <circle cx="0" cy="35" r="14" fill="#0284c7" opacity="0.6"/>
  </g>

  <!-- Spec Badges -->
  <g transform="translate(420, 70)">
    <rect width="140" height="32" rx="16" fill="#0284c7"/>
    <text x="70" y="21" fill="#ffffff" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">ANC PRO-AUDIO</text>
  </g>
  <g transform="translate(40, 70)">
    <rect width="130" height="32" rx="16" fill="#0f172a"/>
    <text x="65" y="21" fill="#38bdf8" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">50HR BATTERY</text>
  </g>
</svg>
`;

// 4. Geospatial Earth Observation & Remote Sensing
const sampleSatelliteSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="100%" height="100%">
  <defs>
    <linearGradient id="oceanGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0284c7"/>
      <stop offset="60%" stop-color="#0369a1"/>
      <stop offset="100%" stop-color="#075985"/>
    </linearGradient>
    <linearGradient id="forestGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#15803d"/>
      <stop offset="50%" stop-color="#166534"/>
      <stop offset="100%" stop-color="#14532d"/>
    </linearGradient>
  </defs>
  <!-- Ocean Background -->
  <rect width="600" height="600" fill="url(#oceanGrad)"/>

  <!-- Landmass Terrain Contour -->
  <path d="M 0 0 L 320 0 C 350 80, 290 140, 360 210 C 420 270, 480 230, 520 310 C 560 380, 490 460, 530 520 C 560 560, 590 580, 600 600 L 0 600 Z" fill="url(#forestGrad)"/>

  <!-- Mountainous Ridgelines -->
  <path d="M 120 40 Q 180 140 140 260 Q 240 340 180 480 Q 220 540 160 600" stroke="#a16207" stroke-width="18" fill="none" opacity="0.6"/>
  <path d="M 140 80 Q 190 160 160 270 Q 250 360 200 490" stroke="#fef08a" stroke-width="6" fill="none" opacity="0.7"/>

  <!-- Agricultural Crop Grid parcels -->
  <rect x="20" y="80" width="45" height="30" fill="#65a30d" opacity="0.8"/>
  <rect x="70" y="80" width="40" height="30" fill="#4d7c0f" opacity="0.8"/>
  <rect x="20" y="115" width="45" height="35" fill="#84cc16" opacity="0.8"/>
  <rect x="70" y="115" width="40" height="35" fill="#a3e635" opacity="0.8"/>
  
  <!-- River Watershed Tributary -->
  <path d="M 330 0 Q 300 120 220 180 Q 180 240 200 320 Q 220 400 360 460 Q 420 500 480 600" stroke="#38bdf8" stroke-width="7" fill="none"/>

  <!-- GIS Coordinate Reticle -->
  <circle cx="300" cy="300" r="180" stroke="#ffffff" stroke-width="1" stroke-dasharray="6" fill="none" opacity="0.4"/>
  <line x1="300" y1="100" x2="300" y2="500" stroke="#ffffff" stroke-width="1" stroke-dasharray="4" opacity="0.3"/>
  <line x1="100" y1="300" x2="500" y2="300" stroke="#ffffff" stroke-width="1" stroke-dasharray="4" opacity="0.3"/>
  
  <text x="25" y="580" fill="#ffffff" font-family="monospace" font-size="11" opacity="0.9">SENTINEL-2 • BAND 8/4/3 • LAT: 37.77° N, LON: 122.41° W</text>
</svg>
`;

export interface SampleClassificationItem {
  id: string;
  name: string;
  category: string;
  domain: string;
  description: string;
  dataUrl: string;
}

function svgToDataUrl(svg: string): string {
  const clean = svg.trim();
  return `data:image/svg+xml;base64,${typeof window !== 'undefined' ? btoa(clean) : Buffer.from(clean).toString('base64')}`;
}

export const SAMPLE_CLASSIFICATION_IMAGES: SampleClassificationItem[] = [
  {
    id: 'sample-medical',
    name: 'Diagnostic Chest Radiograph',
    category: 'Radiology / Diagnostic Imaging',
    domain: 'Healthcare & Life Sciences',
    description: 'High-contrast medical PA chest radiograph scan with DICOM telemetry.',
    dataUrl: svgToDataUrl(sampleMedicalScanSvg)
  },
  {
    id: 'sample-invoice',
    name: 'Commercial Accounts Invoice',
    category: 'Commercial Document AI',
    domain: 'Financial & Commercial Documents',
    description: 'Itemized vendor invoice billing statement with itemized ledger entries.',
    dataUrl: svgToDataUrl(sampleInvoiceSvg)
  },
  {
    id: 'sample-product',
    name: 'Consumer Audio Tech Hardware',
    category: 'E-Commerce Product Catalog',
    domain: 'E-Commerce & Consumer Retail',
    description: 'Studio product catalogue render of wireless over-ear noise-cancelling headphones.',
    dataUrl: svgToDataUrl(sampleProductSvg)
  },
  {
    id: 'sample-satellite',
    name: 'Multi-Spectral Satellite Imagery',
    category: 'Remote Sensing & GIS',
    domain: 'Earth Observation & Geospatial',
    description: 'Orthorectified Sentinel-2 multispectral earth terrain and hydrological watershed.',
    dataUrl: svgToDataUrl(sampleSatelliteSvg)
  }
];
