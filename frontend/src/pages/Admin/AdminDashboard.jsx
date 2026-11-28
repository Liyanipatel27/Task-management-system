import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Activity, 
  CheckCircle2, 
  Calendar, 
  ShieldAlert, 
  TrendingUp,
  ArrowUpRight,
  UserCheck,
  PieChart as PieIcon,
  BarChart as BarIcon,
  Download
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { getAdminStatsAPI, exportStatsAPI } from '../../services/adminApi';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    pendingTasks: 0,
    completedTasks: 0,
    totalMeetings: 0,
    totalProjects: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await getAdminStatsAPI();
        setStats(prev => ({ ...prev, ...data }));
      } catch (err) {
        console.error('Failed to fetch admin stats');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const handleExport = async () => {
    try {
      const data = await exportStatsAPI();
      const blob = new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `admin_report_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export system report:', error);
      // Optionally show a toast notification
    }
  };

  // Mock data for trends
  const userActivityData = [
    { name: 'Mon', active: 12, tasks: 20 },
    { name: 'Tue', active: 15, tasks: 22 },
    { name: 'Wed', active: 18, tasks: 35 },
    { name: 'Thu', active: 22, tasks: 28 },
    { name: 'Fri', active: 28, tasks: 45 },
    { name: 'Sat', active: 10, tasks: 30 },
    { name: 'Sun', active: 8, tasks: 15 },
  ];

  const taskDistribution = [
    { name: 'Pending', value: stats.pendingTasks || 0, color: '#f59e0b' },
    { name: 'Completed', value: stats.completedTasks || 0, color: '#a13395' }
  ];

  const StatCard = ({ title, value, icon: Icon, color, trend }) => (
    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-xl ${color} bg-opacity-10`}>
          <Icon className={`w-6 h-6 ${color.replace('bg-', 'text-')}`} />
        </div>
        {trend && (
          <div className="flex items-center gap-1 text-emerald-600 text-xs font-bold bg-emerald-50 px-2 py-1 rounded-lg">
            <ArrowUpRight className="w-3 h-3" />
            {trend}
          </div>
        )}
      </div>
      <h3 className="text-slate-500 text-sm font-medium mb-1">{title}</h3>
      <p className="text-2xl font-bold text-slate-800 tracking-tight">{value}</p>
    </div>
  );

  return (
    <div className="p-6 lg:p-10 space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex justify-between items-center w-full lg:w-auto gap-8">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Admin Overview</h1>
              <p className="text-slate-500 mt-1">Real-time system metrics and engagement insights.</p>
            </div>
            <button 
                onClick={handleExport}
                className="flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 hover:bg-slate-50 transition-all hover:shadow-md"
            >
                <Download className="w-4 h-4" />
                Export System Report
            </button>
        </div>
        
        <div className="hidden sm:flex flex-col items-end">
           <div className="flex items-center gap-2 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100 text-[11px] font-bold text-emerald-600 uppercase tracking-wider mb-2">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
            Live Performance
           </div>
           <p className="text-[11px] text-slate-400 font-medium">Last Sync: {new Date().toLocaleTimeString()}</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Force" 
          value={stats.totalUsers} 
          icon={Users} 
          color="bg-brand-primary"
          trend="+8.2%"
        />
        <StatCard 
          title="Active Now" 
          value={stats.activeUsers} 
          icon={UserCheck} 
          color="bg-sky-600"
          trend="+12%"
        />
        <StatCard 
          title="Total Projects" 
          value={stats.totalProjects} 
          icon={Activity} 
          color="bg-brand-primary"
        />
        <StatCard 
          title="Scheduled Meets" 
          value={stats.totalMeetings} 
          icon={Calendar} 
          color="bg-rose-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Engagement Trend */}
        <div className="lg:col-span-8 bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
          <div className="flex justify-between items-center mb-10">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Engagement Dynamics</h2>
              <p className="text-sm text-slate-500">Weekly progression of active sessions vs productivity</p>
            </div>
            <div className="flex gap-2">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-100">
                    <div className="w-2 h-2 bg-brand-primary rounded-full"></div>
                    <span className="text-[10px] font-bold text-slate-600 uppercase">Tasks</span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-100">
                    <div className="w-2 h-2 bg-sky-500 rounded-full"></div>
                    <span className="text-[10px] font-bold text-slate-600 uppercase">Active</span>
                </div>
            </div>
          </div>
          
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
              <AreaChart data={userActivityData}>
                <defs>
                  <linearGradient id="colorActive" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorTasks" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a13395" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#a13395" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#64748b', fontSize: 11, fontWeight: 500}} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#64748b', fontSize: 11, fontWeight: 500}} 
                />
                <Tooltip 
                  contentStyle={{
                    borderRadius: '16px', 
                    border: '1px solid #f1f5f9', 
                    boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
                    padding: '12px'
                  }}
                  itemStyle={{fontSize: '12px', fontWeight: 'bold'}}
                />
                <Area 
                  type="monotone" 
                  dataKey="active" 
                  stroke="#0ea5e9" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorActive)" 
                />
                <Area 
                  type="monotone" 
                  dataKey="tasks" 
                  stroke="#a13395" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorTasks)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Task Distribution Pie */}
        <div className="lg:col-span-4 bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <div className="mb-10">
               <h2 className="text-xl font-bold text-slate-900 leading-tight">Task Distribution</h2>
               <p className="text-sm text-slate-500 mt-1">Lifecycle completion overview</p>
            </div>

            <div className="h-[250px] w-full relative">
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                    <PieChart>
                        <Pie
                            data={taskDistribution}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={85}
                            paddingAngle={8}
                            dataKey="value"
                        >
                            {taskDistribution.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} cornerRadius={10} />
                            ))}
                        </Pie>
                        <Tooltip />
                    </PieChart>
                </ResponsiveContainer>
                {/* Center Label */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-2xl font-bold text-slate-800">
                        {Math.round((stats.completedTasks / (stats.pendingTasks + stats.completedTasks || 1)) * 100)}%
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Efficiency</span>
                </div>
            </div>

            <div className="mt-8 space-y-3">
                {taskDistribution.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-100/50">
                        <div className="flex items-center gap-3">
                            <div className="w-2 h-2 rounded-full" style={{backgroundColor: item.color}}></div>
                            <span className="text-sm font-semibold text-slate-700">{item.name}</span>
                        </div>
                        <span className="text-sm font-bold text-slate-900">{item.value}</span>
                    </div>
                ))}
            </div>
        </div>
      </div>

      {/* Security Hub Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-slate-900 rounded-[32px] p-8 shadow-2xl relative overflow-hidden group">
              <div className="relative z-10 flex flex-col md:flex-row gap-8 items-center">
                  <div className="flex-1">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2.5 bg-amber-400/20 rounded-xl">
                            <ShieldAlert className="w-5 h-5 text-amber-400" />
                        </div>
                        <h2 className="text-xl font-bold text-white tracking-tight">Security Hardening</h2>
                      </div>
                      <p className="text-slate-400 text-sm leading-relaxed mb-6">
                        Monitor active authentication patterns and force termination of suspicious sessions across the enterprise architecture.
                      </p>
                      <div className="flex gap-4">
                        <button className="px-6 py-2.5 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-brand-primary/20">
                            Active Session Logic
                        </button>
                        <button className="px-6 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-all border border-white/10">
                            Audit Database
                        </button>
                      </div>
                  </div>
                  <div className="w-full md:w-64 space-y-3">
                     {[
                        { title: 'Intrusion Detection', status: 'Optimal', color: 'text-emerald-400' },
                        { title: 'API Gateway', status: 'Encrypted', color: 'text-sky-400' },
                        { title: 'Token Rotation', status: 'Active', color: 'text-indigo-400' }
                     ].map((s, i) => (
                        <div key={i} className="bg-white/5 border border-white/10 p-4 rounded-2xl flex justify-between items-center group-hover:bg-white/10 transition-colors">
                            <span className="text-[11px] font-bold text-slate-400 uppercase">{s.title}</span>
                            <span className={`text-[11px] font-bold ${s.color}`}>{s.status}</span>
                        </div>
                     ))}
                  </div>
              </div>
              <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/10 rounded-full blur-[80px]"></div>
          </div>

          <div className="bg-brand-primary rounded-[32px] p-8 shadow-2xl text-white flex flex-col justify-between">
              <div>
                <TrendingUp className="w-10 h-10 mb-4 opacity-50" />
                <h2 className="text-2xl font-bold mb-2">Growth Target</h2>
                <p className="text-brand-primary/10 text-sm opacity-80 leading-relaxed">
                    You have achieved 84% of your task throughput target for this quarter. 
                </p>
              </div>
              <div className="mt-8">
                  <div className="flex justify-between items-end mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Milestone Progress</span>
                    <span className="text-lg font-bold">84%</span>
                  </div>
                  <div className="w-full h-3 bg-white/20 rounded-full overflow-hidden border border-white/10">
                    <div className="w-[84%] h-full bg-white rounded-full shadow-[0_0_15px_rgba(255,255,255,0.4)]"></div>
                  </div>
              </div>
          </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
