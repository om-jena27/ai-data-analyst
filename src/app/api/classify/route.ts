import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { image, fileName, fileSize = 'Unknown', apiKey, provider = 'auto', model } = body;

    if (!image) {
      return NextResponse.json({ error: 'Missing required image parameter' }, { status: 400 });
    }

    const activeApiKey = apiKey || process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;

    // Parse image data URL / base64
    let mimeType = 'image/png';
    let base64Data = image;

    const dataUrlMatch = image.match(/^data:([a-zA-Z0-9\/\-+.]+);base64,(.+)$/);
    if (dataUrlMatch) {
      mimeType = dataUrlMatch[1];
      base64Data = dataUrlMatch[2];
    } else {
      const utf8Match = image.match(/^data:([a-zA-Z0-9\/\-+.]+);utf8,(.+)$/);
      if (utf8Match) {
        mimeType = utf8Match[1];
        base64Data = Buffer.from(decodeURIComponent(utf8Match[2]), 'utf-8').toString('base64');
      }
    }

    if (!activeApiKey) {
      return NextResponse.json({ useLocalFallback: true, message: 'No API key provided' });
    }

    // Determine target provider
    let targetProvider = provider;
    if (targetProvider === 'auto') {
      if (activeApiKey.startsWith('AIza')) {
        targetProvider = 'gemini';
      } else if (activeApiKey.startsWith('sk-ant-')) {
        targetProvider = 'claude';
      } else if (activeApiKey.startsWith('gsk_')) {
        targetProvider = 'groq';
      } else if (activeApiKey.startsWith('ds-')) {
        targetProvider = 'deepseek';
      } else if (activeApiKey.startsWith('sk-')) {
        targetProvider = 'openai';
      } else {
        targetProvider = process.env.GEMINI_API_KEY ? 'gemini' : 'openai';
      }
    }

    const promptText = `You are DataPulse AI's elite Computer Vision & Image Classification Engine.
Examine this image carefully. Base every claim only on visible content.
Ignore the file name: it may be wrong or misleading and is not evidence.

Perform an exhaustive, multi-tier classification of this image:
1. Determine the top-level Domain (e.g. "Data & Analytics", "Financial & Documents", "Healthcare & Medical", "Retail & Commerce", "Nature & Wildlife", "Architecture & Urban", "Consumer Electronics", "Transportation & Vehicles", etc.).
2. Determine the Primary Category and Subcategory.
3. Compute the primary class label and a calibrated Top-5 ranked prediction distribution where confidence scores are percentages summing to 100%. Calibration rules: do not exceed 90 unless the subject is unambiguous and fully visible; if the image is blurry, cropped, ambiguous or could fit several classes, keep the top confidence below 60 and include an "Uncertain / other" prediction with the remaining probability. Never invent text, numbers or labels you cannot actually read.
4. Extract 4-6 semantic hashtags/tags.
5. Identify visual characteristics: brightness (Dark | Balanced | Vibrant | High Brightness), contrast (Soft | Standard | High Dynamic Range), complexity (Minimalist | Moderate | Intricate), and dominant color hex codes.
6. Provide an analytical explanation of visual evidence (geometric shapes, textures, edge distribution, colors, text labels, UI or document structure).
7. List 3 potential practical use cases and 2 recommended next actions.

You must respond ONLY with a valid, clean JSON object matching this exact schema:
{
  "domain": "Domain Name",
  "primaryCategory": "Primary Category",
  "primarySubcategory": "Primary Subcategory",
  "confidenceScore": 62.0,
  "topPredictions": [
    { "label": "Top Predicted Class", "confidence": 62.0, "category": "Category", "description": "Key visual evidence" },
    { "label": "Secondary Candidate", "confidence": 18.0, "category": "Category", "description": "Alternative possibility" },
    { "label": "Candidate 3", "confidence": 10.0, "category": "Category", "description": "Alternative possibility" },
    { "label": "Candidate 4", "confidence": 6.0, "category": "Category", "description": "Alternative possibility" },
    { "label": "Uncertain / other", "confidence": 4.0, "category": "Category", "description": "Alternative possibility" }
  ],
  "tags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"],
  "visualCharacteristics": {
    "brightness": "Balanced",
    "contrast": "Standard",
    "complexity": "Moderate",
    "dominantColors": ["#06b6d4", "#3b82f6", "#10b981"]
  },
  "explanation": "2-3 sentences explaining visual reasons for this classification.",
  "potentialUseCases": [
    "Use case 1",
    "Use case 2",
    "Use case 3"
  ],
  "recommendedActions": [
    "Recommended action 1",
    "Recommended action 2"
  ]
}`;

    // 1. Google Gemini Vision
    if (targetProvider === 'gemini') {
      const targetModel = model || 'gemini-1.5-flash';
      let geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent?key=${activeApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: promptText },
                  {
                    inlineData: {
                      mimeType: mimeType,
                      data: base64Data
                    }
                  }
                ]
              }
            ],
            generationConfig: {
              temperature: 0.15,
              responseMimeType: 'application/json'
            }
          })
        }
      );

      // Fallback to gemini-2.0-flash if needed
      if (!geminiRes.ok && targetModel === 'gemini-1.5-flash') {
        geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${activeApiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: promptText },
                    {
                      inlineData: {
                        mimeType: mimeType,
                        data: base64Data
                      }
                    }
                  ]
                }
              ],
              generationConfig: {
                temperature: 0.15,
                responseMimeType: 'application/json'
              }
            })
          }
        );
      }

      if (!geminiRes.ok) {
        const errJson = await geminiRes.json().catch(() => ({}));
        const errMsg = errJson?.error?.message || `Gemini API returned HTTP status ${geminiRes.status}`;
        return NextResponse.json({ error: `Google Gemini Classification Error: ${errMsg}`, provider: 'gemini' }, { status: 400 });
      }

      const data = await geminiRes.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText) {
        const parsed = parseClassificationJsonResponse(rawText);
        return NextResponse.json({ success: true, classification: parsed, providerUsed: `Google Gemini (${targetModel})` });
      }
    }

    // 2. OpenAI GPT-4o / GPT-4o-mini Vision
    if (targetProvider === 'openai') {
      const targetModel = model || 'gpt-4o-mini';
      const openAiRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeApiKey}`
        },
        body: JSON.stringify({
          model: targetModel,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: promptText },
                {
                  type: 'image_url',
                  image_url: {
                    url: `data:${mimeType};base64,${base64Data}`,
                    detail: 'high'
                  }
                }
              ]
            }
          ]
        })
      });

      if (!openAiRes.ok) {
        const errJson = await openAiRes.json().catch(() => ({}));
        const errMsg = errJson?.error?.message || `OpenAI API returned HTTP status ${openAiRes.status}`;
        return NextResponse.json({ error: `OpenAI Vision Error: ${errMsg}`, provider: 'openai' }, { status: 400 });
      }

      const data = await openAiRes.json();
      const rawText = data.choices?.[0]?.message?.content;
      if (rawText) {
        const parsed = parseClassificationJsonResponse(rawText);
        return NextResponse.json({ success: true, classification: parsed, providerUsed: `OpenAI (${targetModel})` });
      }
    }

    // 3. Anthropic Claude Vision
    if (targetProvider === 'claude') {
      const targetModel = model || 'claude-3-5-haiku-20241022';
      const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': activeApiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: targetModel,
          max_tokens: 2048,
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'image',
                  source: {
                    type: 'base64',
                    media_type: mimeType,
                    data: base64Data
                  }
                },
                { type: 'text', text: promptText }
              ]
            }
          ]
        })
      });

      if (!claudeRes.ok) {
        const errJson = await claudeRes.json().catch(() => ({}));
        const errMsg = errJson?.error?.message || `Claude API returned HTTP status ${claudeRes.status}`;
        return NextResponse.json({ error: `Claude Vision Error: ${errMsg}`, provider: 'claude' }, { status: 400 });
      }

      const data = await claudeRes.json();
      const rawText = data.content?.[0]?.text;
      if (rawText) {
        const parsed = parseClassificationJsonResponse(rawText);
        return NextResponse.json({ success: true, classification: parsed, providerUsed: `Anthropic Claude (${targetModel})` });
      }
    }

    // 4. Groq Vision
    if (targetProvider === 'groq') {
      const targetModel = model || 'llama-3.2-11b-vision-preview';
      const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeApiKey}`
        },
        body: JSON.stringify({
          model: targetModel,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: promptText },
                {
                  type: 'image_url',
                  image_url: {
                    url: `data:${mimeType};base64,${base64Data}`
                  }
                }
              ]
            }
          ]
        })
      });

      if (!groqRes.ok) {
        const errJson = await groqRes.json().catch(() => ({}));
        const errMsg = errJson?.error?.message || `Groq API returned HTTP status ${groqRes.status}`;
        return NextResponse.json({ error: `Groq Vision Error: ${errMsg}`, provider: 'groq' }, { status: 400 });
      }

      const data = await groqRes.json();
      const rawText = data.choices?.[0]?.message?.content;
      if (rawText) {
        const parsed = parseClassificationJsonResponse(rawText);
        return NextResponse.json({ success: true, classification: parsed, providerUsed: `Groq Vision (${targetModel})` });
      }
    }

    return NextResponse.json({ useLocalFallback: true, message: `Provider ${targetProvider} requested local fallback` });
  } catch (err: any) {
    console.error('Classification Route Exception:', err);
    return NextResponse.json({ useLocalFallback: true, error: err.message || 'Internal server error' });
  }
}

