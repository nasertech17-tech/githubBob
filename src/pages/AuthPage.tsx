import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { getCopy } from '../i18n/translations';
import { Language } from '../types';

interface AuthPageProps {
  lang: Language;
  onSuccess: (customDisplayName?: string, customUsername?: string) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ lang, onSuccess }) => {
  const t = getCopy(lang);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleGoogleAuth = async () => {
    setError('');
    setInfo('');
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        onSuccess();
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: name.trim() });
        }
        await sendEmailVerification(cred.user).catch(() => undefined);
        setInfo(
          lang === 'ar'
            ? 'تم إنشاء الحساب وإرسال رابط التحقق إلى بريدك الإلكتروني.'
            : 'Account created. Please check your inbox to verify your email for full write access.'
        );
        onSuccess(name.trim(), username.trim());
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setError(t.auth.verifyEmailNote);
      } else {
        setError(err instanceof Error ? err.message : 'Authentication failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-[#10141d] border border-slate-800/80 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2 text-center">
          <img
            src="/icon.svg"
            alt="githubBob"
            className="w-12 h-12 mx-auto rounded-xl border border-slate-800"
          />
          <h1 className="text-xl font-bold text-white">{t.auth.title}</h1>
          <p className="text-xs text-slate-400 leading-relaxed">{t.auth.subtitle}</p>
        </div>

        <button
          onClick={handleGoogleAuth}
          disabled={busy}
          className="w-full py-2.5 px-4 rounded-lg bg-white hover:bg-slate-100 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>{t.auth.googleBtn}</span>
        </button>

        <div className="flex items-center gap-3 text-xs text-slate-500">
          <div className="flex-1 h-px bg-slate-800" />
          <span>OR</span>
          <div className="flex-1 h-px bg-slate-800" />
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 bg-[#090b10] border border-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`py-1.5 text-xs font-medium rounded-md ${
              mode === 'login' ? 'bg-slate-800 text-white' : 'text-slate-400'
            }`}
          >
            {t.auth.tabLogin}
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`py-1.5 text-xs font-medium rounded-md ${
              mode === 'register' ? 'bg-slate-800 text-white' : 'text-slate-400'
            }`}
          >
            {t.auth.tabRegister}
          </button>
        </div>

        {error && (
          <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg p-3 leading-relaxed">
            {error}
          </p>
        )}
        {info && (
          <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3 leading-relaxed">
            {info}
          </p>
        )}

        <form onSubmit={handleEmailAuth} className="space-y-3.5">
          {mode === 'register' && (
            <>
              <div className="space-y-1">
                <label className="text-xs text-slate-400 block">{t.auth.nameLabel}</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg bg-[#090b10] border border-slate-800 px-3.5 py-2.5 text-sm text-white"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-400 block">{t.auth.usernameLabel}</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  dir="ltr"
                  placeholder="developer-handle"
                  className="w-full rounded-lg bg-[#090b10] border border-slate-800 px-3.5 py-2.5 text-sm text-white font-mono"
                  required
                />
              </div>
            </>
          )}

          <div className="space-y-1">
            <label className="text-xs text-slate-400 block">{t.auth.emailLabel}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              dir="ltr"
              className="w-full rounded-lg bg-[#090b10] border border-slate-800 px-3.5 py-2.5 text-sm text-white"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs text-slate-400 block">{t.auth.passwordLabel}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              dir="ltr"
              minLength={6}
              className="w-full rounded-lg bg-[#090b10] border border-slate-800 px-3.5 py-2.5 text-sm text-white"
              required
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-sm font-medium text-white transition-colors"
          >
            {busy
              ? t.common.loading
              : mode === 'login'
              ? t.auth.loginBtn
              : t.auth.registerBtn}
          </button>
        </form>
      </div>
    </div>
  );
};
