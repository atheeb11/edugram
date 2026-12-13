import React from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { AppNotification } from '../types/edugram';

interface NotificationsSheetProps {
  open: boolean;
  notifications: AppNotification[];
  onClose: () => void;
  onMarkAllRead: () => void;
}

export const NotificationsSheet: React.FC<NotificationsSheetProps> = ({
  open,
  notifications,
  onClose,
  onMarkAllRead,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-sm bg-white h-full shadow-2xl flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#1A73E8]" />
            <h2 className="text-base font-bold text-[#0F172A]">Notifications</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A73E8] hover:underline"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Mark read
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 space-y-1 transition ${n.read ? 'bg-white' : 'bg-[#EFF6FF]/60'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F172A]">{n.title}</span>
                {!n.read && <span className="w-2 h-2 rounded-full bg-[#1A73E8] shrink-0" />}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{n.body}</p>
              <span className="text-[10px] text-slate-400">{n.timeAgo}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
