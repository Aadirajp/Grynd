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
