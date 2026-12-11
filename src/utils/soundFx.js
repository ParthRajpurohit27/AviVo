// Lightweight Web Audio API sound engine — no external audio files needed
let audioCtx = null
const SOUND_PREF_KEY = 'avivo_sound_enabled_v1'

export function getSoundEnabled() {
  try {
    const val = localStorage.getItem(SOUND_PREF_KEY)
    return val === null ? true : val === 'true'
  } catch {
    return true
  }
}

export function setSoundEnabled(enabled) {
  try {
    localStorage.setItem(SOUND_PREF_KEY, String(Boolean(enabled)))
  } catch {
    // ignore
  }
}

function getContext() {
  if (typeof window === 'undefined') return null
  if (!getSoundEnabled()) return null
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return null
    audioCtx = new Ctx()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => null)
  }
  return audioCtx
}

function playTone(freq, duration, type = 'sine', gainVal = 0.08, delay = 0) {
  const ctx = getContext()
  if (!ctx) return
  try {
    const now = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = type
    osc.frequency.setValueAtTime(freq, now)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + duration + 0.02)
  } catch {
    // ignore audio errors on restricted devices
  }
}

export function playTapClick() {
  playTone(540, 0.055, 'triangle', 0.06)
}

export function playCardFlip() {
  playTone(360, 0.07, 'sine', 0.05, 0)
  playTone(540, 0.08, 'sine', 0.04, 0.03)
}

export function playCorrectChime() {
  playTone(523.25, 0.14, 'triangle', 0.09, 0)
  playTone(659.25, 0.14, 'triangle', 0.09, 0.07)
  playTone(783.99, 0.22, 'sine', 0.1, 0.14)
}

export function playWrongBuzz() {
  playTone(210, 0.16, 'sawtooth', 0.05, 0)
  playTone(165, 0.22, 'triangle', 0.06, 0.08)
}

export function playCelebrateFanfare() {
  const notes = [523.25, 659.25, 783.99, 1046.5]
  notes.forEach((n, idx) => {
    playTone(n, 0.24, 'triangle', 0.085, idx * 0.085)
  })
}

// Optional Web Speech API voice playback for Bengali phrases
export function speakBengali(text) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  if (!getSoundEnabled() || !text) return
  try {
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    const voices = window.speechSynthesis.getVoices()
    const bnVoice =
      voices.find((v) => v.lang?.toLowerCase().startsWith('bn')) ||
      voices.find((v) => v.lang?.toLowerCase().includes('in'))
    if (bnVoice) utter.voice = bnVoice
    utter.lang = bnVoice?.lang || 'bn-IN'
    utter.rate = 0.9
    window.speechSynthesis.speak(utter)
  } catch {
    // ignore speech errors on unsupported browsers
  }
}
