import { useState, type FormEvent, type RefObject } from 'react';
import { Loader2, Plus, Sparkles } from 'lucide-react';
import { INSTRUCTION_LANGUAGES } from '../data/languages';
import type {
  BelgianRegion,
  FleLevel,
  InstructionLanguageCode,
  PedagogicalSheet,
  SupportType,
} from '../types/lesson';

export type DeckMode = 'library' | 'generator';

interface ControlDeckProps {
  mode: DeckMode;
  onModeChange: (mode: DeckMode) => void;
  sheets: PedagogicalSheet[];
  activeSheetId: string;
  onSelectSheet: (sheetId: string) => void;
  selectedLanguages: InstructionLanguageCode[];
  onToggleLanguage: (code: InstructionLanguageCode) => void;
  onGenerateSheet: (params: {
    topic: string;
    level: FleLevel;
    region: BelgianRegion;
    supportType: SupportType;
    languages: InstructionLanguageCode[];
    customNotes: string;
  }) => Promise<void>;
  isGenerating: boolean;
  generationError: string | null;
  topicInputRef: RefObject<HTMLInputElement | null>;
}

const TOPIC_SUGGESTIONS = [
  'Prendre le bus du TEC et acheter un ticket',
  'Trier les sacs poubelles et les déchets PMC',
  'Ouvrir un compte bancaire de base en Belgique',
  'Appeler la pharmacie de garde le dimanche',
];

export function ControlDeck({
  mode,
  onModeChange,
  sheets,
  activeSheetId,
  onSelectSheet,
  selectedLanguages,
  onToggleLanguage,
  onGenerateSheet,
  isGenerating,
  generationError,
  topicInputRef,
}: ControlDeckProps) {
  const [levelFilter, setLevelFilter] = useState<'Tous' | FleLevel>('Tous');
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState<FleLevel>('A0');
  const [region, setRegion] = useState<BelgianRegion>('Wallonie');
  const [supportType, setSupportType] = useState<SupportType>('dialogue');
  const [customNotes, setCustomNotes] = useState('');

  const filteredSheets =
    levelFilter === 'Tous'
      ? sheets
      : sheets.filter((sheet) => sheet.level === levelFilter);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || isGenerating) return;
    await onGenerateSheet({
      topic: topic.trim(),
      level,
      region,
      supportType,
      languages: selectedLanguages,
      customNotes: customNotes.trim(),
    });
  };

  return (
    <aside className="no-print w-full lg:w-[360px] shrink-0 space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div
          className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg"
          role="tablist"
          aria-label="Mode de travail"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'library'}
            onClick={() => onModeChange('library')}
            className={`px-3 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'library'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Fiches prêtes
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'generator'}
            onClick={() => onModeChange('generator')}
            className={`px-3 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'generator'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Créer une fiche
          </button>
        </div>

        {mode === 'library' ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Parcours Belgique francophone
              </h2>
              <span className="text-xs text-slate-500 font-mono-tabular">
                {filteredSheets.length} fiches
              </span>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['Tous', 'Alpha', 'A0', 'A1'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(lvl)}
                  className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    levelFilter === lvl
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
              {filteredSheets.map((sheet) => {
                const isActive = sheet.id === activeSheetId;
                return (
                  <button
                    key={sheet.id}
                    type="button"
                    onClick={() => onSelectSheet(sheet.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-blue-50/70'
                        : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <p
                      className={`text-sm font-semibold leading-snug ${
                        isActive ? 'text-blue-800' : 'text-slate-900'
                      }`}
                    >
                      {sheet.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      <span>{sheet.level}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{sheet.region}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{sheet.theme}</span>
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Concevoir un support Falc
              </h2>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Phrases courtes, casse de phrase stricte et vocabulaire belge du quotidien.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="fle-topic-input"
                className="block text-sm font-medium text-slate-800"
              >
                Situation concrète ou thème
              </label>
              <input
                ref={topicInputRef}
                id="fle-topic-input"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Ex. : Prendre le bus du TEC à Liège"
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                required
              />
              <div className="pt-1 space-y-1">
                <p className="text-xs text-slate-500">Idées rapides :</p>
                <div className="flex flex-wrap gap-1.5">
                  {TOPIC_SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setTopic(suggestion)}
                      className="text-left text-xs text-blue-700 hover:text-blue-900 hover:underline py-0.5 cursor-pointer"
                    >
                      + {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-700">
                  Niveau du groupe
                </span>
                <div className="flex gap-1 p-1 bg-slate-100 rounded-lg">
                  {(['Alpha', 'A0', 'A1'] as FleLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLevel(lvl)}
                      className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        level === lvl
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-700">
                  Ancrage régional
                </span>
                <div className="flex gap-1 p-1 bg-slate-100 rounded-lg">
                  {(['Wallonie', 'Bruxelles'] as BelgianRegion[]).map((reg) => (
                    <button
                      key={reg}
                      type="button"
                      onClick={() => setRegion(reg)}
                      className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        region === reg
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {reg}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-700">
                Support déclencheur
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setSupportType('dialogue')}
                  className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    supportType === 'dialogue'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Dialogue réaliste
                </button>
                <button
                  type="button"
                  onClick={() => setSupportType('document')}
                  className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    supportType === 'document'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Document simplifié
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="fle-notes-input"
                className="block text-xs font-medium text-slate-700"
              >
                Précision pédagogique (optionnel)
              </label>
              <textarea
                id="fle-notes-input"
                rows={2}
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="Ex. : Insister sur les nombres septante et nonante."
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            {generationError && (
              <div
                role="alert"
                className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg"
              >
                {generationError}
              </div>
            )}

            <button
              type="submit"
              disabled={isGenerating || topic.trim().length < 3}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-500 rounded-lg transition-colors cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Création de la fiche en cours...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Générer la fiche pédagogique</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>

      <div
        id="consignes-multilingues-panel"
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            Consignes multilingues
          </h3>
          <span className="text-xs text-slate-500 font-mono-tabular">
            {selectedLanguages.length} sélectionnées
          </span>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          Traduit uniquement les consignes des exercices. Tout le cours reste en français.
        </p>

        <div className="grid grid-cols-2 gap-2 pt-1">
          {INSTRUCTION_LANGUAGES.map((lang) => {
            const checked = selectedLanguages.includes(lang.code);
            return (
              <label
                key={lang.code}
                className={`flex items-center gap-2 px-3 py-2 text-xs rounded-lg border transition-colors cursor-pointer ${
                  checked
                    ? 'bg-blue-50/70 border-blue-300 text-blue-900 font-medium'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleLanguage(lang.code)}
                  className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span className="truncate">{lang.label}</span>
              </label>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onModeChange('generator')}
          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-slate-700 hover:text-slate-900 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Créer une autre fiche sur mesure</span>
        </button>
      </div>
    </aside>
  );
}
