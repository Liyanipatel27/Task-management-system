import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Bell } from 'lucide-react';
import { getNotificationSummaryAPI, getNotificationsAPI, markNotificationReadAPI } from '../services/api';

const Notifications = () => {
  const [data, setData] = useState({ meetings: [], tasks: [] });
  const [systemNotifications, setSystemNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;
  const navigate = useNavigate();

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [summary, system] = await Promise.all([
        getNotificationSummaryAPI(),
        getNotificationsAPI()
      ]);
      setData(summary);
      setSystemNotifications(system);
    } catch (err) {
      setError('Failed to load notifications.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      await markNotificationReadAPI(id);
      setSystemNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      // Dispatch event for Navbar to update count
      window.dispatchEvent(new CustomEvent('notification-read', { detail: { id } }));
    } catch (err) {
      console.error('Failed to mark as read');
    }
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatTime = (timeStr) => {
    // timeStr is usually "HH:mm:ss"
    const [hours, minutes] = timeStr.split(':');
    const date = new Date();
    date.setHours(parseInt(hours), parseInt(minutes));
    return date.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <DashboardLayout>
      <div className="mb-8 font-poppins">
        <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Notifications</h2>
        <p className="text-slate-500 text-sm mt-1 font-medium">Manage your alerts, meetings, and tasks in one place.</p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-2xl border border-red-100 text-sm font-semibold flex items-center gap-3 animate-pulse">
           <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
           {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-32 text-slate-400">
          <div className="w-10 h-10 border-4 border-brand-primary border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-base font-bold text-slate-500">Optimizing your feed...</p>
        </div>
      ) : (
        <div className="space-y-10 pb-10">
          {/* System Notifications Section */}
          <section>
            <div className="flex items-center justify-between mb-6 px-1">
              <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2.5">
                <div className="p-2 bg-amber-100/50 rounded-lg text-amber-600">
                  <Bell className="w-5 h-5" />
                </div>
                Recent Alerts
              </h3>
              <div className="flex items-center gap-2">
                 <span className="bg-amber-50 text-amber-700 text-[10px] font-black px-3 py-1 rounded-full border border-amber-200 uppercase tracking-wider shadow-sm">
                   {systemNotifications.filter(n => !n.isRead).length} Unread
                 </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {systemNotifications.length === 0 ? (
                <div className="col-span-full bg-slate-50/50 border-2 border-dashed border-slate-200 rounded-[2rem] p-16 text-center">
                  <div className="w-20 h-20 bg-white shadow-sm rounded-full flex items-center justify-center mx-auto mb-5 border border-slate-100">
                    <Bell className="w-10 h-10 text-slate-200" />
                  </div>
                  <h5 className="text-slate-800 font-bold mb-1">Silence is Golden</h5>
                  <p className="text-slate-400 text-sm">You have no new alerts at the moment.</p>
                </div>
              ) : (() => {
                const totalPages = Math.ceil(systemNotifications.length / itemsPerPage);
                const startIndex = (currentPage - 1) * itemsPerPage;
                const paginated = systemNotifications.slice(startIndex, startIndex + itemsPerPage);

                return (
                  <>
                    {paginated.map((notif) => (
                      <div 
                        key={notif.id} 
                        className={`relative bg-white border-2 rounded-[1.5rem] p-6 transition-all duration-300 group hover:shadow-xl hover:-translate-y-1 ${!notif.isRead ? 'border-amber-400/30 bg-amber-50/5 shadow-amber-500/5' : 'border-slate-100 opacity-70 grayscale-[0.3]'}`}
                      >
                        {!notif.isRead && (
                          <div className="absolute top-6 right-6 w-2.5 h-2.5 bg-amber-500 rounded-full ring-4 ring-amber-100 animate-pulse"></div>
                        )}
                        <div className="flex items-start gap-4 mb-4">
                          <div className={`mt-0.5 p-3 rounded-[1rem] ${notif.type === 'CHAT' ? 'bg-brand-primary/20 text-brand-primary' : 'bg-amber-100 text-amber-600'}`}>
                            {notif.type === 'CHAT' ? (
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                              </svg>
                            ) : (
                              <Bell className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <h4 className="font-extrabold text-slate-900 text-[15px] leading-tight mb-1.5 group-hover:text-brand-primary transition-colors uppercase tracking-tight">{notif.title}</h4>
                            <p className="text-xs text-slate-500 font-medium leading-relaxed line-clamp-2">{notif.message}</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-50">
                          <div className="flex items-center gap-3">
                            <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest flex items-center gap-1.5">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                              {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            {notif.type === 'CHAT' && (
                              <button 
                                onClick={() => {
                                  handleMarkAsRead(notif.id);
                                  navigate('/chat');
                                }}
                                className="text-[10px] font-bold text-brand-primary hover:underline"
                              >
                                View
                              </button>
                            )}
                          </div>
                          {!notif.isRead && (
                            <button 
                              onClick={() => handleMarkAsRead(notif.id)}
                              className="text-[11px] font-bold text-brand-primary bg-brand-primary/10 px-3 py-1.5 rounded-full hover:bg-brand-primary hover:text-white transition-all shadow-sm"
                            >
                              Dismiss
                            </button>
                          )}
                        </div>
                      </div>
                    ))}

                    {/* Simple Pagination Controls */}
                    {totalPages > 1 && (
                        <div className="col-span-full flex justify-center items-center gap-2 mt-4">
                            <button 
                                disabled={currentPage === 1}
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                className="px-5 py-2 rounded-xl bg-white border border-slate-100 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-brand-primary hover:border-brand-primary/20 disabled:opacity-30 transition-all"
                            >
                                Prev
                            </button>
                            <span className="text-[10px] font-black text-slate-300 mx-2">{currentPage} / {totalPages}</span>
                            <button 
                                disabled={currentPage === totalPages}
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                className="px-5 py-2 rounded-xl bg-white border border-slate-100 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-brand-primary hover:border-brand-primary/20 disabled:opacity-30 transition-all"
                            >
                                Next
                            </button>
                        </div>
                    )}
                  </>
                );
              })()}
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {/* Upcoming Meetings Section */}
            <section>
              <div className="flex items-center justify-between mb-5 px-1">
                <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2.5 font-poppins">
                  <div className="p-2 bg-brand-primary/20/50 rounded-lg text-brand-primary">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  </div>
                  Upcoming Meetings
                </h3>
                <span className="bg-brand-primary/10 text-brand-primary text-[11px] font-black px-3 py-1 rounded-full border border-brand-primary/30">
                  {data.meetings.length} Total
                </span>
              </div>

              <div className="space-y-4">
                {data.meetings.length === 0 ? (
                  <div className="bg-white border-2 border-slate-100 rounded-[1.5rem] p-10 text-center">
                    <p className="text-slate-400 text-sm font-medium">Clear schedule! No meetings today.</p>
                  </div>
                ) : (
                  data.meetings.map((meeting) => (
                    <div 
                      key={meeting.id} 
                      className="bg-white border-2 border-slate-100 rounded-[1.25rem] p-6 hover:border-brand-primary/30 hover:shadow-xl hover:shadow-brand-primary/5 transition-all cursor-pointer group"
                      onClick={() => navigate(`/meetings/${meeting.id}`)}
                    >
                      <h4 className="font-extrabold text-slate-900 group-hover:text-brand-primary transition-colors uppercase tracking-tighter text-lg mb-4">
                        {meeting.title}
                      </h4>
                      
                      <div className="flex flex-wrap gap-5 text-sm text-slate-500">
                        <div className="flex items-center gap-2 font-semibold">
                          <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                          {formatDate(meeting.date)}
                        </div>
                        <div className="flex items-center gap-2 font-semibold">
                          <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                          {formatTime(meeting.startTime)} - {formatTime(meeting.endTime)}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Assigned Tasks Section */}
            <section>
              <div className="flex items-center justify-between mb-5 px-1">
                <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2.5">
                  <div className="p-2 bg-emerald-100/50 rounded-lg text-emerald-600">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2" /></svg>
                  </div>
                  Assigned Tasks
                </h3>
                <span className="bg-emerald-50 text-emerald-600 text-[11px] font-black px-3 py-1 rounded-full border border-emerald-200 uppercase">
                  {data.tasks.length} Active
                </span>
              </div>

              <div className="space-y-4">
                {data.tasks.length === 0 ? (
                  <div className="bg-white border-2 border-slate-100 rounded-[1.5rem] p-10 text-center">
                    <p className="text-slate-400 text-sm font-medium">All caught up! No active tasks.</p>
                  </div>
                ) : (
                  data.tasks.map((task) => (
                    <div 
                      key={task.id} 
                      className="bg-white border-2 border-slate-100 rounded-[1.25rem] p-6 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-500/5 transition-all cursor-pointer group"
                      onClick={() => navigate(`/tasks/${task.id}`)}
                    >
                      <div className="flex justify-between items-start mb-3">
                        <h4 className="font-extrabold text-slate-900 group-hover:text-emerald-600 transition-colors uppercase tracking-tighter text-lg leading-tight">
                          {task.title}
                        </h4>
                        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border shadow-sm ${
                          task.priority === 'High' ? 'bg-red-50 text-red-600 border-red-100 shadow-red-500/5' :
                          task.priority === 'Medium' ? 'bg-amber-50 text-amber-600 border-amber-100 shadow-amber-500/5' :
                          'bg-brand-primary/10 text-brand-primary border-brand-primary/20 shadow-brand-primary/5'
                        }`}>
                          {task.priority}
                        </span>
                      </div>
                      
                      <p className="text-sm text-slate-500 font-medium line-clamp-2 mb-4 leading-relaxed">
                        {task.description || 'No specific description provided for this objective.'}
                      </p>

                      <div className="flex items-center justify-between mt-auto">
                        <div className="flex items-center gap-4">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-black shadow-sm ${
                            task.status === 'In Progress' ? 'bg-brand-primary text-white shadow-brand-primary/20' :
                            task.status === 'Pending' ? 'bg-slate-200 text-slate-700 shadow-slate-500/10' :
                            'bg-emerald-500 text-white shadow-emerald-500/20'
                          }`}>
                            {task.status}
                          </span>
                          {task.dueDate && (
                            <div className="flex items-center gap-1.5 text-xs text-slate-400 font-black tracking-tight">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                              {formatDate(task.dueDate)}
                            </div>
                          )}
                        </div>
                        <div className="p-2 bg-slate-50 rounded-full text-slate-300 group-hover:bg-emerald-50 group-hover:text-emerald-500 transition-all">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Notifications;
