import { Sparkles, ExternalLink } from 'lucide-react'

export default function CreatorFooter() {
  return (
    <footer className="relative z-20 mt-10 pb-8 pt-4 px-4">
      <div className="mx-auto flex max-w-md items-center justify-center">
        <div className="obsidian-glass flex items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm text-slate-300 border border-violet-400/25 shadow-[0_0_28px_rgba(139,92,246,0.22)]">
          <Sparkles className="h-3.5 w-3.5 text-amber-400 shrink-0" />
          <span>Crafted by</span>
          <a
            href="https://parth27.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1 font-display font-bold bg-gradient-to-r from-violet-300 via-fuchsia-300 to-amber-300 bg-clip-text text-transparent transition-all duration-300 hover:from-amber-200 hover:via-violet-200 hover:to-amber-400 hover:drop-shadow-[0_0_12px_rgba(251,191,36,0.6)]"
          >
            <span>Parth Rajpurohit</span>
            <ExternalLink className="h-3 w-3 text-amber-300/80 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </div>
      </div>
    </footer>
  )
}
