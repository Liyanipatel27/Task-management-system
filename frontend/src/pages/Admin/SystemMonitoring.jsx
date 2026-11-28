import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  FolderKanban, 
  CheckSquare, 
  CalendarDays,
  Search,
  Filter,
  Trash2,
  XCircle,
  MoreVertical,
  ArrowRight
} from 'lucide-react';
import {
  getAdminProjectsAPI,
  getAdminTasksAPI,
  getAdminMeetingsAPI,
  updateAdminTaskStatusAPI,
  cancelAdminMeetingAPI
} from '../../services/adminApi';

const SystemMonitoring = () => {
  const [activeTab, setActiveTab] = useState('projects');
  const [data, setData] = useState({ projects: [], tasks: [], meetings: [] });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'projects') {
        const projects = await getAdminProjectsAPI();
        setData(prev => ({ ...prev, projects }));
      } else if (activeTab === 'tasks') {
        const tasks = await getAdminTasksAPI();
        setData(prev => ({ ...prev, tasks }));
      } else if (activeTab === 'meetings') {
        const meetings = await getAdminMeetingsAPI();
        setData(prev => ({ ...prev, meetings }));
      }
    } catch (err) {
      console.error('Failed to fetch monitoring data');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
        await updateAdminTaskStatusAPI(taskId, newStatus);
        fetchData();
    } catch (err) {
        alert('Failed to update status');
    }
  };

  const handleCancelMeeting = async (meetingId) => {
    if (!window.confirm('Are you sure you want to cancel this meeting?')) return;
    try {
        await cancelAdminMeetingAPI(meetingId);
        fetchData();
    } catch (err) {
        alert('Failed to cancel meeting');
    }
  };

  const currentData = data[activeTab] || [];
  const filteredData = currentData.filter(item => {
    const name = item.name || item.title || '';
    return name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const TabButton = ({ id, label, icon: Icon }) => (
    <button
      onClick={() => { setActiveTab(id); setSearchTerm(''); }}
      className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all ${
        activeTab === id
          ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/30'
          : 'bg-white text-slate-500 hover:bg-slate-50 border border-slate-100'
      }`}
    >
      <Icon className="w-4 h-4" />
      {label}
    </button>
  );

  const getStatusColor = (status) => {
    switch (status) {
        case 'Completed':
        case 'Ended':
            return 'bg-emerald-50 text-emerald-600 border-emerald-100';
        case 'In Progress':
        case 'Scheduled':
            return 'bg-amber-50 text-amber-600 border-amber-100';
        case 'Cancelled':
            return 'bg-rose-50 text-rose-600 border-rose-100';
        default:
            return 'bg-slate-50 text-slate-500 border-slate-100';
    }
  };

  return (
    <div className="p-6 lg:p-10 space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-center bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">System Monitoring</h1>
          <p className="text-slate-500 mt-1">Direct intervention and oversight of all enterprise assets.</p>
        </div>
        <div className="flex gap-3">
          <TabButton id="projects" label="Project Grid" icon={FolderKanban} />
          <TabButton id="tasks" label="Task Flow" icon={CheckSquare} />
          <TabButton id="meetings" label="Meeting Hub" icon={CalendarDays} />
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={`Filter ${activeTab} by name or title...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all font-medium"
          />
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-20 text-center">
            <div className="inline-block w-8 h-8 border-4 border-brand-primary/20 border-t-brand-primary rounded-full animate-spin mb-4"></div>
            <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Loading Enterprise Data...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Item Name</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Stakeholder</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Lifecycle Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Timestamp</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Intervention</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredData.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          activeTab === 'projects' ? 'bg-brand-primary/10 text-brand-primary' :
                          activeTab === 'tasks' ? 'bg-emerald-50 text-emerald-600' :
                          'bg-rose-50 text-rose-600'
                        }`}>
                          {activeTab === 'projects' ? <FolderKanban className="w-5 h-5" /> :
                           activeTab === 'tasks' ? <CheckSquare className="w-5 h-5" /> :
                           <CalendarDays className="w-5 h-5" />}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-800">{item.name || item.title}</p>
                          {item.project && <p className="text-[10px] font-bold text-brand-primary uppercase tracking-tighter mt-0.5">{item.project.name}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-600 border border-slate-200">
                          {item.creator?.name?.charAt(0) || 'U'}
                        </div>
                        <span className="text-xs font-semibold text-slate-600">{item.creator?.name || 'Unknown'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                        {activeTab === 'tasks' ? (
                            <select
                                value={item.status}
                                onChange={(e) => handleStatusChange(item.id, e.target.value)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tracking-tight border outline-none cursor-pointer hover:shadow-sm transition-all ${getStatusColor(item.status)}`}
                            >
                                <option value="Pending">Pending</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Completed">Completed</option>
                                <option value="Blocked">Blocked</option>
                            </select>
                        ) : (
                            <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tracking-tight border ${getStatusColor(item.status)}`}>
                                {item.status}
                            </span>
                        )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-semibold text-slate-500">
                        {new Date(item.createdAt || item.startTime).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                        })}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                         {activeTab === 'meetings' && item.status !== 'Ended' && (
                             <button
                                onClick={() => handleCancelMeeting(item.id)}
                                title="Cancel Meeting"
                                className="p-2.5 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white rounded-xl transition-all border border-rose-100 hover:border-rose-600 shadow-sm"
                             >
                                <XCircle className="w-4 h-4" />
                             </button>
                         )}
                         <button className="p-2.5 bg-slate-50 hover:bg-white text-slate-400 hover:text-brand-primary rounded-xl transition-all border border-slate-100 hover:shadow-md">
                            <ArrowRight className="w-4 h-4" />
                         </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredData.length === 0 && (
                <div className="p-20 text-center">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
                        <Search className="text-slate-300 w-8 h-8" />
                    </div>
                    <p className="text-slate-400 font-bold text-sm">No results found for your query</p>
                </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SystemMonitoring;
