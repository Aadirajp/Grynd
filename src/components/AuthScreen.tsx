import { useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';

export function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (mode === 'login') {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) setError(signInErr.message);
      } else {
        const { error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (signUpErr) {
          setError(signUpErr.message);
        } else {
          setMessage('Account created. Check your email if confirmation is enabled, or sign in.');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen blueprint-grid flex items-center justify-center p-4">
      <div className="w-full max-w-[420px] border border-[var(--border-strong)] rounded-[3px] bg-[var(--bg-paper)]">
        {/* Header Block */}
        <div className="bg-[var(--bg-espresso)] text-[var(--ink-espresso-text)] p-5 border-b border-[var(--border-strong)] flex items-center justify-between">
          <div>
            <div className="font-wordmark text-[26px] tracking-[-0.04em] leading-none">
              GRYND
            </div>
            <div className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--ink-espresso-muted)] mt-1">
              MULTI-DEVICE DSA CLOUD SYNC
            </div>
          </div>
          <img
            src="/grynd-logo-light.png"
            alt="GRYND Logo"
            width={40}
            height={40}
            className="w-10 h-10 object-contain shrink-0"
          />
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-2 border-b border-[var(--border-strong)] font-mono-tech text-[11px]">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
              setMessage(null);
            }}
            className={`py-2 uppercase tracking-[0.08em] cursor-pointer transition-colors duration-[120ms] ${
              mode === 'login'
                ? 'bg-[var(--ink-primary)] text-[var(--ink-inverted)] font-semibold'
                : 'bg-[var(--bg-panel)] text-[var(--ink-primary)]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
              setMessage(null);
            }}
            className={`py-2 uppercase tracking-[0.08em] border-l border-[var(--border-strong)] cursor-pointer transition-colors duration-[120ms] ${
              mode === 'signup'
                ? 'bg-[var(--ink-primary)] text-[var(--ink-inverted)] font-semibold'
                : 'bg-[var(--bg-panel)] text-[var(--ink-primary)]'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-3.5 font-mono-tech">
          <label className="flex flex-col gap-1">
            <span className="text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
              EMAIL ADDRESS
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="climber@domain.com"
              className="px-3 py-2 text-[12px] bg-[var(--bg-paper)] border border-[var(--border-strong)] rounded-[2px] text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)] focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
              PASSWORD
            </span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="px-3 py-2 text-[12px] bg-[var(--bg-paper)] border border-[var(--border-strong)] rounded-[2px] text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)] focus:outline-none"
            />
          </label>

          {error && (
            <div className="p-2.5 border border-[var(--accent-terracotta)] bg-[var(--bg-panel)] text-[11px] text-[var(--ink-primary)] rounded-[2px]">
              ERROR: {error}
            </div>
          )}

          {message && (
            <div className="p-2.5 border border-[var(--border-strong)] bg-[var(--bg-panel)] text-[11px] text-[var(--ink-primary)] rounded-[2px]">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 py-2.5 px-4 bg-[var(--ink-primary)] text-[var(--ink-inverted)] text-[12px] font-semibold uppercase tracking-[0.08em] rounded-[3px] hover:opacity-90 transition-colors duration-[120ms] cursor-pointer disabled:opacity-60"
          >
            {loading
              ? 'AUTHENTICATING...'
              : mode === 'login'
              ? 'OPEN DRAFTING SHEET'
              : 'REGISTER & SYNC'}
          </button>
        </form>
      </div>
    </div>
  );
}
