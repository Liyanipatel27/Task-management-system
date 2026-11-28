import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  History, 
  UserX, 
  Zap, 
  Globe, 
  Smartphone, 
  Monitor,
  CheckCircle2,
  XCircle,
  MoreVertical,
  Activity
} from 'lucide-react';
import { getAdminLoginHistoryAPI, getAdminUsersAPI } from '../../services/adminApi';

const SecurityPanel = () => {
  const [history, setHistory] = useState([]);
  const [activeUsers, setActiveUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [historyData, usersData] = await Promise.all([
        getAdminLoginHistoryAPI(),
        getAdminUsersAPI()
      ]);
      setHistory(historyData);
      setActiveUsers(usersData.filter(u => u.status === 'Online'));
    } catch (err) {
      console.error('Failed to fetch security data');
    } finally {
      setLoading(false);
    }
  };

  const handleForceLogout = async (userId) => {
    if (!window.confirm('Are you sure you want to force logout this user?')) return;
    try {
      await forceLogoutUserAPI(userId);
      alert('User forced to logout.');
      fetchData();
    } catch (err) {
      alert('Failed to force logout.');
    }
  };

  const handleForceLogoutAll = async () => {
    if (!window.confirm('ALERT: This will logout ALL non-admin users. Proceed?')) return;
    try {
      await forceLogoutAllAPI();
      alert('All non-admin users forced to logout.');
      fetchData();
    } catch (err) {
      alert('Failed to force logout all.');
    }
  };

  return (
    <div className="p-6 lg:p-10 space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Security & Governance</h1>
          <p className="text-slate-500 mt-1">Monitor access, sessions, and system integrity.</p>
        </div>
        <button 
          onClick={handleForceLogoutAll}
          className="bg-rose-500 hover:bg-rose-600 text-white px-6 py-3 rounded-2xl text-xs font-bold transition-all shadow-lg shadow-rose-200 flex items-center gap-2"
        >
           <Zap className="w-3.5 h-3.5" />
           Emergency Force Logout All
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Active Sessions */}
        <div className="lg:col-span-4 space-y-6">
           <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
             <div className="flex items-center gap-2 mb-6">
               <Activity className="w-5 h-5 text-emerald-500" />
               <h2 className="text-lg font-bold text-slate-900 uppercase tracking-tight text-sm">Active Sessions</h2>
             </div>
             
             <div className="space-y-3 max-h-[500px] overflow-y-auto custom-scrollbar pr-2">
               {activeUsers.length === 0 ? (
                 <p className="text-center text-slate-400 py-10 text-xs italic">No active sessions.</p>
               ) : (
                 activeUsers.map(user => (
                   <div key={user.id} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100 group hover:border-brand-primary/30 transition-all">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-xs font-bold text-brand-primary shadow-sm">
                          {user.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800">{user.name}</p>
                          <p className="text-[10px] text-slate-500 font-medium">{user.role}</p>
                        </div>
                      </div>
                      {/* user.role !== 'Admin' && ( */}
                      {true && (
                        <button 
                          onClick={() => handleForceLogout(user.id)}
                          className="p-2 opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all" 
                          title="Force Logout"
                        >
                          <UserX className="w-4 h-4" />
                        </button>
                      )}
                   </div>
                 ))
               )}
             </div>
           </div>

           <div className="bg-slate-900 p-8 rounded-[32px] shadow-xl text-white relative overflow-hidden">
              <div className="relative z-10">
                <h3 className="font-bold mb-4 flex items-center gap-2 text-sm">
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  Security Alerts
                </h3>
                <div className="p-4 bg-white/5 rounded-xl border border-white/10 text-xs leading-relaxed text-slate-300">
                   No critical security incidents detected in the last 24 hours.
                </div>
              </div>
              <div className="absolute -right-10 -bottom-10 w-32 h-32 bg-brand-primary/10 rounded-full blur-2xl"></div>
           </div>
        </div>

        {/* Login History */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-brand-primary" />
              <h2 className="text-lg font-bold text-slate-900">Login History</h2>
            </div>
            <button className="text-xs font-bold text-brand-primary hover:underline" onClick={fetchData}>Refresh Logs</button>
          </div>

          <div className="overflow-x-auto flex-1">
             <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">User/Email</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Platform</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">IP Address</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                   {history.map((log) => (
                     <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4">
                           <p className="text-sm font-bold text-slate-800">{log.user?.name || 'Unknown'}</p>
                           <p className="text-[10px] text-slate-400 font-medium">{log.email}</p>
                        </td>
                        <td className="px-6 py-4">
                           <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold w-fit ${
                             log.status === 'SUCCESS' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                           }`}>
                             {log.status === 'SUCCESS' ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                             {log.status}
                           </div>
                        </td>
                        <td className="px-6 py-4">
                           <div className="flex items-center gap-2 text-slate-500">
                              {log.userAgent?.includes('Mobile') ? <Smartphone className="w-3.5 h-3.5" /> : <Monitor className="w-3.5 h-3.5" />}
                              <span className="text-[10px] font-medium truncate max-w-[120px]">{log.userAgent || 'Legacy system'}</span>
                           </div>
                        </td>
                        <td className="px-6 py-4 text-[10px] font-mono text-slate-400">
                           {log.ipAddress || '0.0.0.0'}
                        </td>
                        <td className="px-6 py-4">
                           <div className="flex items-center gap-1.5 text-slate-500">
                              <Globe className="w-3 h-3" />
                              <span className="text-[10px] font-bold">{new Date(log.createdAt).toLocaleString()}</span>
                           </div>
                        </td>
                     </tr>
                   ))}
                </tbody>
             </table>
             {history.length === 0 && (
               <div className="p-20 text-center text-slate-300 italic text-sm">No login attempts recorded yet.</div>
             )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SecurityPanel;
