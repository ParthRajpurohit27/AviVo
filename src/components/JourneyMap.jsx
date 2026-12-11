import { motion } from 'framer-motion'
import {
  Check,
  Lock,
  Play,
  Sparkles,
  BookOpen,
  Compass,
  Trophy,
  Zap,
  Brain,
  Target,
} from 'lucide-react'
import TiltGlassCard from './TiltGlassCard'
import { playTapClick } from '../utils/soundFx'
import { SKILL_LABELS } from '../utils/adaptiveCoach'

// Winding offsets give an isometric stepping-stone look without hurting mobile layout
const NODE_OFFSETS = ['translate-x-0', '-translate-x-7 sm:-translate-x-12', 'translate-x-0', 'translate-x-7 sm:translate-x-12']

export default function JourneyMap({
  worlds,
  allLessons,
  progress,
  learnerProfile,
  showBengaliScript,
  onStartLesson,
  onStartSmartReview,
  onOpenAkshar,
}) {
  const completedSet = new Set(progress.completed_lessons || [])
  const unlockedWorldSet = new Set(progress.unlocked_worlds || ['world-1'])

  // Find the first uncompleted lesson whose world is unlocked (or first lesson overall)
  const nextActiveLesson =
    allLessons.find((l) => !completedSet.has(l.id) && unlockedWorldSet.has(l.worldId)) ||
    allLessons[0]

  const totalCompleted = completedSet.size
  const totalLessons = allLessons.length
  const overallPct = Math.round((totalCompleted / Math.max(totalLessons, 1)) * 100)

  // Determine whether a specific lesson node is unlocked
  const isLessonUnlocked = (lesson) => {
    if (completedSet.has(lesson.id)) return true
    if (!unlockedWorldSet.has(lesson.worldId)) return false
    const idx = allLessons.findIndex((item) => item.id === lesson.id)
    if (idx <= 0) return true
    const prevLesson = allLessons[idx - 1]
    return completedSet.has(prevLesson.id)
  }

  return (
    <main className="mx-auto max-w-5xl px-3.5 pt-5 pb-6 sm:px-6">
      {/* Top Studio Hero Card */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      >
        <TiltGlassCard className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="space-y-2.5 max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-200">
                <Compass className="h-3.5 w-3.5 text-amber-400" />
                <span>Hinglish → Conversational Bengali</span>
              </div>

              <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Speak Real Bengali via{' '}
                <span className="bg-gradient-to-r from-violet-300 via-indigo-200 to-amber-300 bg-clip-text text-transparent">
                  Hinglish Logic
                </span>
              </h1>

              <p className="text-sm leading-relaxed text-slate-300">
                Master everyday Kolkata chats in Roman script (ABCD) first, with optional{' '}
                <span className="font-bengali text-violet-200 font-semibold">বাংলা</span> script
                underneath. Complete nodes across 4 cosmic worlds to level up.
              </p>

              {/* Progress Bar */}
              <div className="pt-1">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-violet-200">
                    Journey Mastery: {totalCompleted}/{totalLessons} Lessons
                  </span>
                  <span className="font-bold text-amber-300">{overallPct}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/50 border border-violet-400/20">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${overallPct}%` }}
                    transition={{ duration: 0.7, ease: 'easeOut' }}
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-amber-400 shadow-[0_0_12px_rgba(139,92,246,0.7)]"
                  />
                </div>
              </div>
            </div>

            {/* Quick Action Box */}
            <div className="flex flex-col gap-2.5 sm:min-w-[235px]">
              {nextActiveLesson && (
                <button
                  type="button"
                  onClick={() => {
                    playTapClick()
                    onStartLesson(nextActiveLesson)
                  }}
                  className="btn-3d-primary flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 px-4 py-3.5 text-left text-white"
                >
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-violet-200/90">
                      {completedSet.has(nextActiveLesson.id) ? 'Replay Favorite' : 'Continue Next'}
                    </div>
                    <div className="text-sm font-bold leading-snug">{nextActiveLesson.title}</div>
                  </div>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                    <Play className="h-4 w-4 fill-white text-white ml-0.5" />
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  playTapClick()
                  onOpenAkshar()
                }}
                className="tile-3d flex items-center justify-center gap-2 rounded-xl border border-violet-400/30 bg-[#17113E] px-4 py-2.5 text-xs font-semibold text-violet-100"
              >
                <BookOpen className="h-4 w-4 text-amber-300" />
                <span>Open Akshar Bridge (क ↔ ক)</span>
              </button>
            </div>
          </div>
        </TiltGlassCard>
      </motion.section>

      {/* Adaptive Personal Coach & Mistake Clinic */}
      {learnerProfile && (
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05, type: 'spring', stiffness: 250, damping: 24 }}
          className="mt-4"
        >
          <div className="obsidian-card-lite rounded-2xl border border-violet-400/25 p-4 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-[11px] font-bold text-indigo-200 border border-indigo-400/30">
                    <Brain className="h-3.5 w-3.5 text-violet-300" />
                    {learnerProfile.levelTitle}
                  </span>
                  {learnerProfile.attempts > 0 && (
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 border border-emerald-400/25">
                      {learnerProfile.accuracy}% Accuracy
                    </span>
                  )}
                  {learnerProfile.weakestSkill && (
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 border border-amber-400/25">
                      Focus: {SKILL_LABELS[learnerProfile.weakestSkill]} ({learnerProfile.weakestAcc}%)
                    </span>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {learnerProfile.coachAdvice}
                </p>

                {progress.learner_stats?.recent_mistakes?.[0]?.note && (
                  <p className="text-[11px] text-amber-200/85">
                    <span className="font-bold text-amber-300">Last slip-up: </span>
                    {progress.learner_stats.recent_mistakes[0].note}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  playTapClick()
                  onStartSmartReview()
                }}
                className={`shrink-0 flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white transition ${
                  learnerProfile.weakCount > 0
                    ? 'btn-3d-primary bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500'
                    : 'tile-3d border border-violet-400/35 bg-[#1B134A] hover:border-violet-300/60'
                }`}
              >
                <Target className="h-4 w-4" />
                <span>
                  {learnerProfile.weakCount > 0
                    ? `Fix ${learnerProfile.weakCount} Mistake${learnerProfile.weakCount > 1 ? 's' : ''}`
                    : 'Smart Practice Mix'}
                </span>
              </button>
            </div>
          </div>
        </motion.section>
      )}

      {/* 4 Cosmic Worlds Isometric Journey Map */}
      <div className="mt-7 space-y-8">
        {worlds.map((world, wIdx) => {
          const isWorldUnlocked = unlockedWorldSet.has(world.id)
          const worldCompletedCount = world.lessons.filter((l) => completedSet.has(l.id)).length

          return (
            <motion.section
              key={world.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: wIdx * 0.06, type: 'spring', stiffness: 230, damping: 24 }}
              className={`world-card-opt relative rounded-3xl border p-4 sm:p-6 transition-colors ${
                isWorldUnlocked
                  ? 'obsidian-card-lite border-violet-400/25'
                  : 'border-white/10 bg-[#0A071E]/60 opacity-80'
              }`}
            >
              {/* World Header Banner */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-400/15 pb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${world.accent} text-white font-display font-bold text-lg shadow-[0_6px_18px_rgba(99,102,241,0.4)]`}
                  >
                    {isWorldUnlocked ? world.number : <Lock className="h-5 w-5" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-violet-300/80">
                        World {world.number}
                      </span>
                      {worldCompletedCount === world.lessons.length && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-300 border border-amber-400/30">
                          <Trophy className="h-3 w-3" /> Conquered
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                      {world.title}
                    </h2>
                    <p className="text-xs text-slate-400">{world.subtitle}</p>
                  </div>
                </div>

                <div className="rounded-xl border border-violet-400/20 bg-black/30 px-3 py-1.5 text-xs font-semibold text-violet-200">
                  {worldCompletedCount} / {world.lessons.length} Cleared
                </div>
              </div>

              {/* Winding 3D Floating Islands Path */}
              <div className="relative mt-6 flex flex-col items-center gap-7 py-2">
                {/* Animated glowing energy spine behind nodes */}
                <svg
                  className="pointer-events-none absolute top-8 bottom-8 left-1/2 -translate-x-1/2 w-32 h-[calc(100%-4rem)]"
                  viewBox="0 0 120 400"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M60 0 C 10 80, 10 120, 60 200 C 110 280, 110 320, 60 400"
                    fill="none"
                    stroke={isWorldUnlocked ? 'rgba(139, 92, 246, 0.35)' : 'rgba(148, 163, 184, 0.15)'}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  {isWorldUnlocked && (
                    <path
                      d="M60 0 C 10 80, 10 120, 60 200 C 110 280, 110 320, 60 400"
                      fill="none"
                      stroke="url(#energyGrad)"
                      strokeWidth="3"
                      strokeLinecap="round"
                      className="animate-energy-path"
                    />
                  )}
                  <defs>
                    <linearGradient id="energyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#A78BFA" />
                      <stop offset="50%" stopColor="#6366F1" />
                      <stop offset="100%" stopColor="#FBBF24" />
                    </linearGradient>
                  </defs>
                </svg>

                {world.lessons.map((lesson, idx) => {
                  const completed = completedSet.has(lesson.id)
                  const unlocked = isLessonUnlocked(lesson)
                  const isCurrent = unlocked && !completed && nextActiveLesson?.id === lesson.id
                  const offsetCls = NODE_OFFSETS[idx % NODE_OFFSETS.length]

                  return (
                    <div
                      key={lesson.id}
                      className={`relative z-10 flex flex-col items-center ${offsetCls}`}
                    >
                      {isCurrent && (
                        <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.75)]">
                          <Zap className="h-3 w-3 fill-slate-950" /> Start Here
                        </span>
                      )}

                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          if (!unlocked) return
                          playTapClick()
                          onStartLesson(lesson)
                        }}
                        className={`group relative flex w-[250px] sm:w-[290px] items-center gap-3.5 rounded-2xl p-3.5 text-left transition-transform ${
                          completed
                            ? 'tile-3d border border-emerald-400/40 bg-gradient-to-br from-[#17283D] to-[#111536]'
                            : unlocked
                              ? 'btn-3d-primary border border-violet-300/45 bg-gradient-to-br from-[#2C1E72] via-[#1C144F] to-[#120C36]'
                              : 'cursor-not-allowed border border-white/10 bg-[#0D0A22]/85 opacity-55'
                        }`}
                      >
                        {/* 3D Isometric Node Puck */}
                        <div
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-display text-base font-bold shadow-inner ${
                            completed
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                              : unlocked
                                ? 'bg-violet-500/25 text-white border border-violet-300/50 shadow-[0_0_18px_rgba(139,92,246,0.55)]'
                                : 'bg-white/5 text-slate-500 border border-white/10'
                          }`}
                        >
                          {completed ? (
                            <Check className="h-5 w-5" />
                          ) : unlocked ? (
                            <Play className="h-5 w-5 fill-white text-white ml-0.5" />
                          ) : (
                            <Lock className="h-4 w-4" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-violet-300/80">
                              Lesson {lesson.order}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-300">
                              <Sparkles className="h-3 w-3" /> +{lesson.xpReward} XP
                            </span>
                          </div>
                          <div className="truncate text-sm font-bold text-white">{lesson.title}</div>
                          <div className="truncate text-[11px] text-slate-300/80">
                            {lesson.subtitle}
                          </div>
                          {showBengaliScript && lesson.questions[0]?.fullBn && (
                            <div className="mt-0.5 truncate font-bengali text-[11px] text-violet-300/90">
                              {lesson.questions[0].fullBn}
                            </div>
                          )}
                        </div>
                      </button>
                    </div>
                  )
                })}
              </div>
            </motion.section>
          )
        })}
      </div>
    </main>
  )
}
