import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Briefcase, 
  CheckCircle2, 
  Clock, 
  TrendingUp, 
  Plus, 
  Calendar,
  AlertCircle
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { 
  getManagerPerformanceAPI, 
  getManagerAnalyticsAPI, 
  getManagerProjectsAPI 
} from '../../services/managerApi';

const ManagerDashboard = () => {
    const [stats, setStats] = useState(null);
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        setLoading(true);
        try {
            const [perf, analytics, projs] = await Promise.all([
                getManagerPerformanceAPI(),
                getManagerAnalyticsAPI(),
                getManagerProjectsAPI()
            ]);
            setStats(perf);
            setProjects(analytics);
        } catch (err) {
            console.error('Failed to load dashboard data');
        } finally {
            setLoading(false);
        }
    };

    const COLORS = ['#a13395', '#10b981', '#f59e0b', '#ef4444'];

    if (loading) return <div className="p-10 text-center text-slate-400 animate-pulse">Loading manager insights...</div>;

    const chartData = Object.entries(stats?.performanceByEmployee || {}).map(([name, data]) => ({
        name,
        completed: data.completed,
        total: data.total
    }));

    return (
        <div className="p-6 lg:p-10 space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Manager Command Center</h1>
                    <p className="text-slate-500 mt-1">Strategic oversight and team performance tracking.</p>
                </div>
                <div className="flex gap-3">
                    <button className="bg-brand-primary hover:bg-brand-primary/90 text-white px-5 py-2.5 rounded-2xl text-sm font-bold transition-all shadow-lg shadow-brand-primary/20 flex items-center gap-2">
                        <Plus className="w-4 h-4" />
                        Initiate Project
                    </button>
                    <button className="bg-white border border-slate-200 px-5 py-2.5 rounded-2xl text-sm font-bold text-slate-700 hover:bg-slate-50 transition-all flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        Schedule Sync
                    </button>
                </div>
            </div>

            {/* Metrics Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { label: 'Active Projects', value: projects.length, icon: Briefcase, color: 'text-brand-primary', bg: 'bg-brand-primary/10' },
                    { label: 'Completion Rate', value: `${stats?.totalTasks ? Math.round((stats.completed/stats.totalTasks)*100) : 0}%`, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
                    { label: 'Delayed Tasks', value: stats?.delayed || 0, icon: Clock, color: 'text-rose-600', bg: 'bg-rose-50' },
                    { label: 'Managed Personnel', value: chartData.length, icon: Users, color: 'text-amber-600', bg: 'bg-amber-50' }
                ].map((item, i) => (
                    <div key={i} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all group">
                        <div className="flex justify-between items-start mb-4">
                            <div className={`${item.bg} p-3 rounded-2xl`}>
                                <item.icon className={`w-6 h-6 ${item.color}`} />
                            </div>
                            <TrendingUp className="w-4 h-4 text-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <p className="text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">{item.label}</p>
                        <h3 className="text-2xl font-bold text-slate-900">{item.value}</h3>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Performance Chart */}
                <div className="lg:col-span-8 bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
                    <div className="flex justify-between items-center mb-10">
                        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-brand-primary" />
                            Employee Performance Hub
                        </h2>
                    </div>
                    <div className="h-[350px] w-full">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis 
                                    dataKey="name" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#64748b', fontSize: 12 }}
                                    dy={10}
                                />
                                <YAxis 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#64748b', fontSize: 12 }}
                                />
                                <Tooltip 
                                    cursor={{ fill: '#f8fafc' }}
                                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                />
                                <Bar dataKey="completed" name="Completed" radius={[6, 6, 0, 0]} barSize={24} fill="#a13395" />
                                <Bar dataKey="total" name="Assigned" radius={[6, 6, 0, 0]} barSize={24} fill="#e2e8f0" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Project Status */}
                <div className="lg:col-span-4 bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
                    <h2 className="text-xl font-bold text-slate-900 mb-8 flex items-center gap-2">
                        <Briefcase className="w-5 h-5 text-amber-500" />
                        Project Trajectory
                    </h2>
                    <div className="space-y-6">
                        {projects.map((proj, i) => (
                            <div key={proj.id} className="space-y-3">
                                <div className="flex justify-between items-center">
                                    <span className="text-xs font-bold text-slate-800">{proj.name}</span>
                                    <span className="text-[10px] font-bold text-brand-primary bg-brand-primary/10 px-2 py-1 rounded-lg">
                                        {proj.completionPercentage}%
                                    </span>
                                </div>
                                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                    <div 
                                        className="h-full bg-brand-primary transition-all duration-1000"
                                        style={{ width: `${proj.completionPercentage}%` }}
                                    />
                                </div>
                            </div>
                        ))}
                        {projects.length === 0 && <p className="text-center text-slate-400 py-10 italic text-sm">No active projects.</p>}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ManagerDashboard;
