import { useState, useRef, useEffect } from 'react'
import {
  Flame,
  Heart,
  Sparkles,
  ChevronDown,
  BookOpen,
  User,
  Volume2,
  VolumeX,
  Download,
  Lock,
  Check,
} from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import AviVoLogo from './AviVoLogo'
import { SUPPORTED_LANGUAGES } from '../data/languages'
import { playTapClick } from '../utils/soundFx'

export default function HeaderBar({
  progress,
  showBengaliScript,
  onToggleScript,
  onOpenAkshar,
  onOpenAuth,
  onRefillHearts,
  soundOn,
  onToggleSound,
  user,
  canInstallPwa,
  onInstallPwa,
}) {
  const [langMenuOpen, setLangMenuOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setLangMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const activeLang =
    SUPPORTED_LANGUAGES.find((l) => l.id === progress.active_language) || SUPPORTED_LANGUAGES[0]

  return (
    <header className="sticky top-0 z-40 border-b border-violet-400/15 bg-[#070514]/95 md:bg-[#070514]/82 md:backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:px-5">
        {/* Left: Logo + Active Language Dropdown */}
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          <AviVoLogo compact={false} />

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => {
                playTapClick()
                setLangMenuOpen((v) => !v)
              }}
              className="flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-[#140E36]/90 px-3 py-1.5 text-xs font-semibold text-violet-100 shadow-[0_0_16px_rgba(99,102,241,0.22)] transition hover:border-violet-400/50"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              <span>{activeLang.name}</span>
              <span className="hidden text-violet-300/80 sm:inline">• {activeLang.nativeName}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-violet-300 transition-transform ${
                  langMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {langMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.16 }}
                  className="obsidian-glass absolute left-0 mt-2 w-72 rounded-2xl p-2.5 z-50"
                >
                  <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-violet-300/70">
                    Language Tracks
                  </div>
                  <div className="space-y-1.5">
                    {SUPPORTED_LANGUAGES.map((lang) => {
                      const isLive = lang.status === 'live'
                      return (
                        <div
                          key={lang.id}
                          className={`flex items-center justify-between rounded-xl px-2.5 py-2 transition ${
                            isLive
                              ? 'border border-violet-400/35 bg-violet-500/15'
                              : 'border border-white/5 bg-white/[0.02] opacity-75'
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-2 text-sm font-semibold text-white">
                              <span>{lang.name}</span>
                              <span className="text-xs text-violet-300/80">{lang.nativeName}</span>
                            </div>
                            <p className="text-[11px] text-slate-400">{lang.tagline}</p>
                          </div>
                          {isLive ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-400/30">
                              <Check className="h-3 w-3" /> Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/15 px-2 py-0.5 text-[10px] font-semibold text-violet-300 border border-violet-400/20">
                              <Lock className="h-2.5 w-2.5" /> Soon
                            </span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Center / Right Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* 3D Dual-Script Pill Toggle */}
          <button
            type="button"
            onClick={() => {
              playTapClick()
              onToggleScript()
            }}
            title="Toggle Bengali script companion"
            className="relative flex items-center rounded-full border border-violet-400/25 bg-[#110C2E] p-0.5 text-[11px] font-bold shadow-inner"
          >
            <span
              className={`rounded-full px-2.5 py-1 transition-all ${
                !showBengaliScript
                  ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-[0_2px_10px_rgba(99,102,241,0.5)]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              ABCD Only
            </span>
            <span
              className={`rounded-full px-2.5 py-1 transition-all ${
                showBengaliScript
                  ? 'bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white shadow-[0_2px_10px_rgba(168,85,247,0.5)]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              ABCD + <span className="font-bengali">বাংলা</span>
            </span>
          </button>

          {/* Akshar Bridge Drawer Trigger */}
          <button
            type="button"
            onClick={() => {
              playTapClick()
              onOpenAkshar()
            }}
            className="tile-3d flex items-center gap-1.5 rounded-xl border border-violet-400/30 bg-[#1B1348] px-2.5 py-1.5 text-xs font-semibold text-violet-100"
          >
            <BookOpen className="h-3.5 w-3.5 text-violet-300" />
            <span className="hidden md:inline">Akshar Bridge</span>
            <span className="md:hidden">Akshar</span>
          </button>

          {/* Stats Pills: XP, Streak, Hearts */}
          <div className="flex items-center gap-1.5 rounded-xl border border-violet-400/20 bg-[#100B2C]/90 px-2.5 py-1 text-xs font-bold">
            <span className="flex items-center gap-1 text-amber-300" title="Total XP">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              {progress.xp}
            </span>
            <span className="h-3.5 w-px bg-violet-400/20" />
            <span className="flex items-center gap-1 text-orange-300" title="Day Streak">
              <Flame className="h-3.5 w-3.5 text-orange-400" />
              {progress.streak}
            </span>
            <span className="h-3.5 w-px bg-violet-400/20" />
            <button
              type="button"
              onClick={() => {
                if (progress.hearts < 5) {
                  playTapClick()
                  onRefillHearts()
                }
              }}
              title={progress.hearts < 5 ? 'Tap to refill hearts' : 'Hearts'}
              className="flex items-center gap-1 text-rose-300 transition hover:text-rose-200"
            >
              <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-400" />
              {progress.hearts}
            </button>
          </div>

          {/* Install Android/PWA button if browser supports prompt */}
          {canInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              className="flex items-center gap-1 rounded-xl border border-amber-400/35 bg-amber-500/15 px-2.5 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
              title="Install AviVo app on your device"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Install</span>
            </button>
          )}

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundOn ? 'Mute sound effects' : 'Unmute sound effects'}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-violet-400/20 bg-[#130E34] text-violet-200 transition hover:border-violet-400/45"
          >
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
          </button>

          {/* User Profile / Login Button */}
          <button
            type="button"
            onClick={() => {
              playTapClick()
              onOpenAuth()
            }}
            className="flex items-center gap-1.5 rounded-xl border border-violet-400/30 bg-gradient-to-r from-indigo-600/40 to-violet-600/40 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:border-violet-300/60"
          >
            <User className="h-3.5 w-3.5 text-violet-200" />
            <span className="max-w-[82px] truncate">
              {user ? user.displayName || progress.display_name || 'Account' : 'Login'}
            </span>
          </button>
        </div>
      </div>
    </header>
  )
}
