// Adaptive local teaching engine — tracks mistakes, skill accuracy, and builds custom revision sets

export const DEFAULT_LEARNER_STATS = {
  total_attempts: 0,
  total_correct: 0,
  // per-question-type mastery tracking
  skills: {
    'tap-tiles': { attempts: 0, correct: 0 },
    'script-spotter': { attempts: 0, correct: 0 },
    'vibe-check': { attempts: 0, correct: 0 },
    'whatsapp-fill': { attempts: 0, correct: 0 },
  },
  // array of { questionId, lessonId, wrongCount, lastWrongAt, userPicked }
  weak_items: [],
  // recent mistake notes shown in the coach drawer/card
  recent_mistakes: [],
}

export const SKILL_LABELS = {
  'tap-tiles': 'Sentence Building',
  'script-spotter': 'Bengali Script Reading',
  'vibe-check': 'Chat Reply Sense',
  'whatsapp-fill': 'WhatsApp Vocabulary',
}

// Diagnose WHY the user picked a wrong option so feedback feels personal, not generic
export function diagnoseMistake(question, { selectedTiles = [], selectedOptionId = null }) {
  if (!question) return 'Take a second look at the Hinglish bridge clue below.'

  if (question.type === 'tap-tiles') {
    const pickedRomans = selectedTiles.map((t) => t.roman)
    const correctSet = new Set(question.correctOrder)
    const hasDistractor = pickedRomans.some((word) => !correctSet.has(word))

    if (hasDistractor) {
      const wrongWords = pickedRomans.filter((w) => !correctSet.has(w)).join(', ')
      return `Watch out! "${wrongWords}" doesn't fit here — check the Hinglish word match (${question.bridgeHint}).`
    }
    if (pickedRomans.length < question.correctOrder.length) {
      return `Almost! You picked the right words, just missing ${question.correctOrder.length - pickedRomans.length} tile(s) to finish the sentence.`
    }
    return `You got all the right Bengali words! Only the word order got swapped — in Bengali, the verb usually lands at the end.`
  }

  const chosen = question.options?.find((o) => o.id === selectedOptionId)
  const right = question.options?.find((o) => o.id === question.correctId)

  if (question.type === 'script-spotter') {
    if (chosen) {
      return `You picked "${chosen.meaningHinglish}" (which is "${chosen.roman}"), while "${question.cardBn}" (${right?.roman} / ${question.cardPronounce}) actually means "${right?.meaningHinglish}".`
    }
    return `Read the ABCD sound "${right?.roman || question.cardPronounce}" and connect it to the Hinglish meaning.`
  }

  if (question.type === 'vibe-check') {
    if (chosen) {
      return `"${chosen.roman}" means "${chosen.hinglishMeaning}", which doesn't match the incoming vibe. "${right?.roman}" fits naturally here.`
    }
  }

  if (question.type === 'whatsapp-fill') {
    if (chosen) {
      return `"${chosen.roman}" means "${chosen.hint}", which changes the sentence meaning. Try "${right?.roman}" (${right?.hint}).`
    }
  }

  return question.explanation || 'Check the Hinglish bridge clue and try again!'
}

// Summarize learner level, strongest/weakest skill, and teaching style
export function getLearnerProfile(stats = DEFAULT_LEARNER_STATS) {
  const attempts = stats.total_attempts || 0
  const correct = stats.total_correct || 0
  const accuracy = attempts > 0 ? Math.round((correct / attempts) * 100) : 100

  let weakestSkill = null
  let weakestAcc = 101
  let strongestSkill = null
  let strongestAcc = -1

  for (const [key, val] of Object.entries(stats.skills || {})) {
    if (val.attempts >= 2) {
      const acc = Math.round((val.correct / val.attempts) * 100)
      if (acc < weakestAcc) {
        weakestAcc = acc
        weakestSkill = key
      }
      if (acc > strongestAcc) {
        strongestAcc = acc
        strongestSkill = key
      }
    }
  }

  let levelTitle = 'Fresh Explorer'
  let coachAdvice = 'Start your first few lessons — AviVo watches your answers and adapts automatically.'
  let adaptiveMode = 'balanced' // 'supportive' | 'balanced' | 'challenge'

  if (attempts >= 4) {
    if (accuracy < 65) {
      levelTitle = 'Guided Learner'
      coachAdvice = `Taking it step-by-step! Auto-hints are enabled so you build confidence${
        weakestSkill ? ` in ${SKILL_LABELS[weakestSkill]}` : ''
      }.`
      adaptiveMode = 'supportive'
    } else if (accuracy < 88) {
      levelTitle = 'Steady Speaker'
      coachAdvice = weakestSkill
        ? `Strong progress (${accuracy}% accuracy)! Extra focus on ${SKILL_LABELS[weakestSkill]} will level you up fast.`
        : `Nice rhythm (${accuracy}% accuracy)! Keep mixing Roman + বাংলা script.`
      adaptiveMode = 'balanced'
    } else {
      levelTitle = 'Fast-Track Natural'
      coachAdvice = `Killing it at ${accuracy}% accuracy! Try toggling "ABCD Only" mode for an authentic WhatsApp challenge.`
      adaptiveMode = 'challenge'
    }
  }

  return {
    attempts,
    accuracy,
    levelTitle,
    coachAdvice,
    adaptiveMode,
    weakestSkill,
    weakestAcc: weakestSkill ? weakestAcc : null,
    strongestSkill,
    strongestAcc: strongestSkill ? strongestAcc : null,
    weakCount: (stats.weak_items || []).length,
  }
}

// Build a custom personalised mini-lesson from user's mistakes (or weakest skill area)
export function buildPersonalisedLesson(allLessons, stats = DEFAULT_LEARNER_STATS) {
  const questionMap = new Map()
  for (const lesson of allLessons) {
    for (const q of lesson.questions) {
      questionMap.set(q.id, { question: q, lesson })
    }
  }

  const weakEntries = (stats.weak_items || [])
    .map((item) => ({
      ...item,
      found: questionMap.get(item.questionId),
    }))
    .filter((entry) => Boolean(entry.found))
    .sort((a, b) => b.wrongCount - a.wrongCount)

  if (weakEntries.length > 0) {
    const picked = weakEntries.slice(0, 5).map((e) => e.found.question)
    return {
      id: 'smart-mistake-clinic',
      worldId: 'world-1',
      order: 0,
      isPersonalised: true,
      title: 'Mistake Clinic (Just For You)',
      subtitle: `Fixing ${picked.length} phrase${picked.length > 1 ? 's' : ''} you missed earlier`,
      xpReward: 35 + picked.length * 5,
      bridgeNote:
        'Clearing mistakes in Smart Review removes them from your weak list and boosts retention.',
      questions: picked,
    }
  }

  // No mistakes yet -> build a custom drill targeting their weakest skill (or mixed practice)
  const profile = getLearnerProfile(stats)
  const targetType = profile.weakestSkill || 'vibe-check'
  const allQs = allLessons.flatMap((l) => l.questions)
  const focused = allQs.filter((q) => q.type === targetType).slice(0, 4)
  const fallback = focused.length >= 3 ? focused : allQs.slice(0, 4)

  return {
    id: 'smart-skill-booster',
    worldId: 'world-1',
    order: 0,
    isPersonalised: true,
    title: `Smart Booster: ${SKILL_LABELS[targetType] || 'Mixed Practice'}`,
    subtitle: 'Custom drill picked from your current learning pace',
    xpReward: 40,
    bridgeNote:
      'Focused short drills train your brain faster than repeating lessons you already mastered.',
    questions: fallback,
  }
}
