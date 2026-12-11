import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X, RotateCw, Sparkles, ArrowRight } from 'lucide-react'
import { AKSHAR_CARDS, HINGLISH_PATTERNS } from '../data/aksharBridge'
import { playCardFlip, playTapClick } from '../utils/soundFx'

function AksharFlipCard({ card }) {
  const [flipped, setFlipped] = useState(false)

  const handleFlip = () => {
    playCardFlip()
    setFlipped((f) => !f)
  }

  return (
    <button
      type="button"
      onClick={handleFlip}
      className="perspective-1000 group relative h-44 w-full text-left focus:outline-none"
    >
      <div
        className={`preserve-3d relative h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          flipped ? 'rotate-y-180' : ''
        }`}
      >
        {/* Front Face: Hindi Devanagari -> Bengali Akshar */}
        <div className="backface-hidden obsidian-card-lite absolute inset-0 flex flex-col justify-between rounded-2xl p-3.5 border border-violet-400/25 group-hover:border-violet-400/50">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-violet-500/15 px-2 py-0.5 text-[10px] font-semibold text-violet-300 border border-violet-400/20">
              {card.roman}
            </span>
            <RotateCw className="h-3.5 w-3.5 text-violet-300/60" />
          </div>

          <div className="flex items-center justify-center gap-3 my-1">
            <div className="text-center">
              <div className="font-devanagari text-3xl font-bold text-slate-300">{card.hindi}</div>
              <div className="text-[10px] text-slate-400">Hindi</div>
            </div>
            <ArrowRight className="h-4 w-4 text-amber-400" />
            <div className="text-center">
              <div className="font-bengali text-4xl font-bold text-white drop-shadow-[0_0_12px_rgba(167,139,250,0.6)]">
                {card.bengali}
              </div>
              <div className="text-[10px] text-violet-300">বাংলা</div>
            </div>
          </div>

          <div className="text-center text-[11px] font-medium text-violet-300/75">
            Tap to flip for bridge tip
          </div>
        </div>

        {/* Back Face: Tip & Example */}
        <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-2xl border border-amber-400/35 bg-gradient-to-br from-[#211554] via-[#130C36] to-[#09061D] p-3.5 shadow-[0_0_24px_rgba(139,92,246,0.3)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-300">{card.roman.toUpperCase()}</span>
            <span className="font-bengali text-lg font-bold text-violet-200">{card.bengali}</span>
          </div>

          <p className="text-xs leading-relaxed text-slate-200">{card.hinglishTip}</p>

          <div className="rounded-xl border border-violet-400/20 bg-black/30 px-2.5 py-1.5">
            <div className="text-[11px] font-semibold text-white">{card.exampleRoman}</div>
            <div className="font-bengali text-sm font-bold text-violet-300">{card.exampleBn}</div>
          </div>
        </div>
      </div>
    </button>
  )
}

export default function AksharBridgeDrawer({ open, onClose }) {
  const [filter, setFilter] = useState('All')

  const filteredCards =
    filter === 'All'
      ? AKSHAR_CARDS
      : AKSHAR_CARDS.filter((c) => c.category === filter)

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="fixed right-0 top-0 bottom-0 z-50 flex w-full max-w-xl flex-col border-l border-violet-400/25 bg-[#09061C]/95 backdrop-blur-2xl shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-violet-400/15 px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  <h2 className="font-display text-lg font-bold text-white">
                    Akshar Bridge 3D
                  </h2>
                </div>
                <p className="text-xs text-violet-300/80">
                  Decode Bengali letters using Hindi & Hinglish logic
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/25 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Filter Pills */}
            <div className="flex gap-2 overflow-x-auto border-b border-violet-400/10 px-5 py-3">
              {['All', 'Consonants', 'Vowels', 'Hinglish Hacks'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    playTapClick()
                    setFilter(tab)
                  }}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    filter === tab
                      ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-[0_0_16px_rgba(139,92,246,0.45)]'
                      : 'border border-violet-400/20 bg-white/[0.03] text-slate-300 hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-5">
              {filter === 'Hinglish Hacks' ? (
                <div className="space-y-3">
                  {HINGLISH_PATTERNS.map((item) => (
                    <div
                      key={item.hindi}
                      className="obsidian-card-lite rounded-2xl p-4 border border-violet-400/20"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-300">
                          Hindi: <span className="text-white">{item.hindi}</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <ArrowRight className="h-3.5 w-3.5 text-amber-400" />
                          <span className="rounded-lg bg-violet-500/20 px-2.5 py-1 text-sm font-bold text-violet-200 border border-violet-400/30">
                            {item.bengaliRoman}
                          </span>
                          <span className="font-bengali text-base font-bold text-amber-300">
                            {item.bengaliScript}
                          </span>
                        </div>
                      </div>
                      <p className="mt-2 text-xs text-slate-400">{item.rule}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {filteredCards.map((card) => (
                    <AksharFlipCard key={card.id} card={card} />
                  ))}
                </div>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
