import React from 'react';
import { BadgeCheck, Building2, GraduationCap, ShieldCheck } from 'lucide-react';
import { AccountRole } from '../types/edugram';

export const EduGramLogo: React.FC<{ size?: 'sm' | 'md' | 'lg'; showTagline?: boolean }> = ({
  size = 'md',
  showTagline = false,
}) => {
  const imgSizes = {
    sm: 'h-8 w-8 rounded-lg',
    md: 'h-10 w-10 rounded-xl',
    lg: 'h-16 w-16 rounded-2xl',
  };
  const textSizes = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-3xl',
  };

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <img
        src="/edugram-logo.jpg"
        alt="EduGram Logo"
        className={`${imgSizes[size]} object-cover border border-slate-200 shadow-xs bg-white`}
      />
      <div className="flex flex-col leading-none">
        <span className={`font-display font-extrabold tracking-tight ${textSizes[size]}`}>
          <span className="text-[#0B1E3D]">Edu</span>
          <span className="text-[#1A73E8]">Gram</span>
        </span>
        {showTagline && (
          <span className="text-[11px] font-medium text-slate-500 tracking-wide mt-0.5">
            Global Student Network
          </span>
        )}
      </div>
    </div>
  );
};

export const RoleBadge: React.FC<{
  role: AccountRole;
  verified?: boolean;
  label?: string;
  compact?: boolean;
}> = ({ role, verified, label, compact = false }) => {
  const roleMap: Record<AccountRole, { text: string; bg: string; fg: string; icon: React.ReactNode }> = {
    student: {
      text: 'Student',
      bg: 'bg-blue-50',
      fg: 'text-blue-700',
      icon: <GraduationCap className="w-3 h-3" />,
    },
    lecturer: {
      text: 'Lecturer',
      bg: 'bg-violet-50',
      fg: 'text-violet-700',
      icon: <ShieldCheck className="w-3 h-3" />,
    },
    university: {
      text: 'University',
      bg: 'bg-slate-100',
      fg: 'text-[#0B1E3D]',
      icon: <Building2 className="w-3 h-3" />,
    },
    other: {
      text: 'Member',
      bg: 'bg-slate-100',
      fg: 'text-slate-700',
      icon: <GraduationCap className="w-3 h-3" />,
    },
  };

  const info = roleMap[role];

  return (
    <span className="inline-flex items-center gap-1 flex-wrap">
      {verified && (
        <span
          title={label || `Verified ${info.text}`}
          className="inline-flex items-center text-[#1A73E8]"
        >
          <BadgeCheck className="w-4 h-4 fill-[#1A73E8] text-white" />
        </span>
      )}
      {!compact && (
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${info.bg} ${info.fg}`}
        >
          {info.icon}
          {info.text}
        </span>
      )}
    </span>
  );
};

export const AVATAR_MAP: Record<string, string> = {
  AR: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
  EZ: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80',
  ER: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=256&q=80',
  KS: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80',
  OX: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&q=80',
  EM: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
  AO: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=256&q=80',
  ML: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=256&q=80',
  PN: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=256&q=80',
  NU: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=256&q=80',
  CM: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=256&q=80',
  EU: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=256&q=80',
};

export const Avatar: React.FC<{
  src?: string;
  initials: string;
  color: string;
  alt?: string;
  className?: string;
}> = ({ src, initials, color, alt, className = 'w-10 h-10 text-xs' }) => {
  const [imgError, setImgError] = React.useState(false);
  const resolvedSrc = src || AVATAR_MAP[initials];

  if (resolvedSrc && !imgError) {
    return (
      <img
        src={resolvedSrc}
        alt={alt || initials}
        onError={() => setImgError(true)}
        className={`${className} rounded-full object-cover shrink-0 border border-slate-200/80 bg-slate-100`}
      />
    );
  }

  return (
    <div
      style={{ backgroundColor: color }}
      className={`${className} rounded-full flex items-center justify-center text-white font-bold shrink-0`}
    >
      {initials}
    </div>
  );
};
