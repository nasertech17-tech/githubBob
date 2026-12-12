import React, { useMemo, useState } from 'react';
import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react';
import { getCopy } from '../i18n/translations';
import { Language, NotificationItem, PageId, UserProfile } from '../types';
import { Avatar } from '../components/Avatar';

interface NotificationsPageProps {
  lang: Language;
  currentUser: UserProfile | null;
  notifications: NotificationItem[];
  onMarkRead: (id: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onNavigate: (page: PageId) => void;
}

export const NotificationsPage: React.FC<NotificationsPageProps> = ({
  lang,
  currentUser,
  notifications,
  onMarkRead,
  onMarkAllRead,
  onDelete,
  onNavigate,
}) => {
  const t = getCopy(lang);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const filtered = useMemo(
    () =>
      notifications.filter((n) => (filter === 'unread' ? !n.read : true)),
    [notifications, filter]
  );

  if (!currentUser) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-white">{t.notifications.title}</h1>
        <p className="text-sm text-slate-400">{t.repoDetails.signInToInteract}</p>
        <button
          onClick={() => onNavigate('auth')}
          className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white"
        >
          {t.nav.signIn}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{t.notifications.title}</h1>
          <p className="text-sm text-slate-400 mt-1">{t.notifications.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#10141d] border border-slate-800 rounded-lg">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                filter === 'all' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.notifications.all}
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                filter === 'unread' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.notifications.unread}
            </button>
          </div>

          {notifications.some((n) => !n.read) && (
            <button
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-800 bg-[#10141d] hover:border-slate-700 text-xs font-medium text-slate-200 whitespace-nowrap"
            >
              <CheckCheck className="w-3.5 h-3.5 text-blue-400" />
              <span>{t.notifications.markAllRead}</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-[#10141d] border border-slate-800/80 rounded-xl divide-y divide-slate-800/70">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Bell className="w-7 h-7 text-slate-600 mx-auto" />
            <p className="text-sm text-slate-400">{t.notifications.empty}</p>
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n.id}
              className={`p-4 flex items-start justify-between gap-4 ${
                n.read ? 'opacity-70' : 'bg-blue-600/5'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <Avatar src={n.actorAvatarUrl} alt={n.actorName} size="sm" />
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-semibold text-white">{n.title}</p>
                  <p className="text-xs text-slate-400">{n.message}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!n.read && (
                  <button
                    onClick={() => onMarkRead(n.id)}
                    className="p-2 rounded-lg text-blue-400 hover:bg-slate-800"
                    title={t.notifications.markRead}
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => onDelete(n.id)}
                  className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800"
                  title={t.notifications.delete}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
