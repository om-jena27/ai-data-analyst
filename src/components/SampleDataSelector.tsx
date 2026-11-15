'use client';

import React from 'react';
import { useData } from '@/context/DataContext';
import { SAMPLE_DATASETS } from '@/lib/sampleData';
import { SAMPLE_CLASSIFICATION_IMAGES } from '@/lib/sampleClassificationImages';
import { GlassCard } from './GlassCard';
import { Play, FileImage, Sparkles, Tag, ArrowRight } from 'lucide-react';

export const SampleDataSelector: React.FC = () => {
  const {
    loadSampleDataset,
    loadSampleImage,
    loadSampleClassification,
    currentDataset,
    activeImage,
    activeClassification,
    isAnalyzing,
    isAnalyzingImage,
    isClassifyingImage
  } = useData();

  const isBusy = isAnalyzing || isAnalyzingImage || isClassifyingImage;

  return (
    <div className="mt-8 max-w-5xl mx-auto space-y-6">
      {/* Top Section: Datasets & Vision Chart */}
      <div>
        <div className="text-center mb-4">
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
            Or try a sample dataset or chart image instantly
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Sample Datasets */}
          {SAMPLE_DATASETS.map((sample) => {
            const isSelected = currentDataset?.fileName.toLowerCase().includes(sample.id);

            return (
              <GlassCard
                key={sample.id}
                glow={isSelected ? 'cyan' : 'none'}
                className={`p-4 cursor-pointer text-left transition-all ${
                  isSelected
                    ? 'border-cyan-500/50 bg-cyan-500/10'
                    : 'hover:border-slate-400 dark:hover:border-slate-600'
                }`}
                onClick={() => !isBusy && loadSampleDataset(sample.id)}
              >
                <div className="flex items-start justify-between mb-2">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                    {sample.name}
                  </h4>
                  <div className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400">
                    <Play className="w-3.5 h-3.5 fill-current" />
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {sample.description}
                </p>
              </GlassCard>
            );
          })}

          {/* Vision AI Sample Image Card */}
          <GlassCard
            glow={activeImage ? 'cyan' : 'purple'}
            className={`p-4 cursor-pointer text-left transition-all border-dashed border-2 ${
              activeImage
                ? 'border-cyan-500/50 bg-cyan-500/10'
                : 'border-violet-500/40 hover:border-violet-400 bg-violet-500/5'
            }`}
            onClick={() => !isBusy && loadSampleImage()}
          >
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                  Sample Chart OCR
                </h4>
              </div>
              <div className="p-1.5 rounded-lg bg-violet-500/20 text-violet-400">
                <FileImage className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Test Vision AI with a sample revenue chart screenshot. Extracts data into interactive charts!
            </p>
          </GlassCard>
        </div>
      </div>

      {/* New Section: Multi-Domain Image Classification Showcase */}
      <GlassCard className="p-5 border-violet-500/30 bg-gradient-to-br from-violet-500/5 via-cyan-500/5 to-transparent">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-violet-500/20 text-violet-400">
              <Tag className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Multi-Domain AI Image Classification
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Explore Top-5 predictions, domain taxonomy, and visual profiling across diverse image categories
              </p>
            </div>
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20">
            Interactive AI Studio
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SAMPLE_CLASSIFICATION_IMAGES.map((sample) => (
            <button
              key={sample.id}
              disabled={isBusy}
              onClick={() => loadSampleClassification(sample.id)}
              className="p-3 text-left rounded-xl bg-white/60 dark:bg-slate-900/60 hover:bg-white dark:hover:bg-slate-800 border border-slate-200 dark:border-white/10 hover:border-violet-400 transition group shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                    {sample.domain.split('&')[0]}
                  </span>
                  <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-violet-400 group-hover:translate-x-0.5 transition" />
                </div>
                <h5 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {sample.name}
                </h5>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                  {sample.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </GlassCard>
    </div>
  );
};
