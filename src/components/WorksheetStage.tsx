import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckSquare,
  Ear,
  Eye,
  Link2,
  MessageCircle,
  Printer,
  RotateCcw,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { BUILTIN_VERB_TRANSLATIONS } from '../data/languages';
import type {
  InstructionLanguageCode,
  MultilingualVerbTranslation,
  PedagogicalSheet,
} from '../types/lesson';
import { speakFrench, stopFrenchSpeech } from '../utils/speech';
import { VisualIcon } from './VisualIcon';

interface WorksheetStageProps {
  sheet: PedagogicalSheet;
  selectedLanguages: InstructionLanguageCode[];
}

function deterministicShuffle<T>(items: T[], seedKey: string): T[] {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedKey.length; i++) {
    seed = (seed * 31 + seedKey.charCodeAt(i)) % 100000;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function WorksheetStage({
  sheet,
  selectedLanguages,
}: WorksheetStageProps) {
  const [viewMode, setViewMode] = useState<'teacher' | 'learner'>('teacher');
  const [slowAudio, setSlowAudio] = useState<boolean>(
    sheet.level === 'Alpha' || sheet.level === 'A0'
  );
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);

  // Interactive Matching state
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<Record<string, boolean>>({});
  const [matchingMessage, setMatchingMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  // Interactive Comprehension state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>(
    {}
  );

  // Reset interactive states when sheet changes
  useEffect(() => {
    setSelectedLeftId(null);
    setMatchedIds({});
    setMatchingMessage(null);
    setSelectedAnswers({});
    setImageError(false);
    setSlowAudio(sheet.level === 'Alpha' || sheet.level === 'A0');
    stopFrenchSpeech();
    setSpeakingKey(null);
  }, [sheet.id, sheet.level]);

  const shuffledRightPairs = useMemo(() => {
    return deterministicShuffle(sheet.activities.matching.pairs, sheet.id);
  }, [sheet.activities.matching.pairs, sheet.id]);

  // Combine Gemini-provided multilingual translations with built-in translations for any toggled language
  const activeTranslations: MultilingualVerbTranslation[] = useMemo(() => {
    const map = new Map<
      InstructionLanguageCode,
      MultilingualVerbTranslation
    >();

    for (const item of sheet.multilingualInstructions || []) {
      map.set(item.languageCode, item);
    }

    return selectedLanguages.map((code) => {
      return map.get(code) || BUILTIN_VERB_TRANSLATIONS[code];
    });
  }, [selectedLanguages, sheet.multilingualInstructions]);

  const handleSpeak = (key: string, text: string) => {
    if (speakingKey === key) {
      stopFrenchSpeech();
      setSpeakingKey(null);
      return;
    }
    setSpeakingKey(key);
    speakFrench(text, {
      slow: slowAudio,
      onEnd: () => setSpeakingKey((curr) => (curr === key ? null : curr)),
    });
  };

  const handleSpeakTrigger = () => {
    if (speakingKey === 'trigger-all') {
      stopFrenchSpeech();
      setSpeakingKey(null);
      return;
    }

    const fullText =
      sheet.trigger.type === 'dialogue' && sheet.trigger.dialogueLines
        ? sheet.trigger.dialogueLines
            .map((line) => `${line.speaker} : ${line.text}`)
            .join('. ')
        : [
            sheet.trigger.title,
            ...(sheet.trigger.documentRows || []).map(
              (r) => `${r.label} : ${r.value}`
            ),
            sheet.trigger.documentFooter || '',
          ].join('. ');

    handleSpeak('trigger-all', fullText);
  };

  const handleRightMatchClick = (rightPairId: string) => {
    if (!selectedLeftId) {
      setMatchingMessage({
        ok: false,
        text: 'Choisissez d’abord un mot dans la colonne de gauche.',
      });
      return;
    }

    if (selectedLeftId === rightPairId) {
      setMatchedIds((prev) => ({ ...prev, [rightPairId]: true }));
      setSelectedLeftId(null);
      setMatchingMessage({
        ok: true,
        text: 'Bien relié. Continuez avec le mot suivant.',
      });
    } else {
      setMatchingMessage({
        ok: false,
        text: 'Pas encore. Lisez bien et essayez une autre phrase.',
      });
    }
  };

  const resetMatching = () => {
    setSelectedLeftId(null);
    setMatchedIds({});
    setMatchingMessage(null);
  };

  const matchedCount = Object.keys(matchedIds).length;
  const totalPairs = sheet.activities.matching.pairs.length;

  const correctComprehensionCount =
    sheet.activities.comprehension.questions.filter(
      (q) => selectedAnswers[q.id] === q.correctIndex
    ).length;
  const totalQuestions = sheet.activities.comprehension.questions.length;

  return (
    <div className="flex-1 min-w-0 space-y-5">
      {/* Workspace Toolbar (separate from top header) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('teacher')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'teacher'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Vue formateur
            </button>
            <button
              type="button"
              onClick={() => setViewMode('learner')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'learner'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Vue apprenant
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setSlowAudio(false)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                !slowAudio
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Vitesse normale
            </button>
            <button
              type="button"
              onClick={() => setSlowAudio(true)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                slowAudio
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Lecture lente Alpha
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSpeakTrigger}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            <span>
              {speakingKey === 'trigger-all'
                ? 'Arrêter la lecture'
                : 'Écouter le support'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Imprimer</span>
          </button>
        </div>
      </div>

      {/* Main Pedagogical Worksheet Paper */}
      <article className="print-sheet bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-10">
        {/* Header & Section 1: Objectif communicatif et citoyen */}
        <header className="space-y-6">
          {sheet.imagePath && !imageError && (
            <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 aspect-[16/7]">
              <img
                src={sheet.imagePath}
                alt={sheet.imageCaption || sheet.title}
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="w-full h-full object-cover"
              />
              {sheet.imageCaption && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/35 to-transparent px-5 py-3">
                  <p className="text-xs text-white/95">
                    {sheet.imageCaption}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Niveau {sheet.level}</span>
              <span aria-hidden="true">·</span>
              <span>{sheet.region}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {sheet.durationMinutes} min
              </span>
              <span aria-hidden="true">·</span>
              <span>{sheet.theme}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 text-balance">
              {sheet.title}
            </h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="text-xs font-semibold text-blue-800">
                1. Objectif communicatif
              </p>
              <p className="text-base text-slate-900 leading-relaxed">
                {sheet.objective.communicative}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="text-xs font-semibold text-amber-800">
                Objectif citoyen en Belgique
              </p>
              <p className="text-base text-slate-900 leading-relaxed">
                {sheet.objective.citizenship}
              </p>
            </div>
          </div>
        </header>

        {/* Section 2: Vocabulaire clé */}
        <section className="pt-8 border-t border-slate-200 space-y-5 print-break-avoid">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Ear className="w-5 h-5 text-blue-700" aria-hidden="true" />
              <h2 className="text-xl font-semibold text-slate-900">
                2. Vocabulaire clé
              </h2>
            </div>
            <p className="text-sm text-slate-600">
              Écoutez et répétez les mots importants.
            </p>
          </div>

          {activeTranslations.length > 0 && (
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5">
              {activeTranslations.map((tr) => (
                <span key={tr.languageCode} dir={tr.dir}>
                  <span className="font-medium text-slate-700">
                    {tr.languageLabel} :{' '}
                  </span>
                  <span>{tr.listen}</span>
                </span>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sheet.vocabulary.map((item) => {
              const itemKey = `vocab-${item.id}`;
              const isSpeaking = speakingKey === itemKey;
              return (
                <div
                  key={item.id}
                  className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
                        <VisualIcon
                          iconKey={item.iconKey}
                          className="w-5 h-5"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleSpeak(
                            itemKey,
                            `${item.article} ${item.word}. ${item.exampleSentence}`
                          )
                        }
                        aria-label={`Écouter ${item.article} ${item.word}`}
                        className={`no-print inline-flex items-center justify-center w-10 h-10 rounded-lg border transition-colors cursor-pointer ${
                          isSpeaking
                            ? 'bg-blue-700 text-white border-blue-700'
                            : 'bg-white text-slate-600 border-slate-200 hover:text-blue-700 hover:border-blue-300'
                        }`}
                      >
                        <Volume2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <p className="text-base font-semibold text-slate-900">
                      <span className="text-blue-700 font-medium">
                        {item.article}
                        {item.article.endsWith('’') ||
                        item.article.endsWith("'")
                          ? ''
                          : ' '}
                      </span>
                      <span>{item.word}</span>
                    </p>

                    <p className="text-sm text-slate-700 leading-relaxed">
                      {item.exampleSentence}
                    </p>
                  </div>

                  {viewMode === 'teacher' && (
                    <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                      {item.visualCue}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 3: Support déclencheur */}
        <section className="pt-8 border-t border-slate-200 space-y-5 print-break-avoid">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {sheet.trigger.type === 'dialogue' ? (
                <Ear className="w-5 h-5 text-blue-700" aria-hidden="true" />
              ) : (
                <Eye className="w-5 h-5 text-blue-700" aria-hidden="true" />
              )}
              <h2 className="text-xl font-semibold text-slate-900">
                3. {sheet.trigger.title}
              </h2>
            </div>
            <p className="text-sm text-slate-600">
              {sheet.trigger.type === 'dialogue'
                ? 'Écoutez et lisez le dialogue.'
                : 'Lisez ce document simple.'}
            </p>
          </div>

          <p className="text-sm text-slate-600">{sheet.trigger.contextNote}</p>

          {activeTranslations.length > 0 && (
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5">
              {activeTranslations.map((tr) => (
                <span key={tr.languageCode} dir={tr.dir}>
                  <span className="font-medium text-slate-700">
                    {tr.languageLabel} :{' '}
                  </span>
                  <span>
                    {sheet.trigger.type === 'dialogue'
                      ? `${tr.listen} / ${tr.read}`
                      : tr.read}
                  </span>
                </span>
              ))}
            </div>
          )}

          {sheet.trigger.type === 'dialogue' && sheet.trigger.dialogueLines ? (
            <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
              {sheet.trigger.dialogueLines.map((line, index) => {
                const lineKey = `line-${index}`;
                const isSpeaking = speakingKey === lineKey;
                return (
                  <div
                    key={`${line.speaker}-${index}`}
                    className={`flex items-start justify-between gap-4 px-5 py-4 transition-colors ${
                      isSpeaking ? 'bg-blue-50/70' : 'bg-white'
                    }`}
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-slate-600">
                        <span>{line.speaker}</span>
                        {line.role && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="font-normal text-slate-500">
                              {line.role}
                            </span>
                          </>
                        )}
                      </p>
                      <p className="text-base text-slate-900 leading-relaxed">
                        {line.text}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSpeak(lineKey, line.text)}
                      aria-label={`Écouter la réplique de ${line.speaker}`}
                      className={`no-print shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-lg border transition-colors cursor-pointer ${
                        isSpeaking
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-white text-slate-600 border-slate-200 hover:text-blue-700 hover:border-blue-300'
                      }`}
                    >
                      <Volume2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/50">
              <div className="divide-y divide-slate-200">
                {(sheet.trigger.documentRows || []).map((row, idx) => (
                  <div
                    key={`${row.label}-${idx}`}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 px-5 py-3.5 bg-white"
                  >
                    <div className="text-sm font-semibold text-slate-700">
                      {row.label}
                    </div>
                    <div className="sm:col-span-2 text-base text-slate-900">
                      {row.value}
                    </div>
                  </div>
                ))}
              </div>
              {sheet.trigger.documentFooter && (
                <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 text-sm font-medium text-slate-800">
                  {sheet.trigger.documentFooter}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Section 4: Activités progressives */}
        <section className="pt-8 border-t border-slate-200 space-y-8">
          <h2 className="text-xl font-semibold text-slate-900">
            4. Activités progressives
          </h2>

          {/* Activité 1 : Reliez */}
          <div className="space-y-4 print-break-avoid">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-blue-700" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-slate-900">
                    Activité 1 · {sheet.activities.matching.instruction}
                  </h3>
                </div>
                {viewMode === 'teacher' && (
                  <p className="text-xs text-slate-500">
                    {sheet.activities.matching.visualCue}
                  </p>
                )}
              </div>

              <div className="no-print flex items-center gap-3">
                <span className="text-xs font-mono-tabular text-slate-600">
                  {matchedCount} / {totalPairs} reliés
                </span>
                <button
                  type="button"
                  onClick={resetMatching}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Recommencer</span>
                </button>
              </div>
            </div>

            {activeTranslations.length > 0 && (
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5">
                {activeTranslations.map((tr) => (
                  <span key={tr.languageCode} dir={tr.dir}>
                    <span className="font-medium text-slate-700">
                      {tr.languageLabel} :{' '}
                    </span>
                    <span>{tr.match}</span>
                  </span>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2.5">
                {sheet.activities.matching.pairs.map((pair) => {
                  const isMatched = Boolean(matchedIds[pair.id]);
                  const isSelected = selectedLeftId === pair.id;
                  return (
                    <button
                      key={`left-${pair.id}`}
                      type="button"
                      disabled={isMatched}
                      onClick={() => {
                        setSelectedLeftId(pair.id);
                        setMatchingMessage(null);
                      }}
                      className={`w-full text-left px-4 py-3 rounded-lg border text-sm font-medium transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                        isMatched
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                          : isSelected
                          ? 'bg-blue-50 border-blue-600 text-blue-900 ring-2 ring-blue-600/20'
                          : 'bg-white border-slate-200 text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <span>{pair.leftText}</span>
                      {isMatched && (
                        <Check
                          className="w-4 h-4 text-emerald-700 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                {shuffledRightPairs.map((pair) => {
                  const isMatched = Boolean(matchedIds[pair.id]);
                  return (
                    <button
                      key={`right-${pair.id}`}
                      type="button"
                      disabled={isMatched}
                      onClick={() => handleRightMatchClick(pair.id)}
                      className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                        isMatched
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-medium'
                          : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <span>{pair.rightText}</span>
                      {isMatched && (
                        <Check
                          className="w-4 h-4 text-emerald-700 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {matchingMessage && (
              <div
                className={`no-print inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border ${
                  matchingMessage.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                {matchingMessage.ok ? (
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <X className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{matchingMessage.text}</span>
              </div>
            )}
          </div>

          {/* Activité 2 : Cochez */}
          <div className="pt-6 border-t border-slate-200 space-y-4 print-break-avoid">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <CheckSquare
                    className="w-4 h-4 text-blue-700"
                    aria-hidden="true"
                  />
                  <h3 className="text-base font-semibold text-slate-900">
                    Activité 2 · {sheet.activities.comprehension.instruction}
                  </h3>
                </div>
                {viewMode === 'teacher' && (
                  <p className="text-xs text-slate-500">
                    {sheet.activities.comprehension.visualCue}
                  </p>
                )}
              </div>

              <span className="no-print text-xs font-mono-tabular text-slate-600">
                {correctComprehensionCount} / {totalQuestions} réponses justes
              </span>
            </div>

            {activeTranslations.length > 0 && (
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5">
                {activeTranslations.map((tr) => (
                  <span key={tr.languageCode} dir={tr.dir}>
                    <span className="font-medium text-slate-700">
                      {tr.languageLabel} :{' '}
                    </span>
                    <span>{tr.tick}</span>
                  </span>
                ))}
              </div>
            )}

            <div className="space-y-4">
              {sheet.activities.comprehension.questions.map((q, qIdx) => {
                const chosenIndex = selectedAnswers[q.id];
                const hasAnswered = chosenIndex !== undefined;
                const isCorrect = chosenIndex === q.correctIndex;

                return (
                  <div
                    key={q.id}
                    className="p-4 rounded-xl border border-slate-200 bg-white space-y-3"
                  >
                    <p className="text-sm sm:text-base font-semibold text-slate-900">
                      <span className="font-mono-tabular text-blue-700 mr-2">
                        {qIdx + 1}.
                      </span>
                      <span>{q.question}</span>
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {q.options.map((opt, optIdx) => {
                        const isChosen = chosenIndex === optIdx;
                        const isOptionCorrect =
                          hasAnswered && optIdx === q.correctIndex;
                        const isOptionWrong =
                          hasAnswered && isChosen && optIdx !== q.correctIndex;

                        return (
                          <button
                            key={`${q.id}-${optIdx}`}
                            type="button"
                            onClick={() =>
                              setSelectedAnswers((prev) => ({
                                ...prev,
                                [q.id]: optIdx,
                              }))
                            }
                            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border text-sm text-left transition-colors cursor-pointer ${
                              isOptionCorrect
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-medium'
                                : isOptionWrong
                                ? 'bg-amber-50 border-amber-300 text-amber-900'
                                : isChosen
                                ? 'bg-blue-50 border-blue-600 text-blue-900'
                                : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                            }`}
                          >
                            {isChosen ? (
                              <CheckSquare
                                className="w-4 h-4 shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <Square
                                className="w-4 h-4 shrink-0 text-slate-400"
                                aria-hidden="true"
                              />
                            )}
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    {hasAnswered && (
                      <p
                        className={`no-print text-xs font-medium flex items-center gap-1.5 ${
                          isCorrect ? 'text-emerald-800' : 'text-amber-800'
                        }`}
                      >
                        {isCorrect ? (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {isCorrect
                            ? q.feedbackText
                            : 'Regardez encore le support au-dessus et essayez à nouveau.'}
                        </span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Activité 3 : Parlez (Mise en situation orale) */}
          <div className="pt-6 border-t border-slate-200 space-y-4 print-break-avoid">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <MessageCircle
                  className="w-4 h-4 text-blue-700"
                  aria-hidden="true"
                />
                <h3 className="text-base font-semibold text-slate-900">
                  Activité 3 · {sheet.activities.oralRoleplay.instruction}
                </h3>
              </div>
              {viewMode === 'teacher' && (
                <p className="text-xs text-slate-500">
                  {sheet.activities.oralRoleplay.visualCue}
                </p>
              )}
              <p className="text-sm text-slate-700 pt-1">
                {sheet.activities.oralRoleplay.scenario}
              </p>
            </div>

            {activeTranslations.length > 0 && (
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5">
                {activeTranslations.map((tr) => (
                  <span key={tr.languageCode} dir={tr.dir}>
                    <span className="font-medium text-slate-700">
                      {tr.languageLabel} :{' '}
                    </span>
                    <span>{tr.speak}</span>
                  </span>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {sheet.activities.oralRoleplay.steps.map((step, idx) => {
                const stepKey = `roleplay-${idx}`;
                const isSpeaking = speakingKey === stepKey;
                return (
                  <div
                    key={`${step.speaker}-${idx}`}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-blue-800">
                        <span className="font-mono-tabular mr-1.5">
                          0{idx + 1}.
                        </span>
                        <span>{step.speaker}</span>
                      </p>
                      <p className="text-xs text-slate-600">{step.prompt}</p>
                      <p className="text-sm font-medium text-slate-900 leading-relaxed">
                        « {step.starter} »
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSpeak(stepKey, step.starter)}
                      className={`no-print inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        isSpeaking
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-white text-slate-700 border-slate-200 hover:text-blue-700 hover:border-blue-300'
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Écouter le modèle</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 5: Version multilingue des consignes */}
        {activeTranslations.length > 0 && (
          <section className="pt-8 border-t border-slate-200 space-y-4 print-break-avoid">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold text-slate-900">
                5. Version multilingue des consignes
              </h2>
              <p className="text-sm text-slate-600">
                Aide à la compréhension des consignes uniquement. Les exercices restent en français.
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                    <th className="py-3 px-4">Consigne en français</th>
                    {activeTranslations.map((tr) => (
                      <th key={tr.languageCode} className="py-3 px-4">
                        {tr.languageLabel}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {[
                    { fr: 'Écoutez', key: 'listen' as const },
                    { fr: 'Lisez', key: 'read' as const },
                    { fr: 'Reliez les images et les mots', key: 'match' as const },
                    { fr: 'Cochez la bonne réponse', key: 'tick' as const },
                    { fr: 'Entourez le bon mot', key: 'circle' as const },
                    { fr: 'Complétez la phrase', key: 'complete' as const },
                    { fr: 'Parlez avec votre voisin', key: 'speak' as const },
                  ].map((row) => (
                    <tr key={row.key}>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {row.fr}
                      </td>
                      {activeTranslations.map((tr) => (
                        <td
                          key={`${row.key}-${tr.languageCode}`}
                          dir={tr.dir}
                          className="py-2.5 px-4 text-slate-700"
                        >
                          {tr[row.key]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Notes pour le formateur (Vue formateur uniquement) */}
        {viewMode === 'teacher' && sheet.teacherNotes?.length > 0 && (
          <footer className="pt-8 border-t border-slate-200 space-y-3 print-break-avoid">
            <div className="flex items-center gap-2">
              <BookOpen
                className="w-4 h-4 text-slate-600"
                aria-hidden="true"
              />
              <h2 className="text-sm font-semibold text-slate-800">
                Repères pour le formateur (Belgique francophone)
              </h2>
            </div>
            <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
              {sheet.teacherNotes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </footer>
        )}
      </article>
    </div>
  );
}
