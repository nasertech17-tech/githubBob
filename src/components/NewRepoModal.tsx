import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Language } from '../types';
import { getCopy } from '../i18n/translations';

interface NewRepoModalProps {
  lang: Language;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    description: string;
    visibility: 'public' | 'private';
    language: string;
    topics: string[];
    initReadme: boolean;
  }) => Promise<void>;
}

const LANGUAGES = ['TypeScript', 'JavaScript', 'Python', 'Rust', 'Go', 'React', 'HTML', 'SQL'];

export const NewRepoModal: React.FC<NewRepoModalProps> = ({
  lang,
  isOpen,
  onClose,
  onSubmit,
}) => {
  const t = getCopy(lang);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [language, setLanguage] = useState('TypeScript');
  const [topicsRaw, setTopicsRaw] = useState('');
  const [initReadme, setInitReadme] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Repository name is required.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim(),
        visibility,
        language,
        topics: topicsRaw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        initReadme,
      });
      setName('');
      setDescription('');
      setTopicsRaw('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create repository.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-[#10141d] border border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">{t.repos.createBtn}</h2>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300 block">
              {t.repos.nameLabel}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="my-awesome-service"
              dir="ltr"
              className="w-full rounded-lg bg-[#090b10] border border-slate-800 focus:border-blue-500 focus:outline-none px-3.5 py-2.5 text-sm text-white font-mono"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300 block">
              {t.repos.descLabel}
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full rounded-lg bg-[#090b10] border border-slate-800 focus:border-blue-500 focus:outline-none px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300 block">
                {t.repos.visLabel}
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#090b10] border border-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setVisibility('public')}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                    visibility === 'public'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t.repos.publicLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility('private')}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                    visibility === 'private'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t.repos.privateLabel}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300 block">
                {t.repos.langLabel}
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-lg bg-[#090b10] border border-slate-800 focus:border-blue-500 focus:outline-none px-3 py-2 text-sm text-white"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300 block">
              {t.repos.topicsLabel}
            </label>
            <input
              type="text"
              value={topicsRaw}
              onChange={(e) => setTopicsRaw(e.target.value)}
              placeholder="api, cli, edge"
              dir="ltr"
              className="w-full rounded-lg bg-[#090b10] border border-slate-800 focus:border-blue-500 focus:outline-none px-3.5 py-2 text-sm text-white font-mono"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={initReadme}
              onChange={(e) => setInitReadme(e.target.checked)}
              className="w-4 h-4 accent-blue-600 rounded"
            />
            <span>{t.repos.initReadme}</span>
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white rounded-lg"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white transition-colors whitespace-nowrap"
            >
              {submitting ? t.common.loading : t.common.create}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
