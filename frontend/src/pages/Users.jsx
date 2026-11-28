import React, { useState, useEffect } from 'react';
import { getUsersAPI } from '../services/api';
import { getAdminUserTrainingStatsAPI } from '../services/adminApi';
import { MessageSquare, Shield, XCircle } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import UserAvatar from '../components/common/UserAvatar';
import usePresence from '../hooks/usePresence';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedUserStats, setSelectedUserStats] = useState(null);
  const [trainingStats, setTrainingStats] = useState(null);

  const userStr = localStorage.getItem('user');
  let currentUser = null;
  if (userStr) {
    try { currentUser = JSON.parse(userStr); } catch (e) {}
  }

  const socket = usePresence(currentUser?.id);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const data = await getUsersAPI();
        setUsers(data || []);
      } catch (err) {
        console.error('Failed to load users');
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
    const interval = setInterval(fetchUsers, 60000); // Background poll
    return () => clearInterval(interval);
  }, []);

  // 🔔 Real-time status sync
  useEffect(() => {
    if (!socket || !currentUser?.id) return;

    const handleStatusUpdate = ({ userId, status: newStatus }) => {
        setUsers(prev => prev.map(u => 
            u.id === userId ? { ...u, status: newStatus, lastSeen: new Date() } : u
        ));
    };

    socket.on('status-updated', handleStatusUpdate);
    return () => socket.off('status-updated', handleStatusUpdate);
  }, [socket, currentUser?.id]);

  const getTimeAgo = (date) => {
    if (!date) return 'Never seen';
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return new Date(date).toLocaleDateString();
  };

  const isManagerOrAdmin = currentUser?.role === 'Admin' || currentUser?.role === 'Manager';

  const handleViewStats = async (user) => {
    if (!isManagerOrAdmin) return;
    setSelectedUserStats(user);
    setTrainingStats(null);
    try {
        const stats = await getAdminUserTrainingStatsAPI(user.id);
        setTrainingStats(stats || []);
    } catch (e) {
        setTrainingStats([]);
    }
  };

  return (
    <DashboardLayout>
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Team Members</h2>
            <p className="text-slate-500 text-sm mt-1">{users.length} members in your organization</p>
          </div>
          {currentUser?.role === 'Admin' && (
            <button 
              onClick={() => window.location.href = '/admin/users'}
              className="flex items-center gap-2 bg-brand-primary hover:opacity-90 text-white px-5 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-brand-primary/20"
            >
              Manage Personnel
            </button>
          )}
        </div>
      </div>
      
      {loading ? (
        <div className="p-16 text-center text-slate-400 animate-pulse text-sm">Loading team...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {users.map(user => (
             <div 
               key={user.id} 
               onClick={() => handleViewStats(user)}
               className={`bg-white p-5 rounded-2xl border border-slate-200 flex items-center justify-between group transition-all duration-300 relative ${isManagerOrAdmin ? 'cursor-pointer hover:shadow-md hover:border-brand-primary/30' : ''}`}
             >
              <UserAvatar user={user} size="md" showName={true} showRole={true} />
               <div className="flex items-center gap-4 relative z-10" onClick={e => e.stopPropagation()}>
                 <div className="text-right flex flex-col items-end">
                    <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">
                       {user.status === 'Online' ? 'Active' : user.status === 'Meeting' ? 'Busy' : 'Last seen'}
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium">
                       {user.status === 'Online' ? 'Just now' : user.status === 'Meeting' ? 'In Meeting' : getTimeAgo(user.lastSeen)}
                    </div>
                 </div>
                 <button 
                   onClick={(e) => {
                     e.stopPropagation();
                     window.dispatchEvent(new CustomEvent('open-chat', { detail: user }));
                   }}
                   className="p-2.5 bg-brand-primary/10 text-brand-primary rounded-xl hover:bg-brand-primary hover:text-white transition-all shadow-sm group-hover:shadow-md"
                   title={`Message ${user.name}`}
                 >
                   <MessageSquare size={18} />
                 </button>
               </div>
            </div>
          ))}
        </div>
      )}

      {selectedUserStats && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setSelectedUserStats(null)}>
            <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100 flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <div className="px-8 py-6 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between shrink-0">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">Training Report</h2>
                        <p className="text-xs text-slate-500 mt-0.5">{selectedUserStats.name}'s module progress</p>
                    </div>
                    <button onClick={() => setSelectedUserStats(null)} className="p-2 hover:bg-white hover:shadow-md rounded-xl text-slate-400 hover:text-slate-600 transition-all">
                        <XCircle className="w-5 h-5" />
                    </button>
                </div>
                
                <div className="flex-1 p-8 bg-slate-50/30 overflow-y-auto">
                    {!trainingStats ? (
                        <div className="text-center py-10 animate-pulse text-slate-400 text-xs font-bold uppercase tracking-widest">
                            Loading report...
                        </div>
                    ) : trainingStats.length === 0 ? (
                        <div className="text-center py-10 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center bg-white">
                            <Shield className="w-8 h-8 text-slate-300 mb-2" />
                            <p className="text-sm font-bold text-slate-400">No training modules started</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {trainingStats.map((prog) => (
                                <div key={prog.id} className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                                    <div className="flex items-center justify-between mb-3">
                                        <h4 className="font-bold text-slate-800 text-base tracking-tight">{prog.module?.title || 'Unknown Module'}</h4>
                                        <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                                            prog.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                                        }`}>
                                            {prog.status}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-xs pt-4 border-t border-slate-100">
                                        <span className="font-bold text-slate-500 uppercase tracking-wider">Certification Score</span>
                                        <span className={`text-lg font-black ${
                                            prog.highestScore >= (prog.module?.quiz?.passPercentage || 80) 
                                            ? 'text-emerald-500' 
                                            : prog.highestScore > 0 ? 'text-amber-500' : 'text-slate-300'
                                        }`}>
                                            {prog.highestScore > 0 ? `${prog.highestScore}%` : 'Not Taken'}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Users;

