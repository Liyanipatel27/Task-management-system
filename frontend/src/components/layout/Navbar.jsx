import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUsersAPI, updateUserStatusAPI, getUserProfileAPI, getNotificationsAPI, markNotificationReadAPI, deleteNotificationAPI, getRecentChatsAPI } from '../../services/api';
import UserAvatar from '../common/UserAvatar';
import StatusIndicator from '../common/StatusIndicator';
import usePresence from '../../hooks/usePresence';
import { ChevronDown, Search, Users, Activity, Bell, BellOff, MessageSquare, CheckCircle, Clock, Trash2, X } from 'lucide-react';

const Navbar = ({ toggleSidebar }) => {
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showTeam, setShowTeam] = useState(false);
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [status, setStatus] = useState('Online');
  const dropdownRef = useRef(null);
  const notificationsRef = useRef(null);
  const statusMenuRef = useRef(null);
  const sharedSocket = usePresence(userData?.id);
  const [unreadCount, setUnreadCount] = useState(0);
  const [chatUnreadCount, setChatUnreadCount] = useState(0);
  const [isMuted, setIsMuted] = useState(localStorage.getItem('notificationsMuted') === 'true');
  const [activeToast, setActiveToast] = useState(null);

  // Initialize status from profile
  const fetchNotifs = async () => {
    try {
      const [notifs, recentChats] = await Promise.all([
        getNotificationsAPI(),
        getRecentChatsAPI()
      ]);
      setNotifications(notifs);
      setUnreadCount(notifs.filter(n => !n.isRead).length);
      setChatUnreadCount(recentChats.filter(r => r.unreadCount > 0).length);
    } catch (err) {
      console.error('Failed to fetch notifications');
    }
  };

  const showToast = (notif) => {
    if (isMuted) return;
    setActiveToast(notif);
    setTimeout(() => setActiveToast(null), 5000);
  };

  useEffect(() => {
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const profile = await getUserProfileAPI();
        setUserData(profile);
        setStatus(profile.lastManualStatus || profile.status || 'Online');
      } catch (err) {
        console.error('Failed to fetch user profile');
        const userStr = localStorage.getItem('user');
        if (userStr) {
          try {
            const user = JSON.parse(userStr);
            setUserData(user);
            setStatus(user.status || 'Online');
          } catch (e) {}
        }
      }
    };
    fetchProfile();
    fetchNotifs();
  }, []);

  // 1. Handle real-time updates via usePresence singleton socket
  useEffect(() => {
    if (!sharedSocket || !userData?.id) return;

    // Handle real-time status updates for the team
    sharedSocket.on('status-updated', ({ userId, status: newStatus }) => {
        setUsers(prev => {
            const user = prev.find(u => u.id === userId);
            // Even if status is same, we update the lastSeen to 'now' to keep list fresh
            return prev.map(u => u.id === userId ? { ...u, status: newStatus, lastSeen: new Date() } : u);
        });
        
        // If it's the current user, update their local status state
        if (userId.toString() === userData.id.toString()) {
            setStatus(newStatus);
        }
    });

    // Real-time notification handler
    sharedSocket.on('notification', (notif) => {
        setNotifications(prev => [notif, ...prev].slice(0, 30));
        setUnreadCount(prev => prev + 1);
        showToast(notif);
        window.dispatchEvent(new CustomEvent('new-notification', { detail: notif }));
    });

    sharedSocket.on('chat_notification', (data) => {
        const currentMuted = JSON.parse(localStorage.getItem('user'))?.mutedUserIds || [];
        if (!currentMuted.includes(data.senderId)) {
            const isActiveChat = window.location.pathname === '/chat' && document.hasFocus();
            if (!isActiveChat) {
                showToast(data);
            }
            window.dispatchEvent(new CustomEvent('new-notification', { detail: data }));
        }
        fetchNotifs();
    });

    sharedSocket.on('receive_private_message', (msg) => {
        fetchNotifs();
        // UI Toasts and Chrome Desktop notifications are handled exclusively by target 'chat_notification'
        // to prevent duplicate identical toasts from spawning globally.
    });

    sharedSocket.on('update_unread', () => {
        fetchNotifs();
    });

    return () => {
      sharedSocket.off('status-updated');
      sharedSocket.off('notification');
      sharedSocket.off('chat_notification');
      sharedSocket.off('receive_private_message');
      sharedSocket.off('update_unread');
    };
  }, [sharedSocket, userData?.id]);

  // Fetch all users for team status visibility
  const fetchTeamStatus = async () => {
    try {
      const data = await getUsersAPI();
      setUsers(data);
    } catch (err) {
      console.error('Failed to fetch team status');
    }
  };

  useEffect(() => {
    if (showTeam) {
      fetchTeamStatus();
      const interval = setInterval(fetchTeamStatus, 30000);
      return () => clearInterval(interval);
    }
  }, [showTeam]);

  // Handle filtering
  useEffect(() => {
    if (!searchTerm) {
      setFilteredUsers(users);
    } else {
      const lowerSearch = searchTerm.toLowerCase();
      setFilteredUsers(users.filter(u => 
        u.name.toLowerCase().includes(lowerSearch) || 
        u.role.toLowerCase().includes(lowerSearch)
      ));
    }
  }, [searchTerm, users]);

  // Handle clicking outside of dropdowns
  useEffect(() => {
    const handleNewNotif = () => setUnreadCount(prev => prev + 1);
    const handleReadNotif = () => setUnreadCount(prev => Math.max(0, prev - 1));
    
    window.addEventListener('new-notification', handleNewNotif);
    window.addEventListener('notification-read', handleReadNotif);
    
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowTeam(false);
      }
      if (statusMenuRef.current && !statusMenuRef.current.contains(event.target)) {
        setShowStatusMenu(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('new-notification', handleNewNotif);
      window.removeEventListener('notification-read', handleReadNotif);
    };
  }, []);

  const handleStatusChange = async (newStatus) => {
    try {
      // 1. Persist to DB
      await updateUserStatusAPI(newStatus);
      
      // 2. Immediate socket broadcast
      if (sharedSocket?.connected) {
        sharedSocket.emit('manualStatus', { status: newStatus });
      }
      
      setStatus(newStatus);
      setShowStatusMenu(false);
    } catch (err) {
      console.error('Failed to update status');
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      try {
        await markNotificationReadAPI(notif.id);
        setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, isRead: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
      } catch (err) {
        console.error('Failed to mark notification as read');
      }
    }
    setShowNotifications(false);
    
    switch (notif.type) {
        case 'CHAT':
            navigate('/chat');
            break;
        case 'TASK_ASSIGNED':
        case 'TASK_COMPLETED':
            if (notif.targetId) navigate(`/tasks/${notif.targetId}`);
            else navigate('/tasks');
            break;
        case 'MEETING_INVITATION':
            if (notif.targetId) navigate(`/meetings/${notif.targetId}`);
            else navigate('/meetings');
            break;
        case 'INFO':
            if (notif.title?.includes('Project')) {
                if (notif.targetId) navigate(`/projects/${notif.targetId}`);
                else navigate('/projects');
            } else {
                navigate('/dashboard');
            }
            break;
        default:
            navigate('/dashboard');
    }
  };

  const handleDeleteNotification = async (e, id) => {
    e.stopPropagation();
    try {
      await deleteNotificationAPI(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
      const notif = notifications.find(n => n.id === id);
      if (notif && !notif.isRead) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error('Failed to delete notification');
    }
  };

  const toggleMute = () => {
    const newState = !isMuted;
    setIsMuted(newState);
    localStorage.setItem('notificationsMuted', newState);
  };

  const statusColors = {
    Online: 'bg-emerald-500',
    Away: 'bg-amber-500',
    Meeting: 'bg-rose-500',
    Busy: 'bg-rose-500',
    DND: 'bg-rose-500',
    Offline: 'bg-slate-400',
    'Be Right Back': 'bg-amber-500'
  };

  const statusTextColors = {
    Online: 'text-emerald-600',
    Away: 'text-amber-600',
    Meeting: 'text-rose-600',
    Busy: 'text-rose-600',
    DND: 'text-rose-600',
    Offline: 'text-slate-500',
    'Be Right Back': 'text-amber-600'
  };

  const getTimeAgo = (date) => {
    if (!date) return 'Never';
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return new Date(date).toLocaleDateString();
  };

  return (
    <>
      {/* Toast Notification */}
      {activeToast && (
        <div className="fixed top-20 right-4 lg:right-8 z-[100] animate-in fade-in slide-in-from-right-4 duration-300">
          <div className="bg-white/95 backdrop-blur-md border border-brand-primary/10 shadow-2xl rounded-2xl p-4 flex items-center gap-4 min-w-[320px] max-w-sm ring-1 ring-black/5">
            <div className={`p-2.5 rounded-xl shrink-0 ${activeToast.type === 'CHAT' ? 'bg-brand-primary/10 text-brand-primary' : 'bg-amber-100 text-amber-600'}`}>
              {activeToast.type === 'CHAT' ? <MessageSquare className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
            </div>
            <div className="flex-1 min-w-0 pr-2">
              <h4 className="text-sm font-bold text-slate-800 truncate mb-0.5">{activeToast.title}</h4>
              <p className="text-xs text-slate-500 line-clamp-1">{activeToast.message}</p>
            </div>
            <button 
              onClick={() => setActiveToast(null)}
              className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-300 hover:text-slate-500 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <header className="bg-white/90 backdrop-blur-md border-b border-slate-200/80 h-16 flex items-center justify-between px-4 lg:px-8 z-20 sticky top-0">
      
      {/* Mobile toggle */}
      <div className="flex items-center gap-3">
        <button 
          onClick={toggleSidebar}
          className="lg:hidden p-2 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        
        <span className="text-base font-bold text-slate-800 lg:hidden">TMS</span>
      </div>

      {/* Right side stuff */}
      <div className="flex items-center gap-4 ml-auto">
        
        {/* Team Status Trigger */}
        <div className="relative" ref={dropdownRef}>
          <button 
            onClick={() => setShowTeam(!showTeam)}
            className={`p-2 rounded-xl transition-all relative ${showTeam ? 'bg-brand-primary/10 text-brand-primary' : 'text-slate-500 hover:bg-slate-100'}`}
            title="Team Status"
          >
            <Users className="w-5.5 h-5.5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 border-2 border-white rounded-full"></span>
          </button>

          {/* Team Status Dropdown */}
          {showTeam && (
            <div className="absolute right-0 lg:-right-4 top-12 w-80 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-brand-primary" />
                  <h3 className="font-bold text-slate-800 text-sm">Team Activity</h3>
                </div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Live Updates</span>
              </div>
              
              <div className="p-3 border-b border-slate-50">
                <div className="relative">
                    <input
                      type="text"
                      placeholder="Search members..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all font-medium"
                    />
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="max-h-[340px] overflow-y-auto overflow-x-hidden custom-scrollbar">
                {filteredUsers.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">No members found.</div>
                ) : (
                  <div className="divide-y divide-slate-50">
                    {filteredUsers.map(u => (
                      <div key={u.id} className="px-4 py-3 flex items-center gap-3 hover:bg-slate-50 transition-all group">
                        <UserAvatar user={u} size="sm" showName={true} showRole={true} />
                        <div className="ml-auto text-right">
                          <span className="text-[10px] text-slate-400 font-semibold block group-hover:text-brand-primary transition-colors">
                            {u.status === 'Online' ? 'Active now' : u.status === 'Meeting' ? 'In Meeting' : getTimeAgo(u.lastSeen)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="px-4 py-3 bg-slate-50/80 border-t border-slate-100 text-center">
                <button 
                  onClick={() => {
                    setShowTeam(false); 
                    navigate('/users');
                  }} 
                  className="text-xs font-bold text-brand-primary hover:text-brand-primary/80 hover:underline transition-colors"
                >
                  View All Organization Members
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Notifications Trigger */}
        <div className="relative" ref={notificationsRef}>
          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            className={`p-2.5 rounded-xl transition-all relative ${showNotifications ? 'bg-brand-primary/10 text-brand-primary' : 'text-slate-500 hover:bg-slate-100 hover:text-brand-primary'}`}
            title="Notifications"
          >
            <Bell className="w-5.5 h-5.5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[18px] h-[18px] bg-red-500 border-2 border-white rounded-full flex items-center justify-center text-[10px] font-bold text-white px-0.5 animate-bounce">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-50 animate-in fade-in zoom-in duration-200">
               <div className="p-4 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-slate-800 text-sm">Notifications</h3>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      if (Notification.permission === 'granted') {
                        try {
                          window._testNotif = new Notification('Direct Test', { 
                            body: 'Chrome passed this to Windows.',
                            requireInteraction: true // Forces Chrome to keep the notification persistent
                          });
                          window._testNotif.onerror = (err) => alert("Chrome API rejected it: " + err);
                        } catch(e) {
                          alert("Exception thrown by Chrome: " + e.message);
                        }
                      } else {
                        alert("Chrome permission is currently blocked! Status: " + Notification.permission);
                      }
                    }}
                    className="text-[9px] font-black uppercase text-brand-primary bg-brand-primary/10 hover:bg-brand-primary/20 px-2 py-0.5 rounded transition-colors"
                  >
                    Test OS Alert
                  </button>
                   <span className="text-[10px] font-black text-brand-primary bg-brand-primary/10 px-2 py-0.5 rounded-full uppercase tracking-tighter">
                    {unreadCount} New
                  </span>
                </div>
                <button 
                  onClick={(e) => { e.stopPropagation(); toggleMute(); }}
                   className={`p-1.5 rounded-lg transition-all ${isMuted ? 'bg-amber-50 text-amber-600' : 'bg-slate-50 text-slate-400 hover:text-brand-primary'}`}
                  title={isMuted ? 'Unmute Notifications' : 'Mute Notifications'}
                >
                  {isMuted ? <BellOff className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                </button>
              </div>
              
              {/* Permission Banner */}
              {Notification.permission !== 'granted' && (
                <div className="px-4 py-2 bg-amber-50 border-b border-amber-100 flex items-center justify-between">
                    <span className="text-[11px] text-amber-700 font-bold">Desktop Alerts off</span>
                    <button 
                      onClick={(e) => { 
                          e.stopPropagation(); 
                          Notification.requestPermission().then(() => window.location.reload()); 
                      }} 
                      className="text-[9px] font-black uppercase text-amber-700 bg-amber-200 hover:bg-amber-300 px-2 py-1 rounded-md transition-colors"
                    >
                        Enable
                    </button>
                </div>
              )}
              <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                {notifications.length === 0 ? (
                  <div className="p-10 text-center">
                    <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Bell className="w-6 h-6 text-slate-200" />
                    </div>
                    <p className="text-xs text-slate-400 font-medium">No alerts yet</p>
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div 
                      key={notif.id}
                      onClick={() => handleNotificationClick(notif)}
                       className={`p-4 border-b border-slate-50 hover:bg-slate-50 transition-colors cursor-pointer relative group ${!notif.isRead ? 'bg-brand-primary/5' : ''}`}
                    >
                      {!notif.isRead && (
                         <div className="absolute left-0 top-0 bottom-0 w-1 bg-brand-primary"></div>
                      )}
                      <div className="flex gap-3">
                         <div className={`mt-0.5 p-2 rounded-lg shrink-0 ${
                             notif.type === 'CHAT' ? 'bg-brand-primary/10 text-brand-primary' : 
                             notif.type === 'TASK_ASSIGNED' ? 'bg-indigo-100 text-indigo-600' :
                             notif.type === 'MEETING_INVITATION' ? 'bg-purple-100 text-purple-600' :
                             notif.type === 'SUCCESS' ? 'bg-emerald-100 text-emerald-600' :
                             'bg-amber-100 text-amber-600'
                         }`}>
                           {notif.type === 'CHAT' ? <MessageSquare className="w-3.5 h-3.5" /> : 
                            notif.type === 'TASK_ASSIGNED' ? <CheckCircle className="w-3.5 h-3.5" /> :
                            notif.type === 'MEETING_INVITATION' ? <Users className="w-3.5 h-3.5" /> :
                            notif.type === 'SUCCESS' ? <CheckCircle className="w-3.5 h-3.5" /> :
                            <Bell className="w-3.5 h-3.5" />}
                         </div>
                        <div className="flex-1 min-w-0 pr-6">
                           <h4 className="text-[13px] font-bold text-slate-800 leading-tight mb-0.5 truncate group-hover:text-brand-primary transition-colors">
                            {notif.title}
                          </h4>
                          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                            {notif.message}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                             <Clock className="w-3 h-3 text-slate-300" />
                             <span className="text-[10px] font-bold text-slate-300 uppercase letter-spacing-tighter">
                               {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                             </span>
                          </div>
                        </div>
                      </div>
                      <button 
                        onClick={(e) => handleDeleteNotification(e, notif.id)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all shadow-sm bg-white border border-slate-50"
                        title="Delete notification"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Chat Link */}
        <div className="relative">
          <button 
            onClick={() => navigate('/chat')}
             className={`p-2 rounded-xl transition-all relative text-slate-500 hover:bg-slate-100 ${location.pathname === '/chat' ? 'bg-brand-primary/10 text-brand-primary font-bold' : ''}`}
            title="Chat"
          >
            <MessageSquare className="w-5.5 h-5.5" />
            {chatUnreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center px-1 border-2 border-white shadow-sm animate-pulse">
                {chatUnreadCount}
              </span>
            )}
          </button>
        </div>

        <div className="h-6 w-px bg-slate-200 mx-1"></div>

        {/* Profile / Self Status */}
        <div className="relative" ref={statusMenuRef}>
          <div 
            onClick={() => setShowStatusMenu(!showStatusMenu)}
             className={`flex items-center gap-3 py-1.5 px-3 rounded-2xl transition-all border cursor-pointer select-none group ${showStatusMenu ? 'bg-white border-brand-primary/20 shadow-md ring-4 ring-brand-primary/5' : 'bg-slate-50/50 border-slate-100 hover:bg-slate-100/80 hover:border-slate-200'}`}
          >
            <UserAvatar user={userData ? { ...userData, status } : null} size="md" />
            
            <div className="flex flex-col text-left hidden sm:flex">
               <span className="text-sm font-bold text-slate-800 leading-tight group-hover:text-brand-primary transition-colors">{userData?.name || 'User'}</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`w-1.5 h-1.5 rounded-full ${statusColors[status]}`}></span>
                <span className={`text-[11px] font-bold ${statusTextColors[status]} transition-colors`}>{status}</span>
                <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${showStatusMenu ? 'rotate-180' : ''}`} />
              </div>
            </div>
          </div>

          {/* Status Selection Menu */}
          {showStatusMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="px-4 py-2 bg-slate-50 border-b border-slate-100">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Update Status</span>
              </div>
              <div className="p-1.5 grid grid-cols-1 gap-1">
                {[
                    { label: 'Online', val: 'Online' },
                    { label: 'Away', val: 'Away' },
                    { label: 'Busy', val: 'Busy' },
                    { label: 'DND', val: 'DND' },
                    { label: 'Be Right Back', val: 'Be Right Back' },
                    { label: 'Offline', val: 'Offline' }
                ].map((s) => (
                  <button
                    key={s.val}
                    onClick={() => handleStatusChange(s.val)}
                     className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all hover:bg-slate-50 ${status === s.val ? 'text-brand-primary bg-brand-primary/10' : 'text-slate-600 hover:text-slate-900'}`}
                  >
                    <StatusIndicator status={s.val} size="8px" border="none" />
                    {s.label}
                     {status === s.val && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-primary animate-pulse"></div>}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
    </>
  );
};

export default Navbar;



