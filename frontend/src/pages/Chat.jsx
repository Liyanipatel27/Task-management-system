import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { Search, Send, FileText, ImageIcon, Paperclip, MoreVertical, Edit2, Trash2, Smile, Bell, BellOff, Users as UsersIcon, CheckCircle, Circle, X } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import UserAvatar from '../components/common/UserAvatar';
import Modal from '../components/common/Modal';
import { 
  getRecentChatsAPI, 
  getChatHistoryAPI, 
  getChatUsersAPI, 
  uploadChatFileAPI,
  editMessageAPI,
  deleteMessageAPI,
  reactToMessageAPI,
  markMessagesAsReadAPI,
  deleteChatHistoryAPI,
  toggleMuteUserAPI,
  bulkDeleteMessagesAPI
} from '../services/api';

const Chat = () => {
  const [recentChats, setRecentChats] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [editingMessage, setEditingMessage] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(null); // messageId
  const [showChatMenu, setShowChatMenu] = useState(false);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [deletingMessage, setDeletingMessage] = useState(null);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  
  const socketRef = useRef(null);
  const scrollRef = useRef(null);
  const menuRef = useRef(null);
  const fileInputRef = useRef(null);
  
  // Click outside for Chat Menu
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
          setShowChatMenu(false);
      }
    };
    if (showChatMenu) {
        document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showChatMenu]);

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      setCurrentUser(JSON.parse(userStr));
    }
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [recent, users] = await Promise.all([
        getRecentChatsAPI(),
        getChatUsersAPI()
      ]);
      setRecentChats(recent);
      setAllUsers(users);
    } catch (err) {
      console.error('Failed to fetch chat data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!currentUser?.id) return;

    const socketUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';
    socketRef.current = io(socketUrl, { transports: ['websocket', 'polling'], forceNew: true });

    socketRef.current.on('connect', () => {
        socketRef.current.emit('identify', currentUser.id);
        socketRef.current.emit('join_chat', currentUser.id);
    });

    socketRef.current.on('status-updated', ({ userId, status: newStatus }) => {
        setAllUsers(prev => {
            const user = prev.find(u => u.id === userId);
            if (user && user.status === newStatus) return prev;
            return prev.map(u => u.id === userId ? { ...u, status: newStatus } : u);
        });
        setRecentChats(prev => {
            const chat = prev.find(r => r.user.id === userId);
            if (chat && chat.user.status === newStatus) return prev;
            return prev.map(r => r.user.id === userId ? { ...r, user: { ...r.user, status: newStatus } } : r);
        });
        setSelectedUser(prev => {
            if (prev?.id === userId && prev.status !== newStatus) {
                return { ...prev, status: newStatus };
            }
            return prev;
        });
    });

    socketRef.current.on('receive_private_message', async (msg) => {
        if (msg.senderId.toString() === selectedUser?.id?.toString() || msg.receiverId.toString() === selectedUser?.id?.toString()) {
            setMessages(prev => [...prev, msg]);
            
            // If we are looking at this chat, mark as read immediately
            if (msg.senderId.toString() === selectedUser?.id?.toString()) {
                socketRef.current.emit('mark_seen', { 
                    senderId: msg.senderId.toString(), 
                    receiverId: currentUser.id.toString() 
                });
            }
        }
        refreshRecent();
    });

    socketRef.current.on('update_unread', ({ from, count }) => {
        setRecentChats(prev => prev.map(r => r.user.id.toString() === from.toString() ? { ...r, unreadCount: count } : r));
    });

    socketRef.current.on('messages_seen', ({ seenBy }) => {
        setMessages(prev => prev.map(m => m.receiverId.toString() === seenBy.toString() ? { ...m, read: true } : m));
    });

    socketRef.current.on('message_edited', ({ messageId, content }) => {
        setMessages(prev => prev.map(m => m.id === messageId ? { ...m, content, isEdited: true } : m));
    });

    socketRef.current.on('message_deleted', ({ messageId }) => {
        setMessages(prev => prev.map(m => m.id === messageId ? { ...m, isDeleted: true, content: null, fileUrl: null } : m));
    });

    socketRef.current.on('message_deleted_local', ({ messageId }) => {
        setMessages(prev => prev.filter(m => m.id !== messageId));
    });

    socketRef.current.on('message_reacted', ({ messageId, reactions }) => {
        setMessages(prev => prev.map(m => m.id === messageId ? { ...m, reactions } : m));
    });

    socketRef.current.on('delete_history', ({ userId }) => {
        if (selectedUser?.id?.toString() === userId.toString()) {
            setMessages([]);
            refreshRecent();
        }
    });

    socketRef.current.on('user_typing', ({ userId }) => {
        if (userId.toString() === selectedUser?.id?.toString()) {
            setIsTyping(true);
            setTimeout(() => setIsTyping(false), 3000);
        }
    });

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [currentUser?.id, selectedUser?.id]);

  useEffect(() => {
    if (selectedUser) {
      setOffset(0);
      setHasMore(true);
      fetchHistory(selectedUser.id, 0);
    }
  }, [selectedUser]);

  useEffect(() => {
    if (selectedUser && messages.length > 0) {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg.senderId.toString() === selectedUser.id.toString() && !lastMsg.read) {
         if (socketRef.current) {
            socketRef.current.emit('mark_seen', { 
                senderId: selectedUser.id.toString(), 
                receiverId: currentUser.id.toString() 
            });
         }
      }
    }
  }, [messages, selectedUser?.id]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchHistory = async (userId, currentOffset) => {
    try {
      if (currentOffset === 0) setLoading(true);
      else setLoadingMore(true);

      const limit = 30;
      const history = await getChatHistoryAPI(userId, limit, currentOffset);
      
      if (currentOffset === 0) {
        setMessages(history);
      } else {
        setMessages(prev => [...history, ...prev]);
      }

      setHasMore(history.length === limit);
      setOffset(currentOffset + history.length);
      
      // Mark messages as read
      await markMessagesAsReadAPI(userId);
      setRecentChats(prev => prev.map(r => r.user.id.toString() === userId.toString() ? { ...r, unreadCount: 0 } : r));

      // Notify via socket
      if (socketRef.current) {
        socketRef.current.emit('mark_seen', { 
            senderId: userId.toString(), 
            receiverId: currentUser.id.toString() 
        });
      }
    } catch (err) {
      console.error('Failed to fetch history');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const handleLoadMore = () => {
    if (!loadingMore && hasMore && selectedUser) {
      fetchHistory(selectedUser.id, offset);
    }
  };

  const refreshRecent = async () => {
    try {
        const recent = await getRecentChatsAPI();
        setRecentChats(prev => {
            // Keep current unreadCount if we just opened it to avoid race condition
            if (selectedUser) {
                return recent.map(r => r.user.id.toString() === selectedUser.id.toString() ? { ...r, unreadCount: 0 } : r);
            }
            return recent;
        });
    } catch (e) {}
  };

  const handleSendMessage = (e) => {
    if (e) e.preventDefault();
    if (!newMessage.trim() || !selectedUser) return;

    if (editingMessage) {
        handleSaveEdit();
        return;
    }

    const msgData = {
      senderId: currentUser.id,
      receiverId: selectedUser.id,
      content: newMessage,
    };

    socketRef.current.emit('send_private_message', msgData);
    setNewMessage('');
    refreshRecent();
  };

  const handleSaveEdit = async () => {
    try {
        await editMessageAPI(editingMessage.id, newMessage);
        socketRef.current.emit('edit_message', {
            messageId: editingMessage.id,
            receiverId: selectedUser.id,
            content: newMessage
        });
        setEditingMessage(null);
        setNewMessage('');
    } catch (err) {
        console.error('Failed to edit message');
    }
  };

  const handleDeleteMessage = (messageId) => {
    const msg = messages.find(m => m.id === messageId);
    if (!msg) return;
    setDeletingMessage(msg);
  };

  const confirmDelete = async (mode) => {
    if (!deletingMessage) return;
    const messageId = deletingMessage.id;
    
    try {
        await deleteMessageAPI(messageId, mode);
        socketRef.current.emit('delete_message', {
            messageId,
            receiverId: selectedUser.id,
            mode
        });
        
        if (mode === 'me') {
            setMessages(prev => prev.filter(m => m.id !== messageId));
        }
    } catch (err) {
        console.error('Failed to delete message');
    } finally {
        setDeletingMessage(null);
    }
  };

  const toggleSelection = (id) => {
    setSelectedIds(prev => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
    });
  };

  const handleBulkDelete = async (mode) => {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    if (!window.confirm(`Delete ${count} messages ${mode === 'everyone' ? 'for everyone' : 'for me'}?`)) return;

    try {
        setIsBulkDeleting(true);
        const idsArray = Array.from(selectedIds).map(id => Number(id));
        await bulkDeleteMessagesAPI(idsArray, mode);
        
        // Local state cleanup (fallback in case socket is slow)
        if (mode === 'me') {
            setMessages(prev => prev.filter(m => !idsArray.includes(Number(m.id))));
        } else {
            setMessages(prev => prev.map(m => idsArray.includes(Number(m.id)) ? { ...m, isDeleted: true, content: null, fileUrl: null } : m));
        }

        setSelectedIds(new Set());
        setIsSelectionMode(false);
    } catch (err) {
        console.error('Bulk delete failed', err);
        const errMsg = err.response?.data?.error || err.message || 'Unknown error';
        alert(`Bulk delete failed: ${errMsg}`);
    } finally {
        setIsBulkDeleting(false);
    }
  };

  const handleDeleteHistory = async () => {
    if (!selectedUser) return;
    if (!window.confirm(`Are you sure you want to delete ALL messages with ${selectedUser.name}? This cannot be undone.`)) return;
    
    try {
        await deleteChatHistoryAPI(selectedUser.id);
        setMessages([]);
        refreshRecent();
    } catch (err) {
        console.error('Failed to delete history');
    }
    setShowChatMenu(false);
  };

  const handleToggleMute = async () => {
    if (!selectedUser) return;
    try {
        const { mutedUserIds } = await toggleMuteUserAPI(selectedUser.id);
        setCurrentUser(prev => ({ ...prev, mutedUserIds }));
        // Also update local storage to keep sync
        const storedUser = JSON.parse(localStorage.getItem('user'));
        localStorage.setItem('user', JSON.stringify({ ...storedUser, mutedUserIds }));
    } catch (err) {
        console.error('Failed to toggle mute');
    }
    setShowChatMenu(false);
  };

  const handleReact = async (messageId, emoji) => {
    try {
        const updatedMsg = await reactToMessageAPI(messageId, emoji);
        socketRef.current.emit('react_message', {
            messageId,
            receiverId: selectedUser.id,
            reactions: updatedMsg.reactions
        });
        setShowEmojiPicker(null);
    } catch (err) {
        console.error('Failed to react');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !selectedUser) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
        const fileData = await uploadChatFileAPI(formData);
        const msgData = {
            senderId: currentUser.id,
            receiverId: selectedUser.id,
            content: '',
            fileUrl: fileData.fileUrl,
            fileName: fileData.fileName,
            fileType: fileData.fileType
        };
        socketRef.current.emit('send_private_message', msgData);
        refreshRecent();
    } catch (err) {
        console.error('File upload failed');
    }
  };

  const filteredUsers = allUsers.filter(u => 
    (u.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (u.email?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  );

  const sidebarItems = searchTerm ? filteredUsers : recentChats.map(r => r.user);

  return (
    <DashboardLayout>
      <div className="h-[calc(100vh-120px)] flex bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        
        {/* Sidebar */}
        <div className="w-80 border-r border-slate-100 flex flex-col bg-slate-50/30">
          <div className="p-4 border-b border-slate-100 bg-white flex justify-between items-center">
            <h2 className="text-xl font-bold text-slate-800">Messages</h2>
            <button 
              onClick={async () => {
                await Promise.all(recentChats.filter(r => r.unreadCount > 0).map(r => markMessagesAsReadAPI(r.user.id)));
                refreshRecent();
              }}
              className="text-[10px] font-bold text-brand-primary hover:text-brand-primary/80 uppercase tracking-tighter"
            >
              Mark All Read
            </button>
          </div>
          <div className="p-4 border-b border-slate-100 bg-white">
            <div className="relative">
              <input
                type="text"
                placeholder="Search name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 bg-slate-100 border-none rounded-2xl text-sm focus:ring-2 focus:ring-brand-primary/20 transition-all"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
            {sidebarItems.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-sm">No conversations found</div>
            ) : (
              sidebarItems.map((user) => {
                  const recentInfo = recentChats.find(r => r.user.id.toString() === user.id.toString());
                  const isSelected = selectedUser?.id?.toString() === user.id.toString();
                  return (
                    <button
                      key={user.id}
                      onClick={() => setSelectedUser(user)}
                      className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all ${isSelected ? 'bg-white shadow-md border border-slate-100' : 'hover:bg-white/50'}`}
                    >
                      <UserAvatar user={user} size="md" />
                      <div className="flex-1 text-left min-w-0">
                        <div className="flex justify-between items-center mb-0.5">
                          <span className="font-bold text-slate-800 text-sm truncate">{user.name}</span>
                          <div className="flex items-center gap-2 ml-2">
                            {recentInfo && (
                              <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap">
                                {new Date(recentInfo.lastMessageTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            )}
                            {recentInfo?.unreadCount > 0 && !isSelected && (
                              <span className="min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 animate-pulse">
                                {recentInfo.unreadCount}
                              </span>
                            )}
                          </div>
                        </div>
                        <p className={`text-xs truncate ${isSelected ? 'text-slate-600' : (recentInfo?.unreadCount > 0 ? 'text-brand-primary font-bold' : 'text-slate-400')}`}>
                          {recentInfo ? (recentInfo.senderId === currentUser.id ? 'You: ' : '') + recentInfo.lastMessage : user.email}
                        </p>
                      </div>
                    </button>
                  );
              })
            )}
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col bg-white overflow-hidden relative">
          {selectedUser ? (
            <>
              {/* Header */}
              <div className="h-16 px-6 border-b border-slate-100 flex items-center justify-between bg-white z-10 sticky top-0">
                <div className="flex items-center gap-3">
                  {isSelectionMode ? (
                      <div className="flex items-center gap-4">
                        <button onClick={() => setIsSelectionMode(false)} className="text-slate-400 hover:text-slate-600">
                           <X size={20} />
                        </button>
                        <span className="text-sm font-bold text-slate-800">{selectedIds.size} selected</span>
                      </div>
                  ) : (
                      <>
                        <UserAvatar user={selectedUser} size="md" />
                        <div>
                          <h3 className="text-sm font-bold text-slate-800 leading-tight">{selectedUser.name}</h3>
                          <span className={`text-[11px] font-bold ${selectedUser.status === 'Online' ? 'text-emerald-500' : selectedUser.status === 'Meeting' ? 'text-rose-500' : 'text-slate-400'}`}>
                            {selectedUser.status === 'Online' ? 'Online' : selectedUser.status === 'Meeting' ? 'Busy' : 'Offline'}
                          </span>
                        </div>
                      </>
                  )}
                </div>
                <div className="flex items-center gap-2 relative" ref={menuRef}>
                  {isSelectionMode ? (
                      <button 
                        onClick={() => {
                            const allIds = messages.filter(m => !m.isDeleted).map(m => m.id);
                            setSelectedIds(new Set(allIds));
                        }}
                        className="text-[10px] font-bold text-brand-primary uppercase tracking-tighter hover:bg-slate-50 px-3 py-1.5 rounded-lg"
                      >
                        Select All
                      </button>
                  ) : (
                      <button 
                        onClick={() => setIsSelectionMode(true)}
                        className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter hover:bg-slate-50 px-3 py-1.5 rounded-lg"
                      >
                        Select
                      </button>
                  )}
                  <button 
                    onClick={() => setShowChatMenu(!showChatMenu)}
                    className={`p-2 rounded-xl transition-all ${showChatMenu ? 'bg-slate-100 text-brand-primary' : 'text-slate-400 hover:bg-slate-100'}`}
                    title="Menu"
                  >
                    <MoreVertical size={20} />
                  </button>

                  {showChatMenu && (
                    <div className="absolute right-0 top-12 w-48 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="p-1.5">
                        <button
                          onClick={handleToggleMute}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all"
                        >
                          {currentUser?.mutedUserIds?.includes(selectedUser.id) ? (
                            <>
                              <Bell className="w-4 h-4 text-emerald-500" />
                              <span>Unmute Notifications</span>
                            </>
                          ) : (
                            <>
                              <BellOff className="w-4 h-4 text-amber-500" />
                              <span>Mute Notifications</span>
                            </>
                          )}
                        </button>
                        <div className="h-px bg-slate-50 my-1"></div>
                        <button
                          onClick={handleDeleteHistory}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-red-500 hover:bg-red-50 transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Clear Conversation</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/20 custom-scrollbar">
                {hasMore && (
                    <div className="flex justify-center pb-4">
                        <button 
                            onClick={handleLoadMore}
                            disabled={loadingMore}
                            className="px-4 py-1.5 bg-white border border-slate-200 rounded-full text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-brand-primary hover:border-brand-primary/20 transition-all disabled:opacity-50 shadow-sm"
                        >
                            {loadingMore ? 'Loading History...' : 'Load Older Messages'}
                        </button>
                    </div>
                )}
                {messages.map((msg, idx) => {
                  const isMe = msg.senderId === currentUser.id;
                  const showAvatar = idx === 0 || messages[idx-1].senderId !== msg.senderId;
                  
                  return (
                    <div 
                      key={idx} 
                      className={`flex ${isMe ? 'justify-end' : 'justify-start'} ${isSelectionMode ? 'cursor-pointer hover:bg-slate-100/50' : ''}`}
                      onClick={() => isSelectionMode && toggleSelection(msg.id)}
                    >
                      {isSelectionMode && (
                          <div className="flex items-center px-4 self-center">
                              {selectedIds.has(msg.id) ? (
                                  <CheckCircle className="text-brand-primary w-5 h-5" />
                              ) : (
                                  <Circle className="text-slate-300 w-5 h-5" />
                              )}
                          </div>
                      )}
                      {!isMe && showAvatar && (
                        <div className="mr-3 mt-1">
                          <UserAvatar user={selectedUser} size="xs" />
                        </div>
                      )}
                      {!isMe && !showAvatar && <div className="w-8 mr-3"></div>}
                      
                      <div className={`max-w-[70%] group relative ${deletingMessage?.id === msg.id ? 'opacity-50 ring-2 ring-red-500 ring-offset-4 rounded-2xl' : ''}`}>
                         {msg.isDeleted ? (
                            <div className="px-4 py-2 rounded-2xl text-xs italic bg-slate-100 text-slate-400 border border-slate-200">
                                This message was deleted
                            </div>
                         ) : (
                            <>
                                {msg.fileUrl ? (
                                    <a 
                                      href={`${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000'}${msg.fileUrl}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className={`flex items-center gap-3 p-3 rounded-2xl border transition-all ${isMe ? 'bg-brand-primary border-brand-primary/20 text-white hover:bg-brand-primary/90' : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300 shadow-sm'}`}
                                    >
                                        <div className={`p-2 rounded-xl ${isMe ? 'bg-white/20' : 'bg-slate-100'}`}>
                                            {msg.fileType?.startsWith('image/') ? <ImageIcon size={20} /> : <FileText size={20} />}
                                        </div>
                                        <div className="text-left min-w-0">
                                            <div className="text-xs font-bold truncate">{msg.fileName}</div>
                                            <div className={`text-[10px] ${isMe ? 'text-brand-primary/20' : 'text-slate-400'}`}>Click to open</div>
                                        </div>
                                    </a>
                                ) : (
                                    <div className={`px-4 py-2.5 rounded-2xl text-sm ${isMe ? 'bg-brand-primary text-white rounded-br-none shadow-md shadow-brand-primary/10' : 'bg-white text-slate-800 border border-slate-100 rounded-bl-none shadow-sm'}`}>
                                        {msg.content}
                                        {msg.isEdited && <span className="text-[10px] opacity-70 ml-2">(edited)</span>}
                                    </div>
                                )}

                                {/* Reactions */}
                                {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                                    <div className={`flex flex-wrap gap-1 mt-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                                        {Object.entries(msg.reactions).map(([emoji, userIds]) => (
                                            <button 
                                                key={emoji}
                                                onClick={() => handleReact(msg.id, emoji)}
                                                className={`px-1.5 py-0.5 rounded-full text-xs flex items-center gap-1 border transition-all ${userIds.includes(currentUser.id) ? 'bg-brand-primary/10 border-brand-primary/20' : 'bg-white border-slate-100 hover:bg-slate-50'}`}
                                            >
                                                <span>{emoji}</span>
                                                <span className="text-[10px] font-bold text-slate-500">{userIds.length}</span>
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {/* Action Buttons (Hover) */}
                                <div className={`absolute top-0 ${isMe ? '-left-20' : '-right-20'} opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 p-1`}>
                                    <button 
                                        onClick={() => setShowEmojiPicker(showEmojiPicker === msg.id ? null : msg.id)}
                                        className="p-1.5 bg-white border border-slate-100 text-slate-400 hover:text-brand-primary rounded-lg shadow-sm"
                                    >
                                        <Smile size={14} />
                                    </button>
                                    {isMe && !msg.fileUrl && (
                                        <button 
                                            onClick={() => {
                                                setEditingMessage(msg);
                                                setNewMessage(msg.content);
                                            }}
                                            className="p-1.5 bg-white border border-slate-100 text-slate-400 hover:text-amber-600 rounded-lg shadow-sm"
                                        >
                                            <Edit2 size={14} />
                                        </button>
                                    )}
                                    <button 
                                        onClick={() => handleDeleteMessage(msg.id)}
                                        className="p-1.5 bg-white border border-slate-100 text-slate-400 hover:text-red-600 rounded-lg shadow-sm"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>

                                {/* Mini Emoji Picker */}
                                {showEmojiPicker === msg.id && (
                                    <div className={`absolute -top-10 ${isMe ? 'right-0' : 'left-0'} bg-white border border-slate-100 rounded-xl shadow-xl p-1.5 flex gap-1.5 z-50`}>
                                        {['❤️', '👍', '🔥', '😂', '😮', '😢'].map(emoji => (
                                            <button 
                                                key={emoji} 
                                                onClick={() => handleReact(msg.id, emoji)}
                                                className="hover:scale-125 transition-transform"
                                            >
                                                {emoji}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </>
                         )}
                         <div className={`text-[10px] text-slate-400 mt-1 font-medium ${isMe ? 'text-right' : 'text-left'}`}>
                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                         </div>
                      </div>
                    </div>
                  );
                })}
                {isTyping && (
                    <div className="flex justify-start">
                        <div className="bg-white px-4 py-2 rounded-full border border-slate-100 shadow-sm">
                            <div className="flex gap-1">
                                <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce"></span>
                                <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                                <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                            </div>
                        </div>
                    </div>
                )}
                <div ref={scrollRef} />
              </div>

              {/* Bulk Action Bar */}
              {isSelectionMode && selectedIds.size > 0 && (
                  <div className="absolute bottom-20 left-1/2 -translate-x-1/2 bg-white border border-slate-200 shadow-2xl rounded-2xl px-6 py-4 flex items-center gap-4 z-50 animate-in slide-in-from-bottom-4">
                      <div className="pr-4 border-r border-slate-100">
                          <span className="text-sm font-bold text-slate-800">{selectedIds.size} Messages Selected</span>
                      </div>
                      <div className="flex items-center gap-2">
                          <button 
                             onClick={() => handleBulkDelete('me')}
                             className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all"
                          >
                             Delete for Me
                          </button>
                          {(() => {
                              const canDeleteAll = Array.from(selectedIds).every(id => {
                                  const m = messages.find(msg => msg.id === id);
                                  return m?.senderId === currentUser.id;
                              });
                              if (canDeleteAll) {
                                  return (
                                      <button 
                                        onClick={() => handleBulkDelete('everyone')}
                                        className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-red-100"
                                      >
                                        Delete for Everyone
                                      </button>
                                  );
                              }
                              return null;
                          })()}
                      </div>
                      <button 
                        onClick={() => {
                            setIsSelectionMode(false);
                            setSelectedIds(new Set());
                        }}
                        className="p-2 text-slate-400 hover:text-slate-600 ml-2"
                      >
                         <X size={18} />
                      </button>
                  </div>
              )}

              {/* Input Area */}
              <div className="p-4 bg-white border-t border-slate-100">
                {editingMessage && (
                    <div className="max-w-5xl mx-auto mb-2 px-4 py-2 bg-amber-50 border border-amber-100 rounded-xl flex justify-between items-center">
                        <span className="text-xs text-amber-700 font-medium italic">Editing message...</span>
                        <button onClick={() => { setEditingMessage(null); setNewMessage(''); }} className="text-[10px] font-bold text-amber-600 uppercase tracking-tight">Cancel</button>
                    </div>
                )}
                <form onSubmit={handleSendMessage} className="flex items-center gap-2 max-w-5xl mx-auto">
                  <div className="flex gap-1 pr-2">
                    {!editingMessage && (
                        <>
                            <button 
                              type="button"
                              onClick={() => fileInputRef.current.click()}
                               className="p-2.5 text-slate-400 hover:text-brand-primary hover:bg-brand-primary/10 rounded-xl transition-all"
                            >
                              <Paperclip size={20} />
                            </button>
                            <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} />
                        </>
                    )}
                  </div>
                  <div className="flex-1 relative">
                    <input
                      type="text"
                      placeholder="Type your message..."
                      value={newMessage}
                      onChange={(e) => {
                        setNewMessage(e.target.value);
                        if (socketRef.current && !editingMessage) {
                            socketRef.current.emit('typing', { receiverId: selectedUser.id });
                        }
                      }}
                      className="w-full pl-4 pr-12 py-3 bg-slate-50 border border-transparent rounded-2xl text-sm focus:bg-white focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all outline-none"
                    />
                    <button 
                      type="submit"
                      disabled={!newMessage.trim()}
                      className={`absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-xl transition-all shadow-md ${editingMessage ? 'bg-amber-500 text-white hover:bg-amber-600 shadow-amber-200' : 'bg-brand-primary text-white hover:bg-brand-primary/90 shadow-brand-primary/20'} disabled:opacity-50 disabled:bg-slate-400`}
                    >
                      {editingMessage ? <Edit2 size={16} /> : <Send size={16} />}
                    </button>
                  </div>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center bg-slate-50/30">
              <div className="w-24 h-24 bg-brand-primary/10 text-brand-primary/20 rounded-4xl flex items-center justify-center mb-6">
                <Smile size={48} className="text-brand-primary" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Select a Conversation</h3>
              <p className="text-slate-500 max-w-xs mx-auto text-sm font-medium">Search for a colleague by name or email to start sharing ideas and files.</p>
            </div>
          )}
        </div>
      </div>

      {/* Deletion Modal */}
      <Modal 
        isOpen={!!deletingMessage} 
        onClose={() => setDeletingMessage(null)}
        title="Delete Message?"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-500 leading-relaxed">
            Are you sure you want to delete this message? This action cannot be undone.
          </p>
          <div className="flex flex-col gap-2">
            <button 
              onClick={() => confirmDelete('me')}
              className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl transition-all flex items-center justify-center gap-2"
            >
              <Trash2 size={18} />
              Delete for Me
            </button>
            {deletingMessage?.senderId === currentUser?.id && (
              <button 
                onClick={() => confirmDelete('everyone')}
                className="w-full py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded-2xl transition-all shadow-lg shadow-red-200 flex items-center justify-center gap-2"
              >
                <UsersIcon size={18} />
                Delete for Everyone
              </button>
            )}
            <button 
              onClick={() => setDeletingMessage(null)}
              className="w-full py-2 text-slate-400 font-bold hover:text-slate-600 transition-all text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
};

export default Chat;
