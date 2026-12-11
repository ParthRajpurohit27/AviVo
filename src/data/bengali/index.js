import { WORLDS_1_TO_2 } from './worlds1to2'
import { WORLDS_3_TO_4 } from './worlds3to4'

export const BENGALI_WORLDS = [...WORLDS_1_TO_2, ...WORLDS_3_TO_4]

export const ALL_BENGALI_LESSONS = BENGALI_WORLDS.flatMap((w) => w.lessons)

// Helper to resolve curriculum by language id so future languages slot in cleanly
export function getCurriculumForLanguage(languageId) {
  if (languageId === 'bengali') {
    return {
      worlds: BENGALI_WORLDS,
      lessons: ALL_BENGALI_LESSONS,
    }
  }
  return {
    worlds: BENGALI_WORLDS,
    lessons: ALL_BENGALI_LESSONS,
  }
}
