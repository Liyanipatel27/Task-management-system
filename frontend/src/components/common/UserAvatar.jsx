import React from 'react';

const UserAvatar = ({ user, size = 'md', showName = false, showRole = false }) => {
  if (!user) return null;

  const statusColors = {
    Online: 'bg-emerald-500',
    Away: 'bg-amber-500',
    'Be Right Back': 'bg-amber-500',
    Meeting: 'bg-rose-500',
    Busy: 'bg-rose-500',
    DND: 'bg-rose-500',
    Presenting: 'bg-rose-500',
    'In a Call': 'bg-rose-500',
    Offline: 'bg-slate-400'
  };

  const nameInitial = user.name ? user.name.charAt(0) : 'U';

  const sizeClasses = {
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-12 w-12 text-base',
    xl: 'h-20 w-20 text-xl',
    xxl: 'h-32 w-32 text-3xl'
  };

  const dotSizeClasses = {
    xs: 'w-2 h-2 border',
    sm: 'w-2.5 h-2.5 border-2',
    md: 'w-3 h-3 border-2',
    lg: 'w-3.5 h-3.5 border-2',
    xl: 'w-5 h-5 border-[3px]',
    xxl: 'w-8 h-8 border-[4px]'
  };

  const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace('/api', '');
  const imageUrl = user.profilePhoto ? `${baseUrl}${user.profilePhoto}` : null;

  return (
    <div className="flex items-center gap-3">
      <div className="relative shrink-0">
        <div className={`${sizeClasses[size] || sizeClasses.md} rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold uppercase shadow-sm border border-slate-200 overflow-hidden`}>
          {imageUrl ? (
            <img src={imageUrl} alt={user.name} className="h-full w-full object-cover" />
          ) : (
            nameInitial
          )}
        </div>
        <span className={`absolute -bottom-0.5 -right-0.5 ${dotSizeClasses[size] || dotSizeClasses.md} border-white rounded-full ${statusColors[user.status] || 'bg-slate-400'}`}></span>
      </div>
      
      {(showName || showRole) && (
        <div className="flex flex-col min-w-0">
          {showName && (
            <span className="text-sm font-semibold text-slate-800 truncate">
              {user.name}
            </span>
          )}
          {showRole && (
            <span className="text-[11px] text-slate-500 truncate">
              {user.role}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default UserAvatar;
