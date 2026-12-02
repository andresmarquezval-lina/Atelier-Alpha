import { useRef, useState } from 'react';
import { CURATED_SHEETS } from './data/curatedSheets';
import { ControlDeck, type DeckMode } from './components/ControlDeck';
import { WorksheetStage } from './components/WorksheetStage';
import type {
  BelgianRegion,
  FleLevel,
  InstructionLanguageCode,
  PedagogicalSheet,
  SupportType,
} from './types/lesson';

export default function App() {
  const [sheets, setSheets] = useState<PedagogicalSheet[]>(CURATED_SHEETS);
  const [activeSheetId, setActiveSheetId] = useState<string>(
    CURATED_SHEETS[0].id
  );
  const [deckMode, setDeckMode] = useState<DeckMode>('library');
  const [selectedLanguages, setSelectedLanguages] = useState<
    InstructionLanguageCode[]
  >(['ar', 'uk']);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  const topicInputRef = useRef<HTMLInputElement | null>(null);

  const activeSheet =
    sheets.find((s) => s.id === activeSheetId) || sheets[0];

  const handleToggleLanguage = (code: InstructionLanguageCode) => {
    setSelectedLanguages((prev) =>
      prev.includes(code)
        ? prev.filter((item) => item !== code)
        : [...prev, code]
    );
  };

  const handleOpenGenerator = () => {
    setDeckMode('generator');
    setTimeout(() => {
      topicInputRef.current?.focus();
    }, 50);
  };

  const handleGenerateSheet = async (params: {
    topic: string;
    level: FleLevel;
    region: BelgianRegion;
    supportType: SupportType;
    languages: InstructionLanguageCode[];
    customNotes: string;
  }) => {
    setIsGenerating(true);
    setGenerationError(null);

    try {
      const response = await fetch('/api/generate-sheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || 'Une erreur est survenue lors de la génération.'
        );
      }

      const createdSheet = data.sheet as PedagogicalSheet;
      setSheets((prev) => [createdSheet, ...prev]);
      setActiveSheetId(createdSheet.id);
      setDeckMode('library');
    } catch (err) {
      setGenerationError(
        err instanceof Error
          ? err.message
          : 'Impossible de générer la fiche pour le moment.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const scrollToLanguages = () => {
    const el = document.getElementById('consignes-multilingues-panel');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: strictly 3 zones separated by gap-8 */}
      <header className="no-print bg-white border-b border-slate-200">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setDeckMode('library');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Atelier FLE Belgique
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => setDeckMode('library')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Fiches prêtes
            </button>
            <button
              type="button"
              onClick={handleOpenGenerator}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Créer une fiche
            </button>
            <button
              type="button"
              onClick={scrollToLanguages}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Consignes
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Imprimer
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleOpenGenerator}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Nouvelle fiche
            </button>
          </div>
        </div>
      </header>

      {/* Main Two-Zone Pedagogical Workspace */}
      <main
        id="top"
        className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col lg:flex-row items-start gap-8"
      >
        <ControlDeck
          mode={deckMode}
          onModeChange={setDeckMode}
          sheets={sheets}
          activeSheetId={activeSheetId}
          onSelectSheet={(id) => setActiveSheetId(id)}
          selectedLanguages={selectedLanguages}
          onToggleLanguage={handleToggleLanguage}
          onGenerateSheet={handleGenerateSheet}
          isGenerating={isGenerating}
          generationError={generationError}
          topicInputRef={topicInputRef}
        />

        <WorksheetStage
          sheet={activeSheet}
          selectedLanguages={selectedLanguages}
        />
      </main>

      <footer className="no-print border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            Atelier FLE Belgique · Ingénierie pédagogique Alpha, A0 et A1 pour la Wallonie et Bruxelles
          </span>
          <span>
            Règles Falc : phrases courtes, casse de phrase stricte, vocabulaire du quotidien
          </span>
        </div>
      </footer>
    </div>
  );
}
