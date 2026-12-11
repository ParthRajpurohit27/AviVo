import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Mail, Lock, User, Sparkles, LogOut, Cloud, HardDrive, RefreshCw } from 'lucide-react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { playTapClick } from '../utils/soundFx'

export default function AuthModal({
  open,
  onClose,
  user,
  progress,
  cloudSync = { status: 'idle', error: '' },
  onManualSync,
  onDemoLogin,
  onSignOut,
}) {
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')

    if (!email.trim() || password.length < 6) {
      setError('Enter a valid email and at least a 6-character password.')
      return
    }

    setLoading(true)
    try {
      if (isSupabaseConfigured && supabase) {
        if (mode === 'signup') {
          const { data, error: signUpErr } = await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              data: { display_name: name.trim() || email.split('@')[0] },
            },
          })
          if (signUpErr) throw signUpErr
          if (data?.user && !data?.session) {
            setMessage('Account created! Check your email inbox to confirm, then log in.')
          } else {
            onClose()
          }
        } else {
          const { error: loginErr } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          })
          if (loginErr) throw loginErr
          onClose()
        }
      } else {
        // Seamless Local/Demo mode when Supabase keys aren't configured yet
        const displayName = name.trim() || email.split('@')[0] || 'Explorer'
        onDemoLogin({
          id: `demo-${email.trim().toLowerCase()}`,
          email: email.trim(),
          displayName,
          isDemo: true,
        })
        onClose()
      }
    } catch (err) {
      setError(err.message || 'Could not sign in right now.')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSignIn = async () => {
    setError('')
    setMessage('')
    playTapClick()

    if (isSupabaseConfigured && supabase) {
      setLoading(true)
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      })
      setLoading(false)
      if (oauthErr) setError(oauthErr.message)
    } else {
      onDemoLogin({
        id: 'demo-google-user',
        email: 'learner@avivo.app',
        displayName: 'Google Demo Learner',
        isDemo: true,
      })
      onClose()
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
            className="obsidian-glass relative z-10 w-full max-w-md rounded-3xl p-6"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-xl border border-violet-400/20 bg-white/5 text-slate-300 hover:text-white"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>

            {user ? (
              <div className="space-y-4 text-center pt-2">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-[0_0_24px_rgba(139,92,246,0.5)]">
                  <User className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold text-white">
                    {user.displayName || progress.display_name}
                  </h3>
                  <p className="text-xs text-slate-400">{user.email}</p>
                </div>

                <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-500/15 px-3 py-1 text-[11px] font-semibold text-violet-200">
                  {isSupabaseConfigured && !user.isDemo ? (
                    <>
                      <Cloud
                        className={`h-3.5 w-3.5 ${
                          cloudSync.status === 'error' ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      />
                      <span>
                        {cloudSync.status === 'syncing'
                          ? 'Syncing to Supabase...'
                          : cloudSync.status === 'error'
                            ? 'Cloud Sync Error'
                            : 'Synced to Supabase Cloud'}
                      </span>
                    </>
                  ) : (
                    <>
                      <HardDrive className="h-3.5 w-3.5 text-amber-300" />
                      <span>Local Demo Mode (No .env Supabase keys)</span>
                    </>
                  )}
                </div>

                {isSupabaseConfigured && !user.isDemo && cloudSync.status === 'error' && (
                  <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-left text-[11px] text-rose-200">
                    <div>{cloudSync.error}</div>
                    <div className="mt-1 text-rose-200/80">
                      Make sure you ran the <code>user_progress</code> SQL in Supabase Dashboard.
                    </div>
                  </div>
                )}

                {isSupabaseConfigured && !user.isDemo && onManualSync && (
                  <button
                    type="button"
                    onClick={() => {
                      playTapClick()
                      onManualSync()
                    }}
                    className="mx-auto inline-flex items-center gap-1.5 rounded-lg border border-violet-400/25 bg-white/5 px-3 py-1 text-[11px] font-semibold text-violet-200 hover:bg-white/10"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${cloudSync.status === 'syncing' ? 'animate-spin' : ''}`}
                    />
                    <span>Sync Now</span>
                  </button>
                )}

                <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                  <div className="rounded-xl border border-white/10 bg-black/30 p-3">
                    <div className="text-[11px] text-slate-400">XP</div>
                    <div className="font-display text-lg font-bold text-amber-300">{progress.xp}</div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-black/30 p-3">
                    <div className="text-[11px] text-slate-400">Streak</div>
                    <div className="font-display text-lg font-bold text-orange-300">
                      {progress.streak}d
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-black/30 p-3">
                    <div className="text-[11px] text-slate-400">Lessons</div>
                    <div className="font-display text-lg font-bold text-emerald-300">
                      {progress.completed_lessons.length}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playTapClick()
                    onSignOut()
                    onClose()
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/15 py-2.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </button>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  <h3 className="font-display text-xl font-bold text-white">
                    {mode === 'login' ? 'Welcome Back to AviVo' : 'Create AviVo Account'}
                  </h3>
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  Save your XP, streak & unlocked worlds — guest progress merges automatically!
                </p>

                {/* Status Badge */}
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-violet-400/20 bg-black/35 px-2.5 py-1 text-[11px] text-violet-200/90">
                  {isSupabaseConfigured ? (
                    <>
                      <Cloud className="h-3 w-3 text-emerald-400" />
                      <span>Cloud Sync Ready</span>
                    </>
                  ) : (
                    <>
                      <HardDrive className="h-3 w-3 text-amber-300" />
                      <span>Local Mode (.env Supabase keys not set yet)</span>
                    </>
                  )}
                </div>

                {/* Tabs */}
                <div className="mt-4 grid grid-cols-2 rounded-xl border border-violet-400/20 bg-black/35 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login')
                      setError('')
                      setMessage('')
                    }}
                    className={`rounded-lg py-1.5 text-xs font-bold transition ${
                      mode === 'login'
                        ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup')
                      setError('')
                      setMessage('')
                    }}
                    className={`rounded-lg py-1.5 text-xs font-bold transition ${
                      mode === 'signup'
                        ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                  {mode === 'signup' && (
                    <div className="relative">
                      <User className="absolute left-3.5 top-3 h-4 w-4 text-violet-300/70" />
                      <input
                        type="text"
                        placeholder="Your name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-xl border border-violet-400/25 bg-[#0C0823] py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
                      />
                    </div>
                  )}

                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 h-4 w-4 text-violet-300/70" />
                    <input
                      type="email"
                      placeholder="Email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full rounded-xl border border-violet-400/25 bg-[#0C0823] py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
                    />
                  </div>

                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3 h-4 w-4 text-violet-300/70" />
                    <input
                      type="password"
                      placeholder="Password (min 6 chars)"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="w-full rounded-xl border border-violet-400/25 bg-[#0C0823] py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
                    />
                  </div>

                  {error && (
                    <div className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                      {error}
                    </div>
                  )}
                  {message && (
                    <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200">
                      {message}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-3d-primary w-full rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 py-2.5 text-sm font-bold text-white disabled:opacity-60"
                  >
                    {loading
                      ? 'Please wait...'
                      : mode === 'login'
                        ? 'Login & Sync Progress'
                        : 'Create Account & Merge XP'}
                  </button>
                </form>

                {/* Google Sign-In UI */}
                <div className="my-3.5 flex items-center gap-2 text-[11px] text-slate-400">
                  <span className="h-px flex-1 bg-violet-400/20" />
                  <span>or</span>
                  <span className="h-px flex-1 bg-violet-400/20" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  className="tile-3d flex w-full items-center justify-center gap-2.5 rounded-xl border border-violet-400/30 bg-[#150F3B] py-2.5 text-xs font-bold text-white"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playTapClick()
                    onClose()
                  }}
                  className="mt-3 w-full py-1.5 text-xs font-semibold text-violet-300/80 hover:text-white"
                >
                  Continue as Guest
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
