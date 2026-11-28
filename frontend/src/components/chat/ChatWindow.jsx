import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Send, Paperclip, Image as ImageIcon, FileText, 
  FileCode, File as FileIcon, Download, Smile, MoreVertical 
} from 'lucide-react';
import { getChatHistoryAPI, uploadChatFileAPI } from '../../services/api';
import UserAvatar from '../common/UserAvatar';
import Button from '../common/Button';
import { io } from 'socket.io-client';

const ChatWindow = ({ currentUser, targetUser, onClose }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    // Initialize socket
    const socketUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';
    socketRef.current = io(socketUrl, { transports: ['websocket', 'polling'], forceNew: true });
    
    socketRef.current.emit('join_chat', currentUser.id);

    socketRef.current.on('receive_private_message', (msg) => {
      if (
        (msg.senderId === currentUser.id && msg.receiverId === targetUser.id) ||
        (msg.senderId === targetUser.id && msg.receiverId === currentUser.id)
      ) {
        setMessages(prev => [...prev, msg]);
      }
    });

    socketRef.current.on('user_typing', (data) => {
      if (data.userId === targetUser.id) {
        setIsTyping(true);
        setTimeout(() => setIsTyping(false), 3000);
      }
    });

    fetchHistory();

    return () => {
      socketRef.current.disconnect();
    };
  }, [targetUser.id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const history = await getChatHistoryAPI(targetUser.id);
      setMessages(history);
    } catch (err) {
      console.error('Failed to load chat history');
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    socketRef.current.emit('send_private_message', {
      senderId: currentUser.id,
      receiverId: targetUser.id,
      content: newMessage
    });

    setNewMessage('');
  };

  const handleTyping = () => {
    socketRef.current.emit('typing', { senderId: currentUser.id, receiverId: targetUser.id });
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const fileInfo = await uploadChatFileAPI(formData);

      socketRef.current.emit('send_private_message', {
        senderId: currentUser.id,
        receiverId: targetUser.id,
        content: '',
        ...fileInfo
      });
    } catch (err) {
      alert('Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  const getFileIcon = (type) => {
    if (type?.includes('image')) return <ImageIcon size={16} />;
    if (type?.includes('pdf')) return <FileText size={16} />;
    if (type?.includes('video')) return <FileIcon size={16} />;
    return <FileIcon size={16} />;
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-t-2xl shadow-2xl border border-slate-200 overflow-hidden animate-slide-up">
      {/* Header */}
      <div className="p-3 bg-white border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <UserAvatar user={targetUser} size="sm" status={targetUser.status} />
          <div>
            <div className="text-sm font-bold text-slate-800">{targetUser.name}</div>
            <div className="text-[10px] text-slate-400 capitalize">{targetUser.status || 'Offline'} {isTyping && '• typing...'}</div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg transition-colors"><MoreVertical size={16} /></button>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg transition-colors"><X size={18} /></button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-grow overflow-y-auto p-4 space-y-4 bg-slate-50/50 custom-scrollbar">
        {loading ? (
          <div className="flex justify-center py-10"><div className="w-6 h-6 border-2 border-brand-primary border-t-transparent rounded-full animate-spin"></div></div>
        ) : (
          messages.map((msg, i) => (
            <div key={msg.id || i} className={`flex ${msg.senderId === currentUser.id ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl p-3 text-sm ${
                msg.senderId === currentUser.id 
                  ? 'bg-brand-primary text-white rounded-tr-none' 
                  : 'bg-white border border-slate-200 text-slate-700 rounded-tl-none shadow-sm'
              }`}>
                {msg.message && <p className="whitespace-pre-wrap leading-relaxed">{msg.message}</p>}
                
                {msg.fileUrl && (
                  <div className={`mt-2 p-2 rounded-xl border flex items-center gap-2 ${
                    msg.senderId === currentUser.id ? 'bg-brand-primary/50 border-white/20' : 'bg-slate-50 border-slate-100'
                  }`}>
                    {getFileIcon(msg.fileType)}
                    <div className="min-w-0 flex-grow">
                      <div className="text-[10px] font-bold truncate">{msg.fileName}</div>
                    </div>
                    <a 
                      href={`${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000'}${msg.fileUrl}`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className={`p-1 rounded-lg hover:bg-black/10 transition-colors ${msg.senderId === currentUser.id ? 'text-white' : 'text-brand-primary'}`}
                    >
                      <Download size={14} />
                    </a>
                  </div>
                )}
                
                <div className={`text-[9px] mt-1.5 opacity-60 ${msg.senderId === currentUser.id ? 'text-right' : 'text-left'}`}>
                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-slate-100">
        <div className="flex items-center gap-2">
          <label className="p-2 text-slate-400 hover:text-brand-primary rounded-xl cursor-pointer transition-colors">
            <input type="file" onChange={handleFileUpload} className="hidden" />
            <Paperclip size={20} />
          </label>
          <input 
            type="text" 
            value={newMessage}
            onChange={(e) => {
              setNewMessage(e.target.value);
              handleTyping();
            }}
            placeholder="Type a message..."
            className="flex-grow bg-slate-100 border-none rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-brand-primary/20 outline-none transition-all placeholder:text-slate-400"
          />
          <button 
            type="submit" 
            disabled={!newMessage.trim() || uploading}
            className="p-2.5 bg-brand-primary text-white rounded-xl hover:bg-brand-primary disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-brand-primary/30"
          >
            <Send size={18} />
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatWindow;
