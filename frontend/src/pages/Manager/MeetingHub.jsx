import React, { useState, useEffect } from 'react';
import { 
  Video, 
  Plus, 
  Calendar, 
  Clock, 
  Users, 
  Link as LinkIcon, 
  MoreVertical, 
  AlertCircle,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { 
  getManagerMeetingsAPI, 
  createManagerMeetingAPI, 
  getManagerTeamAPI,
  getMeetingAttendanceAPI
} from '../../services/managerApi';

const MeetingHub = () => {
    const [meetings, setMeetings] = useState([]);
    const [team, setTeam] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({ 
        title: '', 
        agenda: '', 
        startTime: '', 
        endTime: '', 
        participants: [] 
    });
    const [attendance, setAttendance] = useState(null);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [m, t] = await Promise.all([
                getManagerMeetingsAPI(),
                getManagerTeamAPI()
            ]);
            setMeetings(m);
            setTeam(t);
        } catch (err) {
            console.error('Failed to load meetings');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await createManagerMeetingAPI(formData);
            setShowModal(false);
            setFormData({ title: '', agenda: '', startTime: '', endTime: '', participants: [] });
            fetchData();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to schedule meeting');
        }
    };

    const fetchAttendance = async (id) => {
        try {
            const data = await getMeetingAttendanceAPI(id);
            setAttendance(data);
        } catch (err) {
            console.error('Failed to fetch attendance');
        }
    };

    if (loading) return <div className="p-10 text-center animate-pulse tracking-widest text-slate-400">Synchronizing operational syncs...</div>;

    return (
        <div className="p-6 lg:p-10 space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Sync Command</h1>
                    <p className="text-slate-500 mt-1">Coordinate real-time meetings and track participation.</p>
                </div>
                <button 
                    onClick={() => setShowModal(true)}
                    className="w-full md:w-auto bg-slate-900 text-white px-8 py-3.5 rounded-2xl text-sm font-bold hover:bg-black transition-all shadow-xl shadow-slate-200 flex items-center justify-center gap-2"
                >
                    <Video className="w-5 h-5" />
                    Schedule Sync
                </button>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                {meetings.map((meeting) => (
                    <div key={meeting.id} className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm hover:shadow-xl transition-all group relative overflow-hidden flex flex-col md:flex-row gap-8">
                        <div className="flex flex-col justify-center items-center p-6 bg-slate-50 rounded-[28px] md:w-40 border border-slate-100 group-hover:bg-brand-primary/10 group-hover:border-brand-primary/20 transition-colors">
                            <Calendar className="w-6 h-6 text-slate-400 group-hover:text-brand-primary transition-colors mb-2" />
                            <span className="text-xs font-bold text-slate-900 uppercase">{new Date(meeting.startTime).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                            <span className="text-[10px] font-bold text-slate-400 mt-1 uppercase">{new Date(meeting.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>

                        <div className="flex-grow space-y-4">
                            <div className="flex justify-between items-start">
                                <h3 className="text-lg font-bold text-slate-900 group-hover:text-brand-primary transition-colors uppercase tracking-tight line-clamp-1">{meeting.title}</h3>
                                <span className={`px-3 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider ${
                                    meeting.status === 'Live' ? 'bg-rose-50 text-rose-600 animate-pulse' : 'bg-emerald-50 text-emerald-600'
                                }`}>
                                    {meeting.status}
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{meeting.agenda || 'No agenda provided.'}</p>
                            
                            <div className="flex flex-wrap gap-4 pt-4 border-t border-slate-50">
                                <div className="flex items-center gap-2 text-slate-400">
                                    <Clock className="w-3.5 h-3.5" />
                                    <span className="text-[10px] font-bold uppercase tracking-widest">
                                        {Math.round((new Date(meeting.endTime) - new Date(meeting.startTime)) / 60000)} MINS
                                    </span>
                                </div>
                                <div className="flex items-center gap-2 text-brand-primary">
                                    <Users className="w-3.5 h-3.5" />
                                    <span className="text-[10px] font-bold uppercase tracking-widest">{meeting.participants?.length || 0} PARTICIPANTS</span>
                                </div>
                            </div>
                        </div>

                        <div className="absolute bottom-6 right-6 flex gap-2">
                             <button 
                                onClick={() => fetchAttendance(meeting.id)}
                                className="p-2.5 bg-slate-50 text-slate-400 hover:bg-brand-primary/10 hover:text-brand-primary rounded-xl transition-all shadow-sm"
                                title="View Attendance"
                             >
                                <CheckCircle2 className="w-4 h-4" />
                             </button>
                             <button className="p-2.5 bg-slate-900 text-white rounded-xl hover:bg-black transition-all shadow-lg shadow-slate-200">
                                <LinkIcon className="w-4 h-4" />
                             </button>
                        </div>
                    </div>
                ))}
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-[32px] w-full max-w-xl shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300 overflow-hidden">
                        <div className="p-8 border-b border-slate-50 bg-slate-50/30">
                            <h2 className="text-xl font-bold text-slate-900 uppercase tracking-tight">Sync Planning Engine</h2>
                            <p className="text-xs text-slate-500 mt-1">Schedule critical operational syncs with conflict protection.</p>
                        </div>
                        <form onSubmit={handleSubmit} className="p-8 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="md:col-span-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Sync Title</label>
                                    <input 
                                        type="text" required
                                        value={formData.title}
                                        onChange={(e) => setFormData({...formData, title: e.target.value})}
                                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white text-sm font-medium"
                                        placeholder="Weekly Operations Sync..."
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Agenda Objective</label>
                                    <textarea 
                                        rows="2"
                                        value={formData.agenda}
                                        onChange={(e) => setFormData({...formData, agenda: e.target.value})}
                                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white text-sm font-medium resize-none"
                                        placeholder="Discussion points..."
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Engage Point (Start Time)</label>
                                    <input 
                                        type="datetime-local" required
                                        value={formData.startTime}
                                        onChange={(e) => setFormData({...formData, startTime: e.target.value})}
                                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold"
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Dissolution Point (End Time)</label>
                                    <input 
                                        type="datetime-local" required
                                        value={formData.endTime}
                                        onChange={(e) => setFormData({...formData, endTime: e.target.value})}
                                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold"
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Summon Personnel</label>
                                    <div className="flex flex-wrap gap-2 p-3 bg-slate-50 rounded-2xl border border-slate-100 max-h-32 overflow-y-auto">
                                        {team.map(user => (
                                            <button 
                                                key={user.id} type="button"
                                                onClick={() => {
                                                    const current = formData.participants;
                                                    if (current.includes(user.id)) {
                                                        setFormData({...formData, participants: current.filter(id => id !== user.id)});
                                                    } else {
                                                        setFormData({...formData, participants: [...current, user.id]});
                                                    }
                                                }}
                                                className={`px-3 py-1.5 rounded-xl text-[10px] font-bold transition-all border ${
                                                    formData.participants.includes(user.id) 
                                                    ? 'bg-brand-primary text-white border-brand-primary shadow-md shadow-brand-primary/20' 
                                                    : 'bg-white text-slate-600 border-slate-200'
                                                }`}
                                            >
                                                {user.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                            <div className="flex gap-4 pt-4">
                                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-4 text-sm font-bold text-slate-500 hover:bg-slate-50 rounded-2xl transition-all">Abort Sync</button>
                                <button type="submit" className="flex-1 py-4 text-sm font-bold bg-brand-primary text-white rounded-2xl hover:bg-brand-primary transition-all shadow-xl shadow-brand-primary/20">
                                    Schedule Engagement
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MeetingHub;
