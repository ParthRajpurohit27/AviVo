export default function AviVoLogo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      {/* Glowing 3D AviVo badge */}
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#23165B] via-[#130C38] to-[#08051A] border border-violet-400/35 shadow-[0_0_22px_rgba(139,92,246,0.45),inset_0_1px_0_rgba(255,255,255,0.22)]">
        <svg viewBox="0 0 64 64" className="h-7 w-7" aria-hidden="true">
          <defs>
            <linearGradient id="avivoRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#C4B5FD" />
              <stop offset="55%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#A855F7" />
            </linearGradient>
          </defs>
          <path
            d="M32 10 L48 50 C49 52 47 54 45 54 L39 54 C37 54 36 53 35 51 L32.5 44 L23.5 44 L21 51 C20 53 19 54 17 54 L14 54 C12 54 10 52 11 50 L27 10 C28 8 31 8 32 10 Z M28 24 L24.5 36 L31.5 36 Z"
            fill="url(#avivoRibbon)"
          />
          <path
            d="M21 38 Q32 33 43 38"
            fill="none"
            stroke="#EEF2FF"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="50" cy="15" r="4" fill="#FBBF24" />
        </svg>
      </div>

      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-lg font-bold tracking-tight text-white drop-shadow-[0_0_12px_rgba(167,139,250,0.45)]">
            Avi<span className="bg-gradient-to-r from-violet-300 via-indigo-300 to-amber-300 bg-clip-text text-transparent">Vo</span>
          </span>
          <span className="text-[10px] font-medium tracking-wider uppercase text-violet-300/70">
            Speech Studio
          </span>
        </div>
      )}
    </div>
  )
}
