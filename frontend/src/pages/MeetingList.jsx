import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMeetingsAPI, deleteMeetingAPI } from '../services/api';
import DashboardLayout from '../components/layout/DashboardLayout';
import Button from '../components/common/Button';
import { AuthContext } from '../contexts/AuthContext';
import { Video, Calendar, Clock, Users, Trash2, Edit, Plus, ArrowRight, Search, ChevronLeft, ChevronRight } from 'lucide-react';

const MeetingList = () => {
    const { user } = useContext(AuthContext);
    const [meetings, setMeetings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming' or 'history'
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;
    const navigate = useNavigate();

    const isPast = (meeting) => {
        const now = new Date();
        const meetingDate = new Date(meeting.date);
        const [hours, minutes] = meeting.endTime.split(':');
        meetingDate.setHours(parseInt(hours), parseInt(minutes), 0);
        return now > meetingDate;
    };

    const fetchData = async () => {
        setLoading(true);
        try {
            const data = await getMeetingsAPI();
            setMeetings(data);
        } catch (err) {
            setError('System synchronization failed.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, []);
    useEffect(() => { setCurrentPage(1); }, [activeTab]);

    const handleDelete = async (id) => {
        if (!window.confirm('Deactivate this summit?')) return;
        try {
            await deleteMeetingAPI(id);
            fetchData();
        } catch (err) {
            setError('Deactivation failed.');
        }
    };

    const filteredMeetings = meetings
        .filter(m => {
            const past = isPast(m);
            if (activeTab === 'upcoming') return !past;
            
            // For history: must be past AND within last 1 month
            if (!past) return false;
            const oneMonthAgo = new Date();
            oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
            return new Date(m.date) >= oneMonthAgo;
        })
        .filter(m => m.title.toLowerCase().includes(searchTerm.toLowerCase()));
    
    // Sort meetings: Upcoming ascending (soonest first), History descending (latest first)
    const sortedMeetings = [...filteredMeetings].sort((a, b) => {
        const dateA = new Date(`${a.date} ${a.startTime}`);
        const dateB = new Date(`${b.date} ${b.startTime}`);
        return activeTab === 'upcoming' ? dateA - dateB : dateB - dateA;
    });

    const totalPages = Math.ceil(sortedMeetings.length / itemsPerPage);
    const displayedMeetings = sortedMeetings.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    return (
        <DashboardLayout>
            <div className="mb-8">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-800">Meetings & Summits</h2>
                        <p className="text-slate-500 font-medium text-sm mt-1">Strategic coordination and real-time collaboration hub</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                         <div className="relative w-full sm:w-80">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                            <input 
                                type="text"
                                placeholder="Search summits by title..."
                                value={searchTerm}
                                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all font-medium h-[44px] shadow-sm"
                            />
                          </div>
                          {user && (
                            <Button onClick={() => navigate('/meetings/new')} color="brand" className="h-[44px] px-6 rounded-xl font-black uppercase text-[10px] tracking-widest shrink-0">
                                + Schedule Summit
                            </Button>
                          )}
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                    <div className="flex gap-2 bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
                        <button 
                            onClick={() => setActiveTab('upcoming')}
                            className={`px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'upcoming' ? 'bg-brand-primary text-white shadow-md' : 'text-slate-500 hover:text-brand-primary'}`}
                        >
                            Upcoming
                        </button>
                        <button 
                            onClick={() => setActiveTab('history')}
                            className={`px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'history' ? 'bg-brand-primary text-white shadow-md' : 'text-slate-500 hover:text-brand-primary'}`}
                        >
                            History
                        </button>
                    </div>
                </div>
            </div>

            {error && <div className="mb-8 p-4 bg-rose-50 text-rose-600 rounded-xl border border-rose-100 text-sm font-medium">{error}</div>}

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                {loading ? (
                    <div className="p-16 text-center text-slate-400 animate-pulse text-sm">Compiling scheduled syncs...</div>
                ) : (
                    <div className="flex flex-col">
                        {/* Interactive Header Row (Standardized) */}
                        <div className="hidden md:flex items-center px-5 py-3 bg-slate-50/80 border-b border-slate-100 backdrop-blur-sm sticky top-0 z-10">
                            <div className="w-10 shrink-0"></div>
                            <div className="flex-grow px-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Summit Title</div>
                            <div className="hidden lg:flex items-center gap-8 px-4 mx-2">
                                <div className="w-32 text-[10px] font-black text-slate-500 uppercase tracking-widest">Date & Time</div>
                                <div className="w-24 text-[10px] font-black text-slate-500 uppercase tracking-widest">Personnel</div>
                                <div className="w-32 text-[10px] font-black text-slate-500 uppercase tracking-widest">Organizer</div>
                            </div>
                            <div className="w-[100px] text-[10px] font-black text-slate-500 uppercase tracking-widest text-right pr-2">Link</div>
                            <div className="w-[44px] shrink-0"></div>
                        </div>

                        <div className="divide-y divide-slate-100">
                            {displayedMeetings.length === 0 ? (
                                <div className="p-20 text-center text-slate-400 font-medium italic">
                                    {activeTab === 'upcoming' ? 'No active summits' : 'No history records found.'}
                                </div>
                            ) : (
                                displayedMeetings.map(meeting => (
                                    <div 
                                        key={meeting.id} 
                                        className="group flex items-center px-5 py-4 border-b border-slate-100 transition-all hover:bg-slate-50/80 bg-white cursor-pointer"
                                        onClick={() => {
                                            if (meeting.externalLink) {
                                                window.open(meeting.externalLink, '_blank');
                                            } else {
                                                navigate(`/meetings/${meeting.id}`);
                                            }
                                        }}
                                    >
                                        <div className="w-10 h-10 rounded-xl bg-brand-primary/10 flex items-center justify-center text-brand-primary group-hover:bg-brand-primary group-hover:text-white transition-all shadow-sm">
                                            <Video size={20} />
                                        </div>

                                        <div className="flex-grow flex flex-col min-w-0 px-4">
                                            <span className="font-bold text-slate-800 text-sm truncate group-hover:text-brand-primary transition-colors">{meeting.title}</span>
                                            {meeting.task && (
                                                <span className="text-[8px] font-black text-brand-primary uppercase tracking-widest mt-0.5">Task: {meeting.task.title}</span>
                                            )}
                                            {meeting.project && !meeting.task && (
                                                <span className="text-[8px] font-black text-blue-600 uppercase tracking-widest mt-0.5">Project: {meeting.project.name}</span>
                                            )}
                                            {meeting.externalLink && (
                                                <span className="text-[8px] font-black text-emerald-600 uppercase tracking-widest mt-0.5">External Sync</span>
                                            )}
                                        </div>

                                        <div className="hidden lg:flex items-center gap-8 px-4 border-x border-slate-50 mx-2">
                                            <div className="w-32 space-y-0.5">
                                                <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                                                    <Calendar size={13} className="text-brand-primary/60" />
                                                    {new Date(meeting.date).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}
                                                </div>
                                                <div className="text-[10px] font-medium text-slate-400 flex items-center gap-1.5">
                                                    <Clock size={11} className="text-brand-primary/40" />
                                                    {meeting.startTime} - {meeting.endTime}
                                                </div>
                                            </div>

                                            <div className="w-24">
                                                <div className="flex -space-x-1.5 overflow-hidden">
                                                    {meeting.participants?.map((p, i) => i < 3 && (
                                                        <div key={p.id} className="w-6 h-6 rounded-full bg-slate-100 border border-white flex items-center justify-center text-[8px] font-bold text-slate-600">
                                                            {p.name.charAt(0)}
                                                        </div>
                                                    ))}
                                                    {meeting.participants?.length > 3 && (
                                                        <div className="w-6 h-6 rounded-full bg-slate-800 border border-white flex items-center justify-center text-[7px] font-black text-white">
                                                            +{meeting.participants.length - 3}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="w-32">
                                                <span className="text-xs font-bold text-slate-600 truncate block">{meeting.organizer?.name || 'Personnel'}</span>
                                                <span className="text-[9px] text-slate-400 block font-black uppercase tracking-tighter">Organizer</span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-4 ml-auto shrink-0">
                                            <div className="w-[100px] text-right">
                                                {meeting.externalLink ? (
                                                    <span className="text-[9px] font-black text-emerald-600 uppercase bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">Live Link</span>
                                                ) : (
                                                    <span className="text-[9px] font-black text-slate-400 uppercase bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">Internal</span>
                                                )}
                                            </div>
                                            
                                            {user?.id === meeting.organizerId && activeTab === 'upcoming' ? (
                                                <div className="flex items-center gap-1">
                                                    <button 
                                                        onClick={(e) => { e.stopPropagation(); navigate(`/meetings/new?edit=${meeting.id}`); }}
                                                        className="p-2 text-slate-300 hover:text-brand-primary hover:bg-brand-primary/5 rounded-lg transition-all"
                                                        title="Edit Meeting"
                                                    >
                                                        <Edit size={16} />
                                                    </button>
                                                    <button 
                                                        onClick={(e) => { e.stopPropagation(); handleDelete(meeting.id); }}
                                                        className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                                                        title="Delete Meeting"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="p-2 text-slate-300 group-hover:text-brand-primary transition-colors">
                                                    <ArrowRight size={18} />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Pagination Controls (Standardized) */}
                        {totalPages > 1 && (
                            <div className="flex justify-between items-center p-5 bg-slate-50/50 border-t border-slate-100 rounded-b-2xl">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Page {currentPage} of {totalPages}</span>
                                <div className="flex items-center gap-2">
                                    <button 
                                        disabled={currentPage === 1}
                                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                        className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-brand-primary shadow-sm disabled:opacity-30 transition-all active:scale-90"
                                    >
                                        <ChevronLeft size={16} />
                                    </button>
                                    <div className="flex items-center gap-1.5 mx-2">
                                        {[...Array(totalPages)].map((_, i) => (
                                            <button 
                                                key={i}
                                                onClick={() => setCurrentPage(i + 1)}
                                                className={`w-9 h-9 rounded-xl font-black text-xs transition-all ${currentPage === i + 1 ? 'bg-brand-primary text-white shadow-xl shadow-brand-primary/30' : 'bg-white text-slate-600 border border-slate-200 hover:border-brand-primary/10'}`}
                                            >
                                                {i + 1}
                                            </button>
                                        ))}
                                    </div>
                                    <button 
                                        disabled={currentPage === totalPages}
                                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                        className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-brand-primary shadow-sm disabled:opacity-30 transition-all active:scale-90"
                                    >
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default MeetingList;
