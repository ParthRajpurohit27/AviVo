import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X,
  Heart,
  Sparkles,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Lightbulb,
  MessageCircle,
  Trophy,
  RotateCcw,
  Volume2,
} from 'lucide-react'
import TiltGlassCard from './TiltGlassCard'
import ParticleBurstCanvas from './ParticleBurstCanvas'
import {
  playTapClick,
  playCorrectChime,
  playWrongBuzz,
  playCelebrateFanfare,
  speakBengali,
} from '../utils/soundFx'
import { diagnoseMistake } from '../utils/adaptiveCoach'

function shuffleItems(arr) {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export default function LessonPlayer({
  lesson,
  hearts,
  showBengaliScript,
  adaptiveMode = 'balanced',
  onRecordAttempt,
  onDeductHeart,
  onRefillHearts,
  onCompleteLesson,
  onClose,
}) {
  const [queue, setQueue] = useState(() => lesson.questions)
  const [retriedIds, setRetriedIds] = useState([])
  const [qIndex, setQIndex] = useState(0)
  const [firstTryHits, setFirstTryHits] = useState(0)
  const [selectedTileIds, setSelectedTileIds] = useState([])
  const [selectedOptionId, setSelectedOptionId] = useState(null)
  const [status, setStatus] = useState('idle') // 'idle' | 'correct' | 'wrong'
  const [diagnosisNote, setDiagnosisNote] = useState('')
  const [showHint, setShowHint] = useState(() => adaptiveMode === 'supportive')
  const [finished, setFinished] = useState(false)

  const questions = queue
  const baseCount = lesson.questions.length
  const currentQ = questions[qIndex]

  // Build deterministic-per-question shuffled tile bank for Tap-the-Tiles
  const shuffledBank = useMemo(() => {
    if (!currentQ || currentQ.type !== 'tap-tiles') return []
    return shuffleItems([...currentQ.tiles, ...(currentQ.extraDistractors || [])])
  }, [currentQ])

  const selectedTiles = useMemo(
    () =>
      selectedTileIds
        .map((id) => shuffledBank.find((t) => t.id === id))
        .filter(Boolean),
    [selectedTileIds, shuffledBank]
  )

  const canCheck =
    status === 'idle' &&
    hearts > 0 &&
    (currentQ.type === 'tap-tiles' ? selectedTileIds.length > 0 : Boolean(selectedOptionId))

  const handleToggleTile = (tileId) => {
    if (status !== 'idle') return
    playTapClick()
    setSelectedTileIds((prev) =>
      prev.includes(tileId) ? prev.filter((id) => id !== tileId) : [...prev, tileId]
    )
  }

  const handleSelectOption = (optionId) => {
    if (status !== 'idle') return
    playTapClick()
    setSelectedOptionId(optionId)
  }

  const handleCheckAnswer = () => {
    if (!canCheck) return

    let isCorrect = false
    if (currentQ.type === 'tap-tiles') {
      const built = selectedTiles.map((t) => t.roman)
      isCorrect =
        built.length === currentQ.correctOrder.length &&
        built.every((val, i) => val === currentQ.correctOrder[i])
    } else {
      isCorrect = selectedOptionId === currentQ.correctId
    }

    if (isCorrect) {
      playCorrectChime()
      setStatus('correct')
      setDiagnosisNote('')
      if (!currentQ._isRetry) {
        setFirstTryHits((c) => c + 1)
      }
      onRecordAttempt?.({
        question: currentQ,
        lessonId: lesson.id,
        isCorrect: true,
        diagnosis: '',
      })
    } else {
      playWrongBuzz()
      const note = diagnoseMistake(currentQ, { selectedTiles, selectedOptionId })
      setDiagnosisNote(note)
      setStatus('wrong')
      onDeductHeart()
      onRecordAttempt?.({
        question: currentQ,
        lessonId: lesson.id,
        isCorrect: false,
        diagnosis: note,
      })

      // Queue this question once more at the end so the learner actually locks it in
      if (!currentQ._isRetry && !retriedIds.includes(currentQ.id)) {
        setRetriedIds((prev) => [...prev, currentQ.id])
        setQueue((prev) => [...prev, { ...currentQ, _isRetry: true }])
      }
    }
  }

  const handleNext = () => {
    playTapClick()
    if (qIndex + 1 < questions.length) {
      const nextQ = questions[qIndex + 1]
      setQIndex((i) => i + 1)
      setSelectedTileIds([])
      setSelectedOptionId(null)
      setStatus('idle')
      setDiagnosisNote('')
      setShowHint(adaptiveMode === 'supportive' || Boolean(nextQ?._isRetry))
    } else {
      const accuracy = Math.round((firstTryHits / Math.max(baseCount, 1)) * 100)
      const earnedXp = lesson.xpReward + (accuracy === 100 ? 15 : 0)
      setFinished(true)
      playCelebrateFanfare()
      onCompleteLesson({
        lessonId: lesson.id,
        worldId: lesson.worldId,
        earnedXp,
        accuracy,
        isPersonalised: Boolean(lesson.isPersonalised),
      })
    }
  }

  const accuracyPct = Math.round((firstTryHits / Math.max(baseCount, 1)) * 100)
  const progressPct = ((qIndex + (status !== 'idle' ? 1 : 0)) / Math.max(questions.length, 1)) * 100

  const getFeedbackAnswerText = () => {
    if (currentQ.type === 'tap-tiles') {
      return `${currentQ.fullRoman}${showBengaliScript ? ` (${currentQ.fullBn})` : ''}`
    }
    const rightOpt = currentQ.options.find((o) => o.id === currentQ.correctId)
    return rightOpt ? `${rightOpt.roman}${rightOpt.meaningHinglish ? ` — ${rightOpt.meaningHinglish}` : ''}` : ''
  }

  const filledOption =
    currentQ?.type === 'whatsapp-fill'
      ? currentQ.options.find((o) => o.id === selectedOptionId)
      : null

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#070514]/98 overflow-y-auto">
      <ParticleBurstCanvas active={finished} />

      {/* Top Bar */}
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-4">
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/25 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
          aria-label="Exit lesson"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Lesson Progress Bar */}
        <div className="flex-1">
          <div className="h-3 w-full overflow-hidden rounded-full border border-violet-400/20 bg-black/50">
            <motion.div
              animate={{ width: `${finished ? 100 : progressPct}%` }}
              transition={{ type: 'spring', stiffness: 220, damping: 26 }}
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-amber-400 shadow-[0_0_14px_rgba(139,92,246,0.75)]"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-300">
          <Heart className="h-4 w-4 fill-rose-500 text-rose-400" />
          <span>{hearts}</span>
        </div>
      </div>

      {/* Main Stage */}
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 pb-8">
        {finished ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 240, damping: 22 }}
          >
            <TiltGlassCard className="p-6 sm:p-8 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-violet-600 text-white shadow-[0_0_30px_rgba(251,191,36,0.45)]">
                <Trophy className="h-8 w-8" />
              </div>

              <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Lesson Complete!
              </h2>
              <p className="mt-1.5 text-sm text-violet-200/85">
                You completed <span className="font-semibold text-white">{lesson.title}</span>
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-amber-200/80">
                    XP Earned
                  </div>
                  <div className="mt-1 flex items-center justify-center gap-1.5 font-display text-2xl font-bold text-amber-300">
                    <Sparkles className="h-5 w-5" />
                    +{lesson.xpReward + (accuracyPct === 100 ? 15 : 0)}
                  </div>
                  {accuracyPct === 100 && (
                    <div className="mt-1 text-[11px] font-semibold text-amber-200">
                      Includes +15 Perfect Bonus!
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-emerald-200/80">
                    Accuracy
                  </div>
                  <div className="mt-1 font-display text-2xl font-bold text-emerald-300">
                    {accuracyPct}%
                  </div>
                  <div className="mt-1 text-[11px] text-emerald-200/80">
                    {firstTryHits}/{baseCount} first-try hits
                  </div>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-violet-400/20 bg-black/35 p-3.5 text-left text-xs text-slate-300">
                <span className="font-bold text-violet-300">Hinglish Bridge Takeaway: </span>
                {lesson.bridgeNote}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="btn-3d-primary mt-6 w-full rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 py-3.5 font-display text-sm font-bold text-white"
              >
                Continue Journey Map
              </button>
            </TiltGlassCard>
          </motion.div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${currentQ.id}-${currentQ._isRetry ? 'retry' : 'main'}`}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ type: 'spring', stiffness: 280, damping: 26 }}
              className="space-y-5"
            >
              {/* Out of Hearts Rescue Banner */}
              {hearts <= 0 && (
                <div className="obsidian-glass rounded-2xl border border-rose-400/40 bg-rose-950/35 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-rose-200">Out of Hearts!</div>
                    <div className="text-xs text-rose-200/80">
                      Refill your hearts for free anytime to keep practicing.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playTapClick()
                      onRefillHearts()
                    }}
                    className="btn-3d-primary flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-violet-600 px-3.5 py-2 text-xs font-bold text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Refill 5 Hearts
                  </button>
                </div>
              )}

              {/* Question Mode Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full border border-violet-400/25 bg-violet-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-violet-200">
                    {currentQ.type === 'tap-tiles' && '3D Tap-the-Tiles'}
                    {currentQ.type === 'script-spotter' && 'Script Spotter'}
                    {currentQ.type === 'vibe-check' && 'Vibe Check'}
                    {currentQ.type === 'whatsapp-fill' && 'Fill the WhatsApp Bubble'}
                  </span>
                  {currentQ._isRetry && (
                    <span className="rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                      Smart Retry
                    </span>
                  )}
                  {adaptiveMode === 'supportive' && !currentQ._isRetry && (
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-200">
                      Coach Assist
                    </span>
                  )}
                </div>
                <span className="text-xs font-semibold text-slate-400">
                  {qIndex + 1} of {questions.length}
                </span>
              </div>

              {/* 1. 3D TAP THE TILES */}
              {currentQ.type === 'tap-tiles' && (
                <div className="space-y-5">
                  <TiltGlassCard className="p-5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-violet-300/80">
                      Translate from Hinglish to Bengali
                    </div>
                    <h3 className="mt-1.5 font-display text-xl font-bold text-white sm:text-2xl">
                      “{currentQ.promptHinglish}”
                    </h3>

                    <button
                      type="button"
                      onClick={() => {
                        playTapClick()
                        setShowHint((h) => !h)
                      }}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      {showHint ? 'Hide Bridge Hint' : 'Show Hinglish Bridge Hint'}
                    </button>

                    {showHint && (
                      <div className="mt-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
                        {currentQ.bridgeHint}
                      </div>
                    )}
                  </TiltGlassCard>

                  {/* Selected Answer Tray */}
                  <div className="min-h-[78px] rounded-2xl border-2 border-dashed border-violet-400/30 bg-[#0D0926]/80 p-3 flex flex-wrap items-center gap-2.5">
                    {selectedTiles.length === 0 ? (
                      <span className="text-xs text-slate-400 mx-auto">
                        Tap the 3D Bengali word tiles below in order...
                      </span>
                    ) : (
                      selectedTiles.map((tile) => (
                        <motion.button
                          initial={{ scale: 0.92, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ duration: 0.12 }}
                          key={tile.id}
                          type="button"
                          disabled={status !== 'idle'}
                          onClick={() => handleToggleTile(tile.id)}
                          className="tile-3d rounded-xl border border-violet-300/45 bg-gradient-to-b from-[#2A1E6A] to-[#1A1247] px-3.5 py-2 text-center"
                        >
                          <div className="text-sm font-bold text-white">{tile.roman}</div>
                          {showBengaliScript && (
                            <div className="font-bengali text-[11px] text-violet-300">
                              {tile.bn}
                            </div>
                          )}
                        </motion.button>
                      ))
                    )}
                  </div>

                  {/* Shuffled Word Bank */}
                  <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                    {shuffledBank.map((tile) => {
                      const used = selectedTileIds.includes(tile.id)
                      return (
                        <button
                          key={tile.id}
                          type="button"
                          disabled={used || status !== 'idle'}
                          onClick={() => handleToggleTile(tile.id)}
                          className={`rounded-xl px-4 py-2.5 text-center transition ${
                            used
                              ? 'border border-violet-400/15 bg-white/[0.02] opacity-25 cursor-default'
                              : 'tile-3d border border-violet-400/35 bg-gradient-to-b from-[#1D154E] to-[#130D36] hover:border-violet-300/60'
                          }`}
                        >
                          <div className="text-sm font-bold text-white">{tile.roman}</div>
                          {showBengaliScript && (
                            <div className="font-bengali text-[11px] text-violet-300/90">
                              {tile.bn}
                            </div>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* 2. SCRIPT SPOTTER */}
              {currentQ.type === 'script-spotter' && (() => {
                const correctSpotterOpt = currentQ.options.find((o) => o.id === currentQ.correctId)
                return (
                  <div className="space-y-4">
                    <TiltGlassCard className="p-6 text-center">
                      <div className="text-xs font-semibold uppercase tracking-wider text-violet-300/80">
                        {currentQ.question}
                      </div>

                      <div className="mt-4 font-bengali text-3xl sm:text-4xl font-bold text-white drop-shadow-[0_0_20px_rgba(167,139,250,0.6)]">
                        {currentQ.cardBn}
                      </div>

                      {/* Compulsory ABCD Roman reading so learners never have to guess unread script */}
                      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                        <span className="rounded-xl border border-amber-400/35 bg-amber-500/15 px-3.5 py-1 text-sm font-extrabold text-amber-200">
                          {correctSpotterOpt?.roman || currentQ.cardPronounce}
                        </span>
                        <span className="rounded-full border border-violet-400/25 bg-black/35 px-3 py-1 text-xs font-medium text-violet-200">
                          Sound: {currentQ.cardPronounce}
                        </span>
                        <button
                          type="button"
                          onClick={() => speakBengali(currentQ.cardBn)}
                          className="inline-flex items-center gap-1 rounded-full border border-indigo-400/35 bg-indigo-500/20 px-2.5 py-1 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/35"
                          title="Listen pronunciation"
                        >
                          <Volume2 className="h-3.5 w-3.5" /> Listen
                        </button>
                      </div>
                    </TiltGlassCard>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {currentQ.options.map((opt) => {
                        const active = selectedOptionId === opt.id
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={status !== 'idle'}
                            onClick={() => handleSelectOption(opt.id)}
                            className={`tile-3d rounded-2xl p-4 text-left transition ${
                              active
                                ? 'border-2 border-amber-400 bg-gradient-to-br from-[#2B1D6E] to-[#171045]'
                                : 'border border-violet-400/25 bg-[#130D35]/90 hover:border-violet-300/50'
                            }`}
                          >
                            <div className="text-sm font-bold text-white">{opt.meaningHinglish}</div>
                            {status !== 'idle' && (
                              <div className="mt-1 text-xs font-semibold text-violet-300/90">
                                Bengali (ABCD): {opt.roman}
                              </div>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })()}

              {/* 3. VIBE CHECK */}
              {currentQ.type === 'vibe-check' && (
                <div className="space-y-4">
                  <TiltGlassCard className="p-5">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-violet-300">
                      <div className="flex items-center gap-2">
                        <MessageCircle className="h-4 w-4 text-emerald-400" />
                        <span>Incoming from {currentQ.senderName}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakBengali(currentQ.incomingBn || currentQ.incomingRoman)}
                        className="inline-flex items-center gap-1 rounded-full border border-indigo-400/35 bg-indigo-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-200 hover:bg-indigo-500/35"
                        title="Listen pronunciation"
                      >
                        <Volume2 className="h-3 w-3" /> Listen
                      </button>
                    </div>

                    <div className="mt-3 rounded-2xl rounded-tl-sm border border-violet-400/30 bg-[#1B144A] p-4 shadow-inner">
                      <div className="text-base font-bold text-white">{currentQ.incomingRoman}</div>
                      {showBengaliScript && (
                        <div className="mt-1 font-bengali text-sm text-violet-300">
                          {currentQ.incomingBn}
                        </div>
                      )}
                      <div className="mt-2 border-t border-white/10 pt-2 text-xs text-slate-300">
                        Hinglish: “{currentQ.incomingHinglish}”
                      </div>
                    </div>

                    <div className="mt-3 text-xs font-semibold text-violet-200">
                      {currentQ.question}
                    </div>
                  </TiltGlassCard>

                  <div className="space-y-2.5">
                    {currentQ.options.map((opt) => {
                      const active = selectedOptionId === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={status !== 'idle'}
                          onClick={() => handleSelectOption(opt.id)}
                          className={`tile-3d w-full rounded-2xl p-4 text-left transition ${
                            active
                              ? 'border-2 border-amber-400 bg-gradient-to-r from-[#2B1D6E] to-[#1A124C]'
                              : 'border border-violet-400/25 bg-[#130D35]/90 hover:border-violet-300/50'
                          }`}
                        >
                          <div className="text-sm font-bold text-white">{opt.roman}</div>
                          {showBengaliScript && (
                            <div className="font-bengali text-xs text-violet-300">{opt.bn}</div>
                          )}
                          <div className="mt-1 text-[11px] text-slate-400">
                            {opt.hinglishMeaning}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* 4. FILL THE WHATSAPP BUBBLE */}
              {currentQ.type === 'whatsapp-fill' && (
                <div className="space-y-4">
                  <TiltGlassCard className="p-5">
                    <div className="flex items-center justify-between text-xs text-emerald-300 font-semibold">
                      <span>WhatsApp • {currentQ.chatPartner}</span>
                      <span className="text-[10px] text-slate-400">Tap missing word</span>
                    </div>

                    {/* Outgoing WhatsApp-styled cosmic bubble */}
                    <div className="mt-3 ml-auto max-w-[92%] rounded-2xl rounded-tr-sm border border-emerald-400/30 bg-gradient-to-br from-[#123836] to-[#121D3D] p-4 shadow-lg">
                      <div className="text-base font-bold leading-relaxed text-white">
                        {currentQ.beforeBlankRoman}{' '}
                        <span
                          className={`inline-block min-w-[74px] rounded-lg px-2.5 py-0.5 text-center transition ${
                            filledOption
                              ? 'bg-violet-500/40 text-amber-200 border border-amber-300/50'
                              : 'border border-dashed border-amber-300/60 bg-black/30 text-amber-300/70'
                          }`}
                        >
                          {filledOption ? filledOption.roman : '_____'}
                        </span>{' '}
                        {currentQ.afterBlankRoman}
                      </div>

                      {showBengaliScript && (
                        <div className="mt-1.5 font-bengali text-sm text-emerald-200/90">
                          {currentQ.beforeBlankBn}{' '}
                          <span className="underline decoration-amber-300/70 underline-offset-4">
                            {filledOption ? filledOption.bn : '___'}
                          </span>{' '}
                          {currentQ.afterBlankBn}
                        </div>
                      )}

                      <div className="mt-2 border-t border-white/10 pt-2 text-xs text-slate-300">
                        Meaning: “{currentQ.hinglishMeaning}”
                      </div>
                    </div>
                  </TiltGlassCard>

                  <div className="grid grid-cols-2 gap-2.5">
                    {currentQ.options.map((opt) => {
                      const active = selectedOptionId === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={status !== 'idle'}
                          onClick={() => handleSelectOption(opt.id)}
                          className={`tile-3d rounded-2xl p-3.5 text-center transition ${
                            active
                              ? 'border-2 border-amber-400 bg-gradient-to-b from-[#2B1D6E] to-[#171045]'
                              : 'border border-violet-400/25 bg-[#130D35]/90 hover:border-violet-300/50'
                          }`}
                        >
                          <div className="text-sm font-bold text-white">{opt.roman}</div>
                          {showBengaliScript && (
                            <div className="font-bengali text-xs text-violet-300">{opt.bn}</div>
                          )}
                          <div className="mt-0.5 text-[11px] text-slate-400">{opt.hint}</div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Bottom Validation / Action Bar */}
              {status === 'idle' ? (
                <button
                  type="button"
                  disabled={!canCheck}
                  onClick={handleCheckAnswer}
                  className={`w-full rounded-2xl py-3.5 font-display text-sm font-bold transition ${
                    canCheck
                      ? 'btn-3d-primary bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 text-white'
                      : 'cursor-not-allowed border border-white/10 bg-white/5 text-slate-500'
                  }`}
                >
                  Check Answer
                </button>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`rounded-2xl border p-4 ${
                    status === 'correct'
                      ? 'border-emerald-400/45 bg-emerald-950/45'
                      : 'border-rose-400/45 bg-rose-950/45'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {status === 'correct' ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400 mt-0.5" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" />
                    )}
                    <div className="flex-1 text-xs">
                      <div
                        className={`text-sm font-bold ${
                          status === 'correct' ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {status === 'correct' ? 'Correct! Spot on!' : 'Oops — close one!'}
                      </div>
                      {status === 'wrong' && (
                        <>
                          <div className="mt-1 text-white">
                            Correct: <span className="font-semibold">{getFeedbackAnswerText()}</span>
                          </div>
                          {diagnosisNote && (
                            <div className="mt-1.5 rounded-lg border border-amber-400/25 bg-black/25 px-2.5 py-1.5 text-amber-100">
                              <span className="font-bold text-amber-300">Coach Note: </span>
                              {diagnosisNote}
                            </div>
                          )}
                        </>
                      )}
                      {currentQ.explanation && (
                        <div className="mt-1 text-slate-300">{currentQ.explanation}</div>
                      )}
                      {currentQ.type === 'tap-tiles' && (
                        <div className="mt-1 text-violet-200/90">
                          {currentQ.fullRoman} •{' '}
                          <span className="font-bengali">{currentQ.fullBn}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleNext}
                    className="btn-3d-primary mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 py-3 text-sm font-bold text-white"
                  >
                    <span>{qIndex + 1 < questions.length ? 'Next Question' : 'Finish Lesson'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  )
}
