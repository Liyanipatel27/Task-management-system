import React, { useState, useEffect } from 'react';
import { getActivitiesAPI } from '../services/api';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Clock, User, Shield, Activity, Search, ChevronLeft, ChevronRight } from 'lucide-react';

const ActivityLog = () => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        const response = await getActivitiesAPI();
        setActivities(response.data || []);
      } catch (err) {
        setError('Failed to load activity logs.');
      } finally {
        setLoading(false);
      }
    };
    fetchActivities();
  }, []);

  const getActionStyles = (action) => {
    switch (action) {
      case 'TASK_CREATED': return 'bg-brand-primary/10 text-brand-primary border-brand-primary/20';
      case 'TASK_STATUS_UPDATED': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'MEETING_SCHEDULED': return 'bg-amber-50 text-amber-600 border-amber-100';
      case 'USER_LOGIN': return 'bg-slate-50 text-slate-600 border-slate-100';
      default: return 'bg-slate-50 text-slate-500 border-slate-100';
    }
  };

  const getTimeAgo = (timestamp) => {
    const now = new Date();
    const past = new Date(timestamp);
    const ms = now - past;
    const minutes = Math.floor(ms / (1000 * 60));
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const days = Math.floor(ms / (1000 * 60 * 60 * 24));

    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <Activity size={24} className="text-brand-primary" />
            Activity Log
          </h2>
          <p className="text-slate-500 text-sm mt-1">System-wide action history and audit trail</p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input 
            type="text"
            placeholder="Search activity..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all"
          />
        </div>
      </div>

      {error && <div className="p-3 bg-red-50 text-red-600 rounded-xl border border-red-100 text-sm font-medium mb-6">{error}</div>}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {loading ? (
             <div className="p-16 text-center animate-pulse text-slate-400 text-sm">Loading activity...</div>
        ) : (() => {
            const filtered = activities.filter(a => 
                a.details?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                a.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                a.action?.toLowerCase().includes(searchTerm.toLowerCase())
            );
            const totalPages = Math.ceil(filtered.length / itemsPerPage);
            const startIndex = (currentPage - 1) * itemsPerPage;
            const paginated = filtered.slice(startIndex, startIndex + itemsPerPage);

            if (filtered.length === 0) {
                return (
                    <div className="p-16 text-center text-slate-400 font-medium italic">
                        No matches found.
                    </div>
                );
            }

            return (
                <div className="divide-y divide-slate-100">
                    {paginated.map((log) => (
                        <div key={log.id} className="p-5 flex items-start gap-4 hover:bg-slate-50/50 transition-colors">
                            <div className="mt-0.5">
                                <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                                    <User size={18} />
                                </div>
                            </div>
                            <div className="flex-grow min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="font-semibold text-slate-800 text-sm">{log.user?.name || 'Unknown'}</span>
                                    <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${getActionStyles(log.action)}`}>
                                        {log.action.replace('_', ' ')}
                                    </span>
                                </div>
                                <p className="text-sm text-slate-600 leading-relaxed">{log.details}</p>
                                <div className="mt-2 flex items-center gap-3 text-xs text-slate-400">
                                    <span className="flex items-center gap-1">
                                        <Clock size={12} />
                                        {getTimeAgo(log.createdAt)}
                                    </span>
                                    {log.targetType && (
                                        <span className="flex items-center gap-1 px-1.5 py-0.5 bg-slate-50 rounded text-slate-500">
                                            <Shield size={10} />
                                            {log.targetType} #{log.targetId}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex justify-center items-center gap-2 p-4 bg-slate-50/30">
                            <button 
                                disabled={currentPage === 1}
                                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                className="p-1.5 rounded-lg hover:bg-white hover:shadow-sm disabled:opacity-30 transition-all"
                            >
                                <ChevronLeft size={18} />
                            </button>
                            <div className="flex items-center gap-1">
                                {[...Array(totalPages)].map((_, i) => (
                                    <button 
                                        key={i}
                                        onClick={() => setCurrentPage(i + 1)}
                                        className={`w-8 h-8 rounded-lg font-bold text-xs transition-all ${currentPage === i + 1 ? 'bg-brand-primary text-white shadow-md' : 'text-slate-500 hover:bg-white hover:shadow-sm'}`}
                                    >
                                        {i + 1}
                                    </button>
                                ))}
                            </div>
                            <button 
                                disabled={currentPage === totalPages}
                                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                className="p-1.5 rounded-lg hover:bg-white hover:shadow-sm disabled:opacity-30 transition-all"
                            >
                                <ChevronRight size={18} />
                            </button>
                        </div>
                    )}
                </div>
            );
        })()}
      </div>
    </DashboardLayout>
  );
};

export default ActivityLog;