function parseClassificationJsonResponse(text: string): any {
  try {
    const cleaned = text
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    return normalizeClassification(JSON.parse(cleaned));
  } catch {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return normalizeClassification(JSON.parse(jsonMatch[0]));
    }
    throw new Error('Could not parse JSON classification payload');
  }
}

/**
 * Enforce calibrated confidences server-side regardless of provider:
 * clamp 0-100, drop duplicate/invalid labels, sort descending, cap the top
 * score at 95 (vision-model self-confidence is uncalibrated), move any
 * excess into "Uncertain / other", rescale to sum 100, and set
 * confidenceScore to the actual top prediction.
 */
function normalizeClassification(cls: any): any {
  if (!cls || typeof cls !== 'object') return cls;
  const seen = new Set<string>();
  let predictions = (Array.isArray(cls.topPredictions) ? cls.topPredictions : [])
    .filter((p: any) => p && typeof p.label === 'string' && p.label.trim())
    .map((p: any) => ({
      ...p,
      label: p.label.trim(),
      confidence: Math.min(100, Math.max(0, Number(p.confidence) || 0)),
    }))
    .filter((p: any) => {
      const key = p.label.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a: any, b: any) => b.confidence - a.confidence);

  if (predictions.length === 0) {
    predictions = [{
      label: 'Uncertain / other', confidence: 100, category: 'Uncertain',
      description: 'No reliable prediction was returned',
    }];
  } else {
    const total = predictions.reduce((sum: number, p: any) => sum + p.confidence, 0) || 1;
    predictions = predictions.map((p: any) => ({ ...p, confidence: (p.confidence / total) * 100 }));
    if (predictions[0].confidence > 95) {
      const excess = predictions[0].confidence - 95;
      predictions[0] = { ...predictions[0], confidence: 95 };
      const idx = predictions.findIndex((p: any) => /uncertain|unknown|other/i.test(p.label));
      if (idx >= 0) predictions[idx] = { ...predictions[idx], confidence: predictions[idx].confidence + excess };
      else predictions.push({
        label: 'Uncertain / other', confidence: excess, category: 'Uncertain',
        description: 'Remaining probability: evidence does not justify higher confidence',
      });
      predictions.sort((a: any, b: any) => b.confidence - a.confidence);
    }
    predictions = predictions.map((p: any) => ({ ...p, confidence: Math.round(p.confidence * 10) / 10 }));
    const drift = Math.round((100 - predictions.reduce((sum: number, p: any) => sum + p.confidence, 0)) * 10) / 10;
    predictions[0] = { ...predictions[0], confidence: Math.round((predictions[0].confidence + drift) * 10) / 10 };
  }

  return { ...cls, topPredictions: predictions, confidenceScore: predictions[0].confidence };
}
