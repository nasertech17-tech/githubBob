import React, { useState } from 'react';
import { CheckCircle2, Globe2, Smartphone } from 'lucide-react';
import { getCopy } from '../i18n/translations';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Language, UserProfile } from '../types';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface SettingsPageProps {
  lang: Language;
  onSetLang: (lang: Language) => void;
  tabSize: number;
  notificationsEnabled: boolean;
  currentUser: UserProfile | null;
  onSavePreferences: (prefs: {
    tabSize: number;
    notificationsEnabled: boolean;
    lang: Language;
  }) => Promise<void>;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  lang,
  onSetLang,
  tabSize,
  notificationsEnabled,
  currentUser,
  onSavePreferences,
}) => {
  const t = getCopy(lang);
  const { isInstalled } = usePWAInstall();
  const [localTabSize, setLocalTabSize] = useState(tabSize);
  const [localNotifs, setLocalNotifs] = useState(notificationsEnabled);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSavePreferences({
        tabSize: localTabSize,
        notificationsEnabled: localNotifs,
        lang,
      });
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">{t.settings.title}</h1>
        <p className="text-sm text-slate-400 mt-1">{t.settings.subtitle}</p>
      </div>

      {savedBanner && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{t.settings.savedSuccess}</span>
        </div>
      )}

      {/* Language & RTL Switcher */}
      <section className="bg-[#10141d] border border-slate-800/80 rounded-xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <Globe2 className="w-5 h-5 text-blue-400 mt-0.5 shrink-0" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white">{t.settings.languageTitle}</h2>
            <p className="text-xs text-slate-400">{t.settings.languageDesc}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 max-w-sm">
          <button
            onClick={() => onSetLang('en')}
            className={`py-2.5 px-4 rounded-lg border text-xs font-medium transition-colors ${
              lang === 'en'
                ? 'border-blue-500 bg-blue-600/15 text-white'
                : 'border-slate-800 bg-[#090b10] text-slate-400 hover:text-white'
            }`}
          >
            English (LTR)
          </button>
          <button
            onClick={() => onSetLang('ar')}
            className={`py-2.5 px-4 rounded-lg border text-xs font-medium transition-colors ${
              lang === 'ar'
                ? 'border-blue-500 bg-blue-600/15 text-white'
                : 'border-slate-800 bg-[#090b10] text-slate-400 hover:text-white'
            }`}
          >
            العربية (RTL)
          </button>
        </div>
      </section>

      {/* Code Editor Preferences */}
      <section className="bg-[#10141d] border border-slate-800/80 rounded-xl p-5 space-y-4">
        <h2 className="text-base font-semibold text-white">{t.settings.editorTitle}</h2>
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm text-slate-300">{t.settings.tabSize}</span>
          <select
            value={localTabSize}
            onChange={(e) => setLocalTabSize(Number(e.target.value))}
            className="rounded-lg bg-[#090b10] border border-slate-800 px-3 py-2 text-xs text-white font-mono"
          >
            <option value={2}>2 spaces</option>
            <option value={4}>4 spaces</option>
            <option value={8}>8 spaces</option>
          </select>
        </div>
      </section>

      {/* Notifications */}
      <section className="bg-[#10141d] border border-slate-800/80 rounded-xl p-5 space-y-4">
        <h2 className="text-base font-semibold text-white">{t.settings.notificationsTitle}</h2>
        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <span className="text-sm text-slate-300">{t.settings.notificationsToggle}</span>
          <input
            type="checkbox"
            checked={localNotifs}
            onChange={(e) => setLocalNotifs(e.target.checked)}
            className="w-4 h-4 accent-blue-600"
          />
        </label>
      </section>

      {/* Android & Desktop PWA */}
      <section className="bg-[#10141d] border border-slate-800/80 rounded-xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <Smartphone className="w-5 h-5 text-blue-400 mt-0.5 shrink-0" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white">{t.settings.pwaTitle}</h2>
            <p className="text-xs text-slate-400">{t.settings.pwaDesc}</p>
          </div>
        </div>

        {isInstalled ? (
          <p className="text-xs text-emerald-400 font-medium">{t.settings.pwaInstalled}</p>
        ) : (
          <PWAInstallButton label={t.common.installApp} />
        )}
      </section>

      {currentUser && (
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors"
          >
            {saving ? t.common.loading : t.settings.saveSettings}
          </button>
        </div>
      )}
    </div>
  );
};
