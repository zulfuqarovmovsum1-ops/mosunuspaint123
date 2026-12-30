import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Image as ImageIcon,
  Lightbulb,
  Loader2,
  Palette,
  Send,
  Upload,
  Wand2,
  Plus,
  ExternalLink,
} from 'lucide-react';
import type { PaletteGroup } from '../types/studio';

interface IdeaItem {
  title: string;
  concept: string;
  composition: string;
  lighting: string;
  recommendedBrushes: string[];
}

interface GeneratedPalette {
  name: string;
  rationale: string;
  colors: Array<{ hex: string; role: string }>;
}

interface AnalysisResult {
  summary: string;
  strengths: string[];
  improvements: Array<{ area: string; suggestion: string }>;
  suggestedColors: string[];
  nextStep: string;
}

interface AIAssistantPanelProps {
  getCanvasSnapshot: () => string;
  onSelectColor: (hex: string) => void;
  onSavePalette: (palette: PaletteGroup) => void;
  onSendToReference: (dataUrl: string) => void;
  onImportAsLayer: (dataUrl: string, name: string) => void;
}

type AITab = 'ideas' | 'palettes' | 'coach' | 'analyze' | 'reference';

export function AIAssistantPanel({
  getCanvasSnapshot,
  onSelectColor,
  onSavePalette,
  onSendToReference,
  onImportAsLayer,
}: AIAssistantPanelProps) {
  const [tab, setTab] = useState<AITab>('ideas');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ideas state
  const [ideaTheme, setIdeaTheme] = useState('');
  const [ideaStyle, setIdeaStyle] = useState('Painterly Concept Art');
  const [ideas, setIdeas] = useState<IdeaItem[]>([]);

  // Palette state
  const [paletteDesc, setPaletteDesc] = useState('');
  const [harmony, setHarmony] = useState('balanced');
  const [palettes, setPalettes] = useState<GeneratedPalette[]>([]);

  // Coach state
  const [question, setQuestion] = useState('');
  const [attachCanvas, setAttachCanvas] = useState(true);
  const [coachAnswer, setCoachAnswer] = useState('');

  // Analyze state
  const [analyzeFocus, setAnalyzeFocus] = useState('composition, lighting & value contrast');
  const [uploadedImg, setUploadedImg] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  // Reference image state
  const [refPrompt, setRefPrompt] = useState('');
  const [refAspect, setRefAspect] = useState<'1:1' | '3:4' | '4:3' | '16:9'>('4:3');
  const [refImage, setRefImage] = useState<string | null>(null);

  async function callApi<T>(url: string, body: Record<string, unknown>): Promise<T | null> {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setError(
          res.status === 404 || res.status === 405
            ? 'AI köməkçi yalnız server rejimində işləyir. Çəkmə, fırçalar, qatlar, rənglər və ixrac bu saytda tam işləyir.'
            : `Request failed (${res.status}).`
        );
        return null;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || `Request failed (${res.status}).`);
        return null;
      }
      return data as T;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error calling AI service.');
      return null;
    } finally {
      setLoading(false);
    }
  }

  const handleGenerateIdeas = async () => {
    const res = await callApi<{ ideas: IdeaItem[] }>('/api/ai/ideas', {
      theme: ideaTheme,
      style: ideaStyle,
    });
    if (res?.ideas) setIdeas(res.ideas);
  };

  const handleGeneratePalettes = async () => {
    const res = await callApi<{ palettes: GeneratedPalette[] }>('/api/ai/palette', {
      description: paletteDesc,
      harmony,
    });
    if (res?.palettes) setPalettes(res.palettes);
  };

  const handleAskCoach = async () => {
    if (!question.trim()) return;
    const res = await callApi<{ answer: string }>('/api/ai/technique', {
      question,
      imageDataUrl: attachCanvas ? getCanvasSnapshot() : '',
    });
    if (res?.answer) setCoachAnswer(res.answer);
  };

  const handleAnalyze = async (source: 'canvas' | 'upload') => {
    const imageDataUrl = source === 'upload' && uploadedImg ? uploadedImg : getCanvasSnapshot();
    if (!imageDataUrl) {
      setError('No image available to analyze.');
      return;
    }
    const res = await callApi<AnalysisResult>('/api/ai/analyze', {
      imageDataUrl,
      focus: analyzeFocus,
    });
    if (res) setAnalysis(res);
  };

  const handleGenerateRef = async () => {
    if (!refPrompt.trim()) return;
    const res = await callApi<{ dataUrl: string }>('/api/ai/reference-image', {
      prompt: refPrompt,
      aspectRatio: refAspect,
    });
    if (res?.dataUrl) setRefImage(res.dataUrl);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setUploadedImg(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Tabs */}
      <div className="grid grid-cols-5 gap-0.5 p-2 border-b border-[#272C4F]">
        {(
          [
            { id: 'ideas', label: 'Ideas', icon: Lightbulb },
            { id: 'palettes', label: 'Colors', icon: Palette },
            { id: 'coach', label: 'Coach', icon: Wand2 },
            { id: 'analyze', label: 'Critique', icon: Upload },
            { id: 'reference', label: 'Ref Img', icon: ImageIcon },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTab(id);
              setError(null);
            }}
            className={`flex flex-col items-center gap-0.5 py-1.5 rounded-md text-[10px] font-medium transition-colors ${
              tab === id
                ? 'bg-[#2A2156] text-[#93C5FD]'
                : 'text-[#A4A9CC] hover:text-white hover:bg-[#1A1D36]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-y-auto studio-scroll p-3 space-y-3">
        {error && (
          <div className="p-2.5 rounded-lg bg-[#2C1B1E] border border-[#6E2D36] text-[#FCA5A5] text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {tab === 'ideas' && (
          <div className="space-y-2.5">
            <input
              type="text"
              value={ideaTheme}
              onChange={(e) => setIdeaTheme(e.target.value)}
              placeholder="Theme (e.g. misty harbor, lantern market)"
              className="w-full px-2.5 py-1.5 text-xs rounded-md bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)]"
            />
            <select
              value={ideaStyle}
              onChange={(e) => setIdeaStyle(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-md bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF]"
            >
              <option>Painterly Concept Art</option>
              <option>Watercolor Botanical</option>
              <option>Ink & Charcoal Portrait</option>
              <option>Editorial Illustration</option>
              <option>Pixel Art Scene</option>
            </select>
            <button
              type="button"
              disabled={loading}
              onClick={handleGenerateIdeas}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-white"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lightbulb className="w-3.5 h-3.5" />}
              Generate Ideas
            </button>

            <div className="space-y-2 pt-1">
              {ideas.map((idea, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-[#1A1D36] border border-[#272D39] space-y-1.5">
                  <div className="text-xs font-semibold text-[#F4F5FF]">{idea.title}</div>
                  <p className="text-[11px] text-[#B8C0CC] leading-relaxed">{idea.concept}</p>
                  <p className="text-[10px] text-[#A4A9CC]">Composition: {idea.composition}</p>
                  <p className="text-[10px] text-[#A4A9CC]">Lighting: {idea.lighting}</p>
                  <div className="text-[10px] text-[#93C5FD]">
                    Brushes: {idea.recommendedBrushes.join(' · ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'palettes' && (
          <div className="space-y-2.5">
            <input
              type="text"
              value={paletteDesc}
              onChange={(e) => setPaletteDesc(e.target.value)}
              placeholder="Mood or scene (e.g. rainy Kyoto dusk)"
              className="w-full px-2.5 py-1.5 text-xs rounded-md bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)]"
            />
            <select
              value={harmony}
              onChange={(e) => setHarmony(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-md bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF]"
            >
              <option value="balanced">Balanced</option>
              <option value="complementary">Complementary</option>
              <option value="analogous">Analogous</option>
              <option value="muted-earthy">Muted Earthy</option>
              <option value="high-contrast">High Contrast</option>
            </select>
            <button
              type="button"
              disabled={loading}
              onClick={handleGeneratePalettes}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-white"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Palette className="w-3.5 h-3.5" />}
              Suggest Palettes
            </button>

            <div className="space-y-2.5 pt-1">
              {palettes.map((pal, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-[#1A1D36] border border-[#272D39] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#F4F5FF] truncate">{pal.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        onSavePalette({
                          id: `ai-pal-${Date.now()}-${idx}`,
                          name: pal.name,
                          colors: pal.colors.map((c) => c.hex),
                          isCustom: true,
                        })
                      }
                      className="inline-flex items-center gap-1 text-[10px] text-[#60A5FA] hover:text-[#93C5FD] shrink-0"
                    >
                      <Plus className="w-3 h-3" />
                      Save
                    </button>
                  </div>
                  <div className="flex gap-1">
                    {pal.colors.map((c, ci) => (
                      <button
                        key={ci}
                        type="button"
                        onClick={() => onSelectColor(c.hex)}
                        title={`${c.role} (${c.hex}) — click to pick`}
                        className="flex-1 h-7 rounded border border-white/15 hover:scale-y-110 transition-transform"
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                  <p className="text-[10px] text-[#A4A9CC] leading-relaxed">{pal.rationale}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'coach' && (
          <div className="space-y-2.5">
            <textarea
              rows={3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about shading, perspective, brush settings, glazing, or composition..."
              className="w-full px-2.5 py-2 text-xs rounded-md bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)] resize-none"
            />
            <label className="flex items-center gap-2 text-[11px] text-[#A1AAB8] cursor-pointer">
              <input
                type="checkbox"
                checked={attachCanvas}
                onChange={(e) => setAttachCanvas(e.target.checked)}
                className="accent-[#3B82F6]"
              />
              Include current canvas snapshot
            </label>
            <button
              type="button"
              disabled={loading || !question.trim()}
              onClick={handleAskCoach}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-white"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              Ask Technique Coach
            </button>
            {coachAnswer && (
              <div className="p-2.5 rounded-lg bg-[#1A1D36] border border-[#272D39] text-[11px] text-[#D7DDE8] whitespace-pre-wrap leading-relaxed">
                {coachAnswer}
              </div>
            )}
          </div>
        )}

        {tab === 'analyze' && (
          <div className="space-y-2.5">
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <input
              type="text"
              value={analyzeFocus}
              onChange={(e) => setAnalyzeFocus(e.target.value)}
              placeholder="Critique focus"
              className="w-full px-2.5 py-1.5 text-xs rounded-md bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF]"
            />
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleAnalyze('canvas')}
                className="py-2 px-2 text-xs font-medium rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-white"
              >
                Analyze Canvas
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => uploadInputRef.current?.click()}
                className="py-2 px-2 text-xs font-medium rounded-lg bg-[#1A1D36] border border-[#272C4F] text-[#C6CDD8] hover:text-white"
              >
                Upload Art
              </button>
            </div>

            {uploadedImg && (
              <div className="space-y-1.5">
                <img
                  src={uploadedImg}
                  alt="Uploaded artwork preview"
                  className="w-full max-h-36 object-contain rounded-lg border border-[#272C4F] bg-[#0A0B14]"
                />
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleAnalyze('upload')}
                  className="w-full py-1.5 text-xs font-medium rounded-md bg-[#2A2156] hover:bg-[#2F394D] text-[#93C5FD]"
                >
                  Analyze Uploaded Image
                </button>
              </div>
            )}

            {loading && (
              <div className="flex items-center justify-center gap-2 py-4 text-xs text-[#A4A9CC]">
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing artwork...
              </div>
            )}

            {analysis && (
              <div className="space-y-2.5 p-2.5 rounded-lg bg-[#1A1D36] border border-[#272D39] text-[11px]">
                <p className="text-[#E2E8F0] leading-relaxed">{analysis.summary}</p>
                <div>
                  <div className="font-semibold text-[#86EFAC] mb-1">Strengths</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[#C6CDD8]">
                    {analysis.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-[#FCD34D] mb-1">Improvements</div>
                  <div className="space-y-1.5">
                    {analysis.improvements.map((imp, i) => (
                      <div key={i}>
                        <span className="font-medium text-[#F4F5FF]">{imp.area}: </span>
                        <span className="text-[#B8C0CC]">{imp.suggestion}</span>
                      </div>
                    ))}
                  </div>
                </div>
                {analysis.suggestedColors.length > 0 && (
                  <div className="flex gap-1">
                    {analysis.suggestedColors.map((hex, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => onSelectColor(hex)}
                        title={hex}
                        className="flex-1 h-5 rounded border border-white/15"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                )}
                <div className="pt-1 border-t border-[#272D39] text-[#93C5FD]">
                  Next step: {analysis.nextStep}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'reference' && (
          <div className="space-y-2.5">
            <textarea
              rows={3}
              value={refPrompt}
              onChange={(e) => setRefPrompt(e.target.value)}
              placeholder="Describe a study reference (e.g. ceramic teapot lit from the left on slate stone)"
              className="w-full px-2.5 py-2 text-xs rounded-md bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)] resize-none"
            />
            <div className="flex items-center gap-2">
              <select
                value={refAspect}
                onChange={(e) =>
                  setRefAspect(e.target.value as '1:1' | '3:4' | '4:3' | '16:9')
                }
                className="px-2.5 py-1.5 text-xs rounded-md bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF]"
              >
                <option value="1:1">1:1</option>
                <option value="4:3">4:3</option>
                <option value="3:4">3:4</option>
                <option value="16:9">16:9</option>
              </select>
              <button
                type="button"
                disabled={loading || !refPrompt.trim()}
                onClick={handleGenerateRef}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-white"
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageIcon className="w-3.5 h-3.5" />}
                Generate Reference
              </button>
            </div>

            {refImage && (
              <div className="space-y-2">
                <img
                  src={refImage}
                  alt="Generated reference"
                  className="w-full rounded-lg border border-[#272C4F] bg-[#0A0B14]"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSendToReference(refImage)}
                    className="inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium rounded-md bg-[#1A1D36] border border-[#272C4F] text-[#C6CDD8] hover:text-white"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Ref Window
                  </button>
                  <button
                    type="button"
                    onClick={() => onImportAsLayer(refImage, 'Reference Layer')}
                    className="py-1.5 text-[11px] font-medium rounded-md bg-[#2A2156] text-[#93C5FD] hover:bg-[#342869]"
                  >
                    Add as Layer
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
