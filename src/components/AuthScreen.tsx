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
      <div className="w-full max-w-[420px] border border-[#332722] rounded-[3px] bg-[#F4F1EA]">
        {/* Header Block */}
        <div className="bg-[#3D2F29] text-[#F4F1EA] p-5 border-b border-[#332722] flex items-center justify-between">
          <div>
            <div className="font-wordmark text-[26px] tracking-[-0.04em] leading-none">
              GRYND
            </div>
            <div className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#D5CEC0] mt-1">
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
        <div className="grid grid-cols-2 border-b border-[#332722] font-mono-tech text-[11px]">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
              setMessage(null);
            }}
            className={`py-2 uppercase tracking-[0.08em] cursor-pointer transition-colors duration-[120ms] ${
              mode === 'login'
                ? 'bg-[#332722] text-[#F4F1EA] font-semibold'
                : 'bg-[#ECE7DC] text-[#332722]'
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
            className={`py-2 uppercase tracking-[0.08em] border-l border-[#332722] cursor-pointer transition-colors duration-[120ms] ${
              mode === 'signup'
                ? 'bg-[#332722] text-[#F4F1EA] font-semibold'
                : 'bg-[#ECE7DC] text-[#332722]'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-3.5 font-mono-tech">
          <label className="flex flex-col gap-1">
            <span className="text-[10px] uppercase tracking-[0.1em] text-[#7A6C61]">
              EMAIL ADDRESS
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="climber@domain.com"
              className="px-3 py-2 text-[12px] bg-[#F4F1EA] border border-[#332722] rounded-[2px] text-[#332722] focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[10px] uppercase tracking-[0.1em] text-[#7A6C61]">
              PASSWORD
            </span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="px-3 py-2 text-[12px] bg-[#F4F1EA] border border-[#332722] rounded-[2px] text-[#332722] focus:outline-none"
            />
          </label>

          {error && (
            <div className="p-2.5 border border-[#8C6239] bg-[#ECE7DC] text-[11px] text-[#332722] rounded-[2px]">
              ERROR: {error}
            </div>
          )}

          {message && (
            <div className="p-2.5 border border-[#332722] bg-[#ECE7DC] text-[11px] text-[#332722] rounded-[2px]">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 py-2.5 px-4 bg-[#332722] text-[#F4F1EA] text-[12px] font-semibold uppercase tracking-[0.08em] rounded-[3px] hover:bg-[#3D2F29] transition-colors duration-[120ms] cursor-pointer disabled:opacity-60"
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
