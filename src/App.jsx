import { useEffect, useMemo, useRef, useState } from 'react'
import HeaderBar from './components/HeaderBar'
import JourneyMap from './components/JourneyMap'
import LessonPlayer from './components/LessonPlayer'
import AksharBridgeDrawer from './components/AksharBridgeDrawer'
import AuthModal from './components/AuthModal'
import CreatorFooter from './components/CreatorFooter'
import { getCurriculumForLanguage } from './data/bengali'
import {
  supabase,
  isSupabaseConfigured,
  loadLocalProgress,
  saveLocalProgress,
  loadDemoUser,
  saveDemoUser,
  fetchCloudProgress,
  syncCloudProgress,
  mergeProgress,
} from './lib/supabase'
import { getSoundEnabled, setSoundEnabled, playTapClick } from './utils/soundFx'
import {
  DEFAULT_LEARNER_STATS,
  buildPersonalisedLesson,
  getLearnerProfile,
} from './utils/adaptiveCoach'

export default function App() {
  const [progress, setProgress] = useState(() => loadLocalProgress())
  const [user, setUser] = useState(() => (isSupabaseConfigured ? null : loadDemoUser()))
  const [showBengaliScript, setShowBengaliScript] = useState(true)
  const [aksharOpen, setAksharOpen] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const [activeLesson, setActiveLesson] = useState(null)
  const [soundOn, setSoundOn] = useState(() => getSoundEnabled())
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState(null)
  const [cloudSync, setCloudSync] = useState({ status: 'idle', error: '' })
  const readyToSyncRef = useRef(false)

  const { worlds, lessons: allLessons } = useMemo(
    () => getCurriculumForLanguage(progress.active_language),
    [progress.active_language]
  )

  const learnerProfile = useMemo(
    () => getLearnerProfile(progress.learner_stats),
    [progress.learner_stats]
  )

  // Save local progress whenever it changes
  useEffect(() => {
    saveLocalProgress(progress)
  }, [progress])

  // Update daily streak lightly on app open
  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10)
    setProgress((prev) => {
      if (prev.last_active_date === today) return prev
      const prevDate = prev.last_active_date ? new Date(prev.last_active_date) : null
      const currDate = new Date(today)
      let nextStreak = prev.streak || 1
      if (prevDate) {
        const diffDays = Math.round((currDate - prevDate) / (1000 * 60 * 60 * 24))
        if (diffDays === 1) nextStreak += 1
        else if (diffDays > 1) nextStreak = 1
      }
      return { ...prev, streak: nextStreak, last_active_date: today }
    })
  }, [])

  // Listen for Android / Chrome PWA install prompt
  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault()
      setDeferredInstallPrompt(e)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall)
  }, [])

  // Supabase auth session + automatic guest-to-cloud progress merge
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return

    let active = true
    const applyUserSession = async (sessionUser) => {
      if (!active) return
      if (!sessionUser) {
        readyToSyncRef.current = false
        setUser(null)
        setCloudSync({ status: 'idle', error: '' })
        return
      }
      const mapped = {
        id: sessionUser.id,
        email: sessionUser.email,
        displayName:
          sessionUser.user_metadata?.display_name ||
          sessionUser.user_metadata?.full_name ||
          sessionUser.email?.split('@')[0] ||
          'Explorer',
        isDemo: false,
      }
      setUser(mapped)
      setCloudSync({ status: 'syncing', error: '' })

      const cloud = await fetchCloudProgress(sessionUser.id)
      const local = loadLocalProgress()
      const merged = mergeProgress(
        { ...local, display_name: mapped.displayName },
        cloud
      )
      if (active) {
        setProgress(merged)
        saveLocalProgress(merged)
        const res = await syncCloudProgress(sessionUser.id, merged)
        readyToSyncRef.current = true
        setCloudSync(
          res.ok
            ? { status: 'synced', error: '' }
            : { status: 'error', error: res.error || 'Could not save to Supabase' }
        )
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      if (data?.session?.user) applyUserSession(data.session.user)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      applyUserSession(session?.user || null)
    })

    return () => {
      active = false
      listener?.subscription?.unsubscribe()
    }
  }, [])

  // Automatically sync every progress update to Supabase once session merge completes
  useEffect(() => {
    if (!user || user.isDemo || !isSupabaseConfigured || !readyToSyncRef.current) return
    let cancelled = false
    const timer = setTimeout(async () => {
      setCloudSync((prev) => ({ ...prev, status: 'syncing' }))
      const res = await syncCloudProgress(user.id, progress)
      if (!cancelled) {
        setCloudSync(
          res.ok
            ? { status: 'synced', error: '' }
            : { status: 'error', error: res.error || 'Sync failed' }
        )
      }
    }, 350)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [progress, user])

  const persistUpdate = (updater) => {
    setProgress((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      saveLocalProgress(next)
      return next
    })
  }

  const handleManualSync = async () => {
    if (!user || user.isDemo || !isSupabaseConfigured) return
    setCloudSync({ status: 'syncing', error: '' })
    const res = await syncCloudProgress(user.id, progress)
    setCloudSync(
      res.ok
        ? { status: 'synced', error: '' }
        : { status: 'error', error: res.error || 'Sync failed' }
    )
  }

  const handleDeductHeart = () => {
    persistUpdate((prev) => ({
      ...prev,
      hearts: Math.max(0, (prev.hearts ?? 5) - 1),
    }))
  }

  const handleRefillHearts = () => {
    persistUpdate((prev) => ({ ...prev, hearts: 5 }))
  }

  const handleCompleteLesson = ({ lessonId, worldId, earnedXp, isPersonalised }) => {
    persistUpdate((prev) => {
      const completedSet = new Set(prev.completed_lessons || [])
      if (!isPersonalised) {
        completedSet.add(lessonId)
      }

      const unlockedSet = new Set(prev.unlocked_worlds || ['world-1'])
      if (!isPersonalised) {
        // Check if all lessons in current world are now done -> unlock next world
        const currentWorldIdx = worlds.findIndex((w) => w.id === worldId)
        const currentWorld = worlds[currentWorldIdx]
        if (currentWorld) {
          const allDoneInWorld = currentWorld.lessons.every((l) => completedSet.has(l.id))
          if (allDoneInWorld && worlds[currentWorldIdx + 1]) {
            unlockedSet.add(worlds[currentWorldIdx + 1].id)
          }
        }
      }

      return {
        ...prev,
        xp: (prev.xp || 0) + earnedXp,
        hearts: Math.max(prev.hearts ?? 5, 3),
        completed_lessons: Array.from(completedSet),
        unlocked_worlds: Array.from(unlockedSet),
      }
    })
  }

  // Record every single answer so AviVo learns what the user struggles with
  const handleRecordAttempt = ({ question, lessonId, isCorrect, diagnosis }) => {
    if (!question) return
    persistUpdate((prev) => {
      const stats = prev.learner_stats || DEFAULT_LEARNER_STATS
      const prevSkill = stats.skills?.[question.type] || { attempts: 0, correct: 0 }

      const updatedSkills = {
        ...(stats.skills || DEFAULT_LEARNER_STATS.skills),
        [question.type]: {
          attempts: prevSkill.attempts + 1,
          correct: prevSkill.correct + (isCorrect ? 1 : 0),
        },
      }

      let weakItems = [...(stats.weak_items || [])]
      let recentMistakes = [...(stats.recent_mistakes || [])]

      if (isCorrect) {
        // Once answered right cleanly, remove or decrement from weak items
        weakItems = weakItems.filter((item) => item.questionId !== question.id)
      } else {
        const existingIdx = weakItems.findIndex((item) => item.questionId === question.id)
        if (existingIdx >= 0) {
          weakItems[existingIdx] = {
            ...weakItems[existingIdx],
            wrongCount: weakItems[existingIdx].wrongCount + 1,
            lastWrongAt: Date.now(),
            note: diagnosis,
          }
        } else {
          weakItems.push({
            questionId: question.id,
            lessonId,
            wrongCount: 1,
            lastWrongAt: Date.now(),
            note: diagnosis,
          })
        }

        recentMistakes = [
          {
            questionId: question.id,
            type: question.type,
            note: diagnosis,
            at: Date.now(),
          },
          ...recentMistakes.filter((m) => m.questionId !== question.id),
        ].slice(0, 6)
      }

      return {
        ...prev,
        learner_stats: {
          total_attempts: (stats.total_attempts || 0) + 1,
          total_correct: (stats.total_correct || 0) + (isCorrect ? 1 : 0),
          skills: updatedSkills,
          weak_items: weakItems,
          recent_mistakes: recentMistakes,
        },
      }
    })
  }

  const handleStartSmartReview = () => {
    const customLesson = buildPersonalisedLesson(allLessons, progress.learner_stats)
    setActiveLesson(customLesson)
  }

  const handleDemoLogin = (demoUser) => {
    saveDemoUser(demoUser)
    setUser(demoUser)
    persistUpdate((prev) => ({
      ...prev,
      display_name: demoUser.displayName,
    }))
  }

  const handleSignOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut()
    }
    saveDemoUser(null)
    setUser(null)
  }

  const handleToggleSound = () => {
    const next = !soundOn
    setSoundEnabled(next)
    setSoundOn(next)
    if (next) playTapClick()
  }

  const handleInstallPwa = async () => {
    if (!deferredInstallPrompt) return
    deferredInstallPrompt.prompt()
    await deferredInstallPrompt.userChoice
    setDeferredInstallPrompt(null)
  }

  return (
    <div className="cosmic-canvas-bg relative min-h-screen flex flex-col">
      <HeaderBar
        progress={progress}
        showBengaliScript={showBengaliScript}
        onToggleScript={() => setShowBengaliScript((v) => !v)}
        onOpenAkshar={() => setAksharOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
        onRefillHearts={handleRefillHearts}
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
        user={user}
        canInstallPwa={Boolean(deferredInstallPrompt)}
        onInstallPwa={handleInstallPwa}
      />

      <div className="flex-1">
        <JourneyMap
          worlds={worlds}
          allLessons={allLessons}
          progress={progress}
          learnerProfile={learnerProfile}
          showBengaliScript={showBengaliScript}
          onStartLesson={(lesson) => setActiveLesson(lesson)}
          onStartSmartReview={handleStartSmartReview}
          onOpenAkshar={() => setAksharOpen(true)}
        />
      </div>

      <CreatorFooter />

      <AksharBridgeDrawer open={aksharOpen} onClose={() => setAksharOpen(false)} />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        user={user}
        progress={progress}
        cloudSync={cloudSync}
        onManualSync={handleManualSync}
        onDemoLogin={handleDemoLogin}
        onSignOut={handleSignOut}
      />

      {activeLesson && (
        <LessonPlayer
          lesson={activeLesson}
          hearts={progress.hearts}
          showBengaliScript={showBengaliScript}
          adaptiveMode={learnerProfile.adaptiveMode}
          onRecordAttempt={handleRecordAttempt}
          onDeductHeart={handleDeductHeart}
          onRefillHearts={handleRefillHearts}
          onCompleteLesson={handleCompleteLesson}
          onClose={() => setActiveLesson(null)}
        />
      )}
    </div>
  )
}
