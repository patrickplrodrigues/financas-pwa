import React, { useState } from 'react';
import { CheckCircle2, Mail, Send } from 'lucide-react';
import { useFinance } from '../store/FinanceContext';

export const AuthGate: React.FC = () => {
  const { signInWithGoogle, signInWithMagicLink } = useFinance();
  const [email, setEmail] = useState('');
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingLink, setLoadingLink] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const handleGoogle = async () => {
    setError(null);
    setLoadingGoogle(true);
    try {
      const err = await signInWithGoogle();
      if (err) {
        setError(
          err.toLowerCase().includes('provider')
            ? 'O login com Google ainda não está ativado no Supabase. Usa o link mágico abaixo para entrar já!'
            : err
        );
      }
    } finally {
      setLoadingGoogle(false);
    }
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setError(null);
    setSentTo(null);
    setLoadingLink(true);
    try {
      const err = await signInWithMagicLink(email);
      if (err) {
        setError(err);
      } else {
        setSentTo(email.trim());
      }
    } finally {
      setLoadingLink(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white font-display font-extrabold text-2xl shadow-md">
            €
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Finanças — Patrick & Sofia
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Acesso privado · sincronização automática entre dispositivos
          </p>
        </div>

        {/* Google Sign-In Button */}
        <button
          type="button"
          onClick={handleGoogle}
          disabled={loadingGoogle}
          className="w-full flex items-center justify-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 text-slate-800 dark:text-white font-semibold py-3 text-sm shadow-xs transition disabled:opacity-50"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.29a7.21 7.21 0 0 1 0-4.58v-3.1H1.28a12 12 0 0 0 0 10.78l4-3.1Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1C6.23 6.86 8.88 4.75 12 4.75Z"
            />
          </svg>
          {loadingGoogle ? 'A abrir Google...' : 'Continuar com Google'}
        </button>

        {/* Divider */}
        <div className="relative flex items-center justify-center">
          <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
          <span className="bg-white dark:bg-slate-900 px-3 text-[11px] text-slate-400 uppercase tracking-wider shrink-0">
            ou link no Gmail
          </span>
          <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
        </div>

        {/* Magic Link Form */}
        {sentTo ? (
          <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-4 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
            <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
              Link enviado!
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Abre o Gmail de <strong>{sentTo}</strong> e clica no link para entrares sem password.
            </p>
            <button
              type="button"
              onClick={() => setSentTo(null)}
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 underline pt-1"
            >
              Usar outro email
            </button>
          </div>
        ) : (
          <form onSubmit={handleMagicLink} className="space-y-3">
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="O teu email Gmail"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={loadingLink || !email.trim()}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold py-3 text-sm shadow-sm transition"
            >
              <Send className="w-4 h-4" />
              {loadingLink ? 'A enviar...' : 'Enviar link de acesso para o Gmail'}
            </button>
          </form>
        )}

        {error && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-400">
            {error}
          </div>
        )}

        <p className="text-[11px] text-center text-slate-400 leading-relaxed">
          Acesso reservado exclusivamente às contas de Patrick e Sofia.
        </p>
      </div>
    </div>
  );
};
