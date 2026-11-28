import React, { useState, useEffect } from 'react';
import { getDailyReportAPI } from '../../services/api';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { Calendar, ChevronLeft, ChevronRight, Users, ClipboardCheck, BarChart3, Search } from 'lucide-react';

const DailyReport = () => {
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [reportData, setReportData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const fetchReport = async (selectedDate) => {
        setLoading(true);
        try {
            const data = await getDailyReportAPI(selectedDate);
            // Group by user
            const grouped = data.reduce((acc, task) => {
                const userId = task.creator.id;
                if (!acc[userId]) {
                    acc[userId] = {
                        user: task.creator,
                        tasks: []
                    };
                }
                acc[userId].tasks.push(task);
                return acc;
            }, {});
            setReportData(Object.values(grouped));
        } catch (err) {
            console.error('Failed to load report');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReport(date);
    }, [date]);

    const moveDate = (days) => {
        const d = new Date(date);
        d.setDate(d.getDate() + days);
        setDate(d.toISOString().split('T')[0]);
    };

    const filteredReport = reportData.filter(item => 
        item.user.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const stats = {
        totalUsers: reportData.length,
        totalTasks: reportData.reduce((acc, item) => acc + item.tasks.length, 0),
        completedTasks: reportData.reduce((acc, item) => acc + item.tasks.filter(t => t.status === 'Completed').length, 0)
    };

    return (
        <DashboardLayout>
            <div className="max-w-6xl mx-auto">
                {/* Header Section */}
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-6 bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                    <div>
                        <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
                            <ClipboardCheck className="text-brand-primary w-8 h-8" />
                            Daily Team Reports
                        </h2>
                        <p className="text-slate-500 text-sm font-medium mt-1">Review organizational productivity and daily goals</p>
                    </div>

                    <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-2xl border border-slate-100">
                        <button onClick={() => moveDate(-1)} className="p-2 hover:bg-white hover:shadow-sm rounded-xl transition-all text-slate-600">
                            <ChevronLeft size={20} />
                        </button>
                        <div className="flex items-center gap-2 px-6 font-bold text-slate-700">
                            <Calendar size={18} className="text-brand-primary" />
                            {new Date(date).toLocaleDateString()}
                        </div>
                        <button onClick={() => moveDate(1)} className="p-2 hover:bg-white hover:shadow-sm rounded-xl transition-all text-slate-600">
                            <ChevronRight size={20} />
                        </button>
                    </div>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                    <div className="bg-brand-primary p-6 rounded-3xl text-white flex items-center justify-between shadow-lg shadow-brand-primary/20">
                        <div>
                            <p className="text-brand-primary/20 text-xs font-black uppercase tracking-widest mb-1">Active Members</p>
                            <h3 className="text-3xl font-black">{stats.totalUsers}</h3>
                        </div>
                        <Users size={32} className="opacity-20" />
                    </div>
                    <div className="bg-white p-6 rounded-3xl border border-slate-200 flex items-center justify-between">
                        <div>
                            <p className="text-slate-400 text-xs font-black uppercase tracking-widest mb-1">Total Daily Tasks</p>
                            <h3 className="text-3xl font-black text-slate-800">{stats.totalTasks}</h3>
                        </div>
                        <BarChart3 size={32} className="text-slate-100" />
                    </div>
                    <div className="bg-emerald-500 p-6 rounded-3xl text-white flex items-center justify-between shadow-lg shadow-emerald-500/20">
                        <div>
                            <p className="text-emerald-50 text-xs font-black uppercase tracking-widest mb-1">Completion Rate</p>
                            <h3 className="text-3xl font-black">{stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0}%</h3>
                        </div>
                        <div className="w-12 h-12 rounded-full border-4 border-emerald-400/30 flex items-center justify-center font-black text-xs italic">DONE</div>
                    </div>
                </div>

                {/* Search / Filter Bar */}
                <div className="mb-8 relative max-w-md">
                    <input 
                        type="text" 
                        placeholder="Search employee report..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-12 pr-6 py-4 bg-white border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all font-medium text-sm"
                    />
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                </div>

                {/* User Reports List */}
                {loading ? (
                    <div className="py-20 text-center animate-pulse text-slate-400 font-black tracking-widest uppercase text-xs italic">Generating Intelligence...</div>
                ) : filteredReport.length === 0 ? (
                    <div className="py-20 text-center bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl">
                        <Users size={48} className="mx-auto mb-4 text-slate-200" />
                        <h3 className="text-slate-500 font-bold mb-1">No planner data for this day</h3>
                        <p className="text-slate-400 text-xs font-medium">Try navigating to a different date or different search.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6">
                        {filteredReport.map(item => (
                            <div key={item.user.id} className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all">
                                <div className="p-6 flex flex-col md:flex-row gap-6">
                                    {/* User Info Sidebar */}
                                    <div className="md:w-64 border-b md:border-b-0 md:border-r border-slate-100 pb-6 md:pb-0 md:pr-6">
                                        <div className="flex items-center gap-4 mb-4">
                                            <div className="w-14 h-14 bg-brand-primary/10 rounded-2xl flex items-center justify-center text-brand-primary font-black text-xl border border-brand-primary/20">
                                                {item.user.name[0]}
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-slate-800 leading-tight">{item.user.name}</h4>
                                                <p className="text-[10px] font-black uppercase tracking-widest text-brand-primary mt-1">{item.user.role}</p>
                                            </div>
                                        </div>
                                        <div className="space-y-2 mt-auto">
                                            <div className="flex justify-between text-xs font-medium">
                                                <span className="text-slate-400">Progress</span>
                                                <span className="text-slate-700">{item.tasks.filter(t => t.status === 'Completed').length} / {item.tasks.length}</span>
                                            </div>
                                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                                <div 
                                                    className="h-full bg-brand-primary transition-all duration-500" 
                                                    style={{ width: `${(item.tasks.filter(t => t.status === 'Completed').length / item.tasks.length) * 100}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Task List */}
                                    <div className="flex-1 space-y-3 pt-2">
                                        {item.tasks.map(task => (
                                            <div key={task.id} className="flex items-center gap-4 p-3 bg-slate-50/50 rounded-2xl border border-slate-100 group hover:bg-white hover:border-brand-primary/30 transition-all cursor-default">
                                                <div className={`w-2 h-2 rounded-full ${task.status === 'Completed' ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`}></div>
                                                <span className={`text-sm font-bold flex-1 ${task.status === 'Completed' ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                                                    {task.title}
                                                </span>
                                                <div className="flex gap-1">
                                                    {task.checklist?.map((check, idx) => (
                                                        <div key={idx} className={`w-1 h-3 rounded-full ${check.completed ? 'bg-emerald-400' : 'bg-slate-200'}`}></div>
                                                    ))}
                                                </div>
                                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 opacity-60 group-hover:opacity-100 transition-opacity">
                                                    {task.status}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default DailyReport;
