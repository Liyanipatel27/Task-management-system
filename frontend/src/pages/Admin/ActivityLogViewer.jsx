import React, { useState, useEffect } from 'react';
import { 
  ClipboardList, 
  Search, 
  Filter, 
  User, 
  Clock, 
  Info,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  ShieldAlert,
  Database
} from 'lucide-react';
import { getAdminLogsAPI, getAdminUsersAPI } from '../../services/adminApi';

const ActivityLogViewer = () => {
  const [logs, setLogs] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [userFilter, setUserFilter] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [expandedLog, setExpandedLog] = useState(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [actionFilter, typeFilter, userFilter, startDate, endDate]);

  const fetchInitialData = async () => {
      try {
          const usersData = await getAdminUsersAPI();
          setUsers(usersData);
      } catch (err) {
          console.error('Failed to fetch users for filter');
      }
  };

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = {};
      if (actionFilter !== 'All') params.action = actionFilter;
      if (typeFilter !== 'All') params.targetType = typeFilter;
      if (userFilter !== 'All') params.userId = userFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const data = await getAdminLogsAPI(params);
      setLogs(data);
    } catch (err) {
      console.error('Failed to fetch activity logs');
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(log => 
    log.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.action.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getActionColor = (action) => {
    if (action.includes('CREATE')) return 'text-emerald-600 bg-emerald-50';
    if (action.includes('UPDATE')) return 'text-amber-600 bg-amber-50';
    if (action.includes('DELETE')) return 'text-rose-600 bg-rose-50';
    if (action.includes('LOGIN')) return 'text-brand-primary bg-brand-primary/10';
    if (action.includes('CANCEL')) return 'text-rose-600 bg-rose-50';
    if (action.includes('FORCE')) return 'text-brand-primary bg-brand-primary/10';
    return 'text-slate-600 bg-slate-50';
  };

  return (
    <div className="p-6 lg:p-10 space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto">
      <div className="flex justify-between items-center bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">System Activity Audit</h1>
          <p className="text-slate-500 mt-1">Detailed forensic logs of all system-wide actions.</p>
        </div>
        <div className="flex items-center gap-3">
            <div className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-2xl flex flex-col items-end">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Logs</span>
                <span className="text-lg font-bold text-slate-800">{logs.length}</span>
            </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
        <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-grow">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input 
                type="text" 
                placeholder="Search by action or keyword..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm outline-none focus:bg-white focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all font-medium"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-2xl">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <select 
                      value={userFilter}
                      onChange={(e) => setUserFilter(e.target.value)}
                      className="bg-transparent text-xs font-bold outline-none cursor-pointer text-slate-700 min-w-[120px]"
                    >
                      <option value="All">All Users</option>
                      {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                    </select>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-2xl">
                    <Filter className="w-3.5 h-3.5 text-slate-400" />
                    <select 
                      value={actionFilter}
                      onChange={(e) => setActionFilter(e.target.value)}
                      className="bg-transparent text-xs font-bold outline-none cursor-pointer text-slate-700"
                    >
                      <option value="All">All Actions</option>
                      <option value="CREATE">Create</option>
                      <option value="UPDATE">Update</option>
                      <option value="DELETE">Delete</option>
                      <option value="LOGIN">Login</option>
                      <option value="FORCE_UPDATE_STATUS">Force Status</option>
                      <option value="CANCEL">Cancelled</option>
                    </select>
                </div>
            </div>
        </div>

        <div className="flex flex-col md:flex-row gap-4 pt-4 border-t border-slate-50 items-center">
            <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Date Range</span>
                <input 
                    type="date" 
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold px-3 py-2 outline-none focus:ring-4 focus:ring-brand-primary/10"
                />
                <span className="text-slate-300">to</span>
                <input 
                    type="date" 
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold px-3 py-2 outline-none focus:ring-4 focus:ring-brand-primary/10"
                />
                {(startDate || endDate || userFilter !== 'All' || actionFilter !== 'All') && (
                    <button 
                        onClick={() => { setStartDate(''); setEndDate(''); setUserFilter('All'); setActionFilter('All'); setTypeFilter('All'); }}
                        className="text-xs font-bold text-brand-primary hover:text-brand-primary underline underline-offset-4 ml-2"
                    >
                        Reset All
                    </button>
                )}
            </div>
        </div>
      </div>

      <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-32 text-center">
            <div className="inline-block w-10 h-10 border-4 border-brand-primary/20 border-t-brand-primary rounded-full animate-spin mb-4"></div>
            <p className="text-slate-400 font-bold uppercase tracking-widest text-[11px]">Syncing Audit Vault...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="w-10 px-6 py-5"></th>
                  <th className="px-6 py-5 text-[11px] font-bold text-slate-400 uppercase tracking-widest">Personnel</th>
                  <th className="px-6 py-5 text-[11px] font-bold text-slate-400 uppercase tracking-widest">Event Type</th>
                  <th className="px-6 py-5 text-[11px] font-bold text-slate-400 uppercase tracking-widest">Target Asset</th>
                  <th className="px-6 py-5 text-[11px] font-bold text-slate-400 uppercase tracking-widest">Timestamp</th>
                  <th className="px-6 py-5 text-[11px] font-bold text-slate-400 uppercase tracking-widest">Origin IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredLogs.map((log) => (
                  <React.Fragment key={log.id}>
                    <tr 
                        className={`hover:bg-slate-50/50 transition-colors cursor-pointer group ${expandedLog === log.id ? 'bg-slate-50/80' : ''}`} 
                        onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                    >
                      <td className="px-6 py-4">
                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all ${expandedLog === log.id ? 'bg-brand-primary text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
                            {expandedLog === log.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-brand-primary/10 flex items-center justify-center text-xs font-bold text-brand-primary border border-brand-primary/20">
                            {log.user?.name?.charAt(0) || 'S'}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-800 leading-none mb-1">{log.user?.name || 'System Auto'}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{log.user?.role || 'Service'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold tracking-tight uppercase border ${getActionColor(log.action).replace('text-', 'border-').replace('600', '200')} ${getActionColor(log.action)}`}>
                          {log.action.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                          <Database className="w-3.5 h-3.5 text-slate-400" />
                          {log.targetType} {log.targetId ? <span className="text-brand-primary font-mono">#{log.targetId}</span> : ''}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                            <span className="text-xs font-bold text-slate-700">
                                {new Date(log.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                            </span>
                            <span className="text-[10px] font-medium text-slate-400">
                                {new Date(log.createdAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                            </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-400 font-mono font-medium">
                        {log.ipAddress || 'Internal'}
                      </td>
                    </tr>
                    {expandedLog === log.id && (
                      <tr className="bg-slate-50/50">
                        <td colSpan="6" className="px-12 py-6">
                          <div className="bg-white rounded-[24px] border border-slate-200 shadow-xl p-8 animate-in slide-in-from-top-4 duration-300">
                             <div className="flex justify-between items-start mb-6">
                                <div>
                                    <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                                        <Info className="w-4 h-4 text-brand-primary" />
                                        Extended Event Metadata
                                    </h4>
                                    <p className="text-xs text-slate-400 mt-1">Raw transition data captured during the event</p>
                                </div>
                                <div className="px-3 py-1 bg-slate-900 border border-slate-800 rounded-lg text-[10px] font-mono text-slate-400 uppercase tracking-widest">
                                    Event ID: {log.id}
                                </div>
                             </div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Narrative Summary</p>
                                    <p className="text-sm text-slate-600 bg-slate-50 p-4 rounded-xl border border-slate-100">
                                        {log.details || 'No narrative description provided for this event.'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Technical Context (JSON)</p>
                                    <pre className="text-[11px] font-mono text-brand-primary bg-brand-primary/10/50 p-4 rounded-xl border border-brand-primary/20 overflow-x-auto max-h-[200px] custom-scrollbar">
                                        {JSON.stringify({
                                            actor: log.user?.email || 'system',
                                            type: log.targetType,
                                            id: log.targetId,
                                            action: log.action
                                        }, null, 2)}
                                    </pre>
                                </div>
                             </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
            {filteredLogs.length === 0 && (
                <div className="p-32 text-center">
                    <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 border border-slate-100 animate-pulse">
                        <Database className="text-slate-200 w-10 h-10" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-800 mb-1">Vault Query Empty</h3>
                    <p className="text-slate-400 text-sm max-w-xs mx-auto">No activity logs matched your filtered parameters inside the secure vault.</p>
                </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ActivityLogViewer;
