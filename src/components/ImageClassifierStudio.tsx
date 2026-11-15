'use client';

import React, { useState } from 'react';
import { useData } from '@/context/DataContext';
import { GlassCard } from './GlassCard';
import {
  Tag,
  CheckCircle2,
  Sparkles,
  Layers,
  ArrowRight,
  Maximize2,
  X,
  Download,
  Copy,
  Check,
  RefreshCw,
  Sliders,
  FileImage,
  Eye,
  Activity,
  Cpu,
  ShieldCheck,
  FolderTree,
  FileText
} from 'lucide-react';
import { SAMPLE_CLASSIFICATION_IMAGES } from '@/lib/sampleClassificationImages';

export const ImageClassifierStudio: React.FC = () => {
  const {
    activeClassification,
    isClassifyingImage,
    uploadClassificationFile,
    loadSampleClassification,
    clearClassification,
    convertImageToVisionStudio,
    activeImage
  } = useData();

  const [isZoomModalOpen, setIsZoomModalOpen] = useState(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);

  if (!activeClassification) return null;

  const handleCopyHex = (hex: string) => {
    navigator.clipboard.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 2000);
  };

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(activeClassification, null, 2));
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2000);
  };

  const handleDownloadReport = () => {
    const reportData = JSON.stringify(activeClassification, null, 2);
    const blob = new Blob([reportData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `classification-${activeClassification.fileName.replace(/\.[^/.]+$/, '')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleNewFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await uploadClassificationFile(e.target.files[0]);
      e.target.value = '';
    }
  };

  const primaryConfidence = activeClassification.confidenceScore;
  const confidenceColor =
    primaryConfidence >= 90
      ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
      : primaryConfidence >= 75
      ? 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30'
      : 'text-amber-400 bg-amber-500/10 border-amber-500/30';

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Banner & Quick Controls */}
      <GlassCard className="p-4 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-cyan-500/30 shadow-glow-cyan">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-tr from-cyan-500 via-indigo-600 to-emerald-400 text-slate-950 shadow-md">
            <Tag className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                AI Image Classification Studio
              </h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
                Top-5 Distribution
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                <Cpu className="w-3 h-3" />
                {activeClassification.providerUsed}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              File: <b className="text-slate-800 dark:text-slate-200">{activeClassification.fileName}</b> ({activeClassification.fileSize}) • Analyzed at {activeClassification.timestamp}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap self-end md:self-auto">
          {/* Switch to Vision Studio if applicable */}
          <button
            onClick={() => convertImageToVisionStudio()}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-violet-500/10 hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 border border-violet-500/30 transition shadow-sm"
            title="Extract tabular data and metrics in Vision Studio"
          >
            <Layers className="w-4 h-4 text-violet-400" />
            <span>Open in Vision Studio</span>
          </button>

          {/* Export JSON Report */}
          <button
            onClick={handleDownloadReport}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-200/60 dark:bg-slate-800/60 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-white/10 transition"
            title="Download JSON classification report"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON</span>
          </button>

          {/* Upload New Image */}
          <label className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-400 border border-cyan-500/30 transition cursor-pointer">
            <FileImage className="w-4 h-4" />
            <span>Classify Another</span>
            <input
              type="file"
              onChange={handleNewFile}
              accept=".png,.jpg,.jpeg,.webp,.svg,.bmp"
              className="sr-only"
            />
          </label>

          {/* Clear Button */}
          <button
            onClick={clearClassification}
            className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition"
            title="Close Classification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </GlassCard>

      {/* Main Grid: Left Image Preview & Right Classification Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Image Preview & Diagnostics (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Image Display Card */}
          <GlassCard className="p-4 space-y-4 overflow-hidden relative group">
            <div className="relative rounded-xl overflow-hidden bg-slate-950/60 border border-slate-800 flex items-center justify-center min-h-[300px] max-h-[460px]">
              <img
                src={activeClassification.imageUrl}
                alt={activeClassification.fileName}
                className="max-h-[420px] w-auto max-w-full object-contain rounded-lg transition-transform duration-300 group-hover:scale-[1.02]"
              />

              {/* Magnify Overlay Button */}
              <button
                onClick={() => setIsZoomModalOpen(true)}
                className="absolute top-3 right-3 p-2 rounded-xl bg-slate-900/80 hover:bg-cyan-500 text-slate-300 hover:text-slate-950 backdrop-blur-md border border-white/10 transition shadow-lg"
                title="Zoom Image"
              >
                <Maximize2 className="w-4 h-4" />
              </button>

              {/* Dimension & Aspect Badge */}
              <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/80 backdrop-blur-md border border-white/10 text-[11px] font-mono text-cyan-300 flex items-center gap-2">
                <span>{activeClassification.visualCharacteristics.dimensions}</span>
                <span>•</span>
                <span>{activeClassification.visualCharacteristics.aspectRatio}</span>
              </div>
            </div>

            {/* Visual Characteristics Matrix */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-white/5 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Brightness</span>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                  {activeClassification.visualCharacteristics.brightness}
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-white/5 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Contrast</span>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                  {activeClassification.visualCharacteristics.contrast}
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-white/5 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Complexity</span>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                  {activeClassification.visualCharacteristics.complexity}
                </p>
              </div>
            </div>

            {/* Dominant Color Palette */}
            <div className="space-y-2 pt-2 border-t border-slate-200/60 dark:border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Dominant Color Palette
                </span>
                <span className="text-[10px] text-slate-500 font-medium">Click to copy hex</span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {activeClassification.visualCharacteristics.dominantColors.map((hex, idx) => (
                  <button
                    key={`${hex}-${idx}`}
                    onClick={() => handleCopyHex(hex)}
                    className="group relative flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 hover:border-cyan-500 transition text-[11px] font-mono text-slate-700 dark:text-slate-300"
                    title={`Click to copy ${hex}`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-md border border-white/20 shadow-sm"
                      style={{ backgroundColor: hex }}
                    />
                    <span>{hex}</span>
                    {copiedHex === hex && (
                      <Check className="w-3 h-3 text-emerald-400 animate-in fade-in" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </GlassCard>

          {/* Quick Preset Samples Switcher */}
          <GlassCard className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Test Other Image Domains
              </span>
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {SAMPLE_CLASSIFICATION_IMAGES.map((sample) => (
                <button
                  key={sample.id}
                  onClick={() => loadSampleClassification(sample.id)}
                  className={`p-2.5 text-left rounded-xl border text-xs transition duration-200 ${
                    activeClassification.fileName.toLowerCase().includes(sample.name.toLowerCase().slice(0, 5))
                      ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-700 dark:text-cyan-300 font-semibold'
                      : 'bg-slate-100/80 dark:bg-slate-900/50 hover:bg-slate-200/80 dark:hover:bg-slate-800/80 border-slate-200 dark:border-white/5 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="font-semibold truncate">{sample.name}</div>
                  <div className="text-[10px] text-slate-500 truncate mt-0.5">{sample.domain}</div>
                </button>
              ))}
            </div>
          </GlassCard>
        </div>

        {/* Right Column: Classification Breakdown & Top-5 Distribution (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Primary Predicted Class Hero Card */}
          <GlassCard className="p-6 space-y-4 border-cyan-500/40 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/30">
                    {activeClassification.domain}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {activeClassification.primaryCategory}
                  </span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {activeClassification.topPredictions[0]?.label || activeClassification.primaryCategory}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                  Subcategory: <span className="text-slate-800 dark:text-slate-200">{activeClassification.primarySubcategory}</span>
                </p>
              </div>

              {/* Confidence Meter Badge */}
              <div className={`px-4 py-2.5 rounded-2xl border flex flex-col items-end shadow-md ${confidenceColor}`}>
                <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">Confidence</span>
                <span className="text-2xl font-black tracking-tight">{primaryConfidence.toFixed(1)}%</span>
              </div>
            </div>

            {/* Explanation / Rationale */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-white/5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>AI Visual Evidence & Rationale</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeClassification.explanation}
              </p>
            </div>
          </GlassCard>

          {/* Top-5 Ranked Prediction Distribution */}
          <GlassCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-cyan-400" />
                <h4 className="text-base font-bold text-slate-900 dark:text-white">
                  Ranked Probability Distribution (Top-5)
                </h4>
              </div>
              <span className="text-xs text-slate-500">Calibrated Softmax Distribution</span>
            </div>

            <div className="space-y-3.5 pt-2">
              {activeClassification.topPredictions.map((pred, idx) => {
                const isTop = idx === 0;
                return (
                  <div key={`${pred.label}-${idx}`} className="space-y-1.5 group">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold font-mono ${
                          isTop
                            ? 'bg-cyan-500 text-slate-950'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}>
                          #{idx + 1}
                        </span>
                        <span className={`font-semibold truncate ${
                          isTop ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'
                        }`}>
                          {pred.label}
                        </span>
                        {pred.category && (
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 hidden sm:inline">
                            {pred.category}
                          </span>
                        )}
                      </div>
                      <span className={`font-mono font-bold ml-2 ${
                        isTop ? 'text-cyan-500 dark:text-cyan-400' : 'text-slate-600 dark:text-slate-400'
                      }`}>
                        {pred.confidence.toFixed(1)}%
                      </span>
                    </div>

                    {/* Animated Progress Bar */}
                    <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800/80 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          isTop
                            ? 'bg-gradient-to-r from-cyan-500 via-indigo-500 to-emerald-400 shadow-sm'
                            : idx === 1
                            ? 'bg-gradient-to-r from-slate-400 to-slate-500 dark:from-slate-600 dark:to-slate-500'
                            : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                        style={{ width: `${Math.max(pred.confidence, 1.5)}%` }}
                      />
                    </div>

                    {/* Brief Visual Cue Tooltip */}
                    {pred.description && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 pl-7 leading-snug">
                        {pred.description}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </GlassCard>

          {/* Semantic Tags Cloud */}
          <GlassCard className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-violet-400" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Semantic Classification Tags
              </h4>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {activeClassification.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-xl text-xs font-medium bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20 transition cursor-default"
                >
                  {tag.startsWith('#') ? tag : `#${tag}`}
                </span>
              ))}
            </div>
          </GlassCard>

          {/* Practical Use Cases & Recommended Actions Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <GlassCard className="p-4 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <FolderTree className="w-3.5 h-3.5 text-cyan-400" />
                Potential Analytics Use Cases
              </span>
              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {activeClassification.potentialUseCases.map((useCase, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-cyan-400 font-bold">•</span>
                    <span>{useCase}</span>
                  </li>
                ))}
              </ul>
            </GlassCard>

            <GlassCard className="p-4 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Recommended Next Steps
              </span>
              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {activeClassification.recommendedActions.map((action, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-emerald-400 font-bold">•</span>
                    <span>{action}</span>
                  </li>
                ))}
              </ul>
            </GlassCard>
          </div>
        </div>
      </div>

      {/* Image Fullscreen Zoom Modal */}
      {isZoomModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setIsZoomModalOpen(false)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] bg-slate-900 rounded-2xl overflow-hidden border border-white/10 shadow-2xl p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-3 border-b border-white/10">
              <span className="text-sm font-bold text-white truncate max-w-md">
                {activeClassification.fileName}
              </span>
              <button
                onClick={() => setIsZoomModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={activeClassification.imageUrl}
                alt={activeClassification.fileName}
                className="max-h-[70vh] w-auto max-w-full object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
