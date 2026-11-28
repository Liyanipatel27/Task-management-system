import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, Users, X, Search, ChevronRight, 
  Circle, MoreVertical, MessageCircle 
} from 'lucide-react';
import { getChatUsersAPI } from '../../services/api';
import UserAvatar from '../common/UserAvatar';
import ChatWindow from './ChatWindow';

const ChatDrawer = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [activeChat, setActiveChat] = useState(null);
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) setCurrentUser(JSON.parse(userStr));

    if (isOpen) {
      fetchUsers();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleOpenChat = (e) => {
      const user = e.detail;
      setIsOpen(true);
      setActiveChat(user);
    };

    window.addEventListener('open-chat', handleOpenChat);
    return () => window.removeEventListener('open-chat', handleOpenChat);
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const data = await getChatUsersAPI();
      setUsers(data);
    } catch (err) {
      console.error('Failed to fetch chat users');
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter(u => {
    const userName = u.name || '';
    const userRole = u.role || '';
    const userNameClean = userName.toLowerCase().replace(/\s+/g, '');
    const userRoleClean = userRole.toLowerCase().replace(/\s+/g, '');
    const searchClean = search.toLowerCase().replace(/\s+/g, '');
    return userNameClean.includes(searchClean) || userRoleClean.includes(searchClean);
  });

  return (
    <>
      {/* Floating Chat Button */}
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 p-4 bg-brand-primary text-white rounded-2xl shadow-2xl hover:bg-brand-primary hover:scale-110 active:scale-95 transition-all z-40 group"
      >
        <MessageSquare size={24} className="group-hover:rotate-12 transition-transform" />
        <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 border-2 border-white rounded-full animate-pulse"></span>
      </button>

      {/* Chat Sidebar Drawer */}
      <div className={`fixed inset-y-0 right-0 w-80 bg-white shadow-2xl transform transition-transform duration-300 ease-in-out z-50 ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <MessageCircle size={20} className="text-brand-primary" />
              Messaging
            </h2>
            <button onClick={() => setIsOpen(false)} className="p-2 text-slate-400 hover:text-red-500 rounded-xl transition-colors">
              <X size={20} />
            </button>
          </div>

          {/* Search */}
          <div className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Search teammates..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-brand-primary/20 outline-none transition-all"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* User List */}
          <div className="flex-grow overflow-y-auto px-2 custom-scrollbar">
            {loading ? (
              <div className="flex flex-col gap-4 mt-4">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="flex items-center gap-3 p-3 animate-pulse">
                    <div className="w-10 h-10 bg-slate-100 rounded-xl"></div>
                    <div className="space-y-2">
                       <div className="w-24 h-3 bg-slate-100 rounded-full"></div>
                       <div className="w-16 h-2 bg-slate-100 rounded-full"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-1">
                {filteredUsers.map(user => (
                  <button 
                    key={user.id}
                    onClick={() => setActiveChat(user)}
                    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group"
                  >
                    <UserAvatar user={user} size="md" status={user.status} />
                    <div className="text-left flex-grow truncate">
                      <div className="text-sm font-bold text-slate-700 group-hover:text-brand-primary transition-colors">{user.name}</div>
                      <div className="text-[10px] text-slate-400 capitalize">{user.role} • {user.status || 'Offline'}</div>
                    </div>
                    <ChevronRight size={14} className="text-slate-300 group-hover:text-indigo-400 transition-colors" />
                  </button>
                ))}
                {filteredUsers.length === 0 && (
                  <div className="text-center py-10 text-slate-400 text-sm">No teammates found.</div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Active Chat Window Overlay */}
      {activeChat && currentUser && (
        <div className="fixed bottom-0 right-[340px] w-80 h-[450px] z-50">
          <ChatWindow 
            currentUser={currentUser} 
            targetUser={activeChat} 
            onClose={() => setActiveChat(null)} 
          />
        </div>
      )}

      {/* Overlay Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/10 backdrop-blur-[1px] z-40 transition-opacity"
          onClick={() => setIsOpen(false)}
        ></div>
      )}
    </>
  );
};

export default ChatDrawer;
