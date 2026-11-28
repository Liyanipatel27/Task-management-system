import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Play, 
  Square, 
  Calendar as CalendarIcon,
  MessageSquare,
  FileText,
  TrendingUp
} from 'lucide-react';

const EmployeeDashboard = () => {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    totalTimeHours: "0.00"
  });
  const [activeTimer, setActiveTimer] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      const [tasksRes, statsRes] = await Promise.all([
        axios.get('http://localhost:5000/api/employee/tasks', config),
        axios.get('http://localhost:5000/api/employee/stats', config)
      ]);

      setTasks(tasksRes.data);
      setStats(statsRes.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setLoading(false);
    }
  };

  const handleStartTimer = async (taskId) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`http://localhost:5000/api/employee/tasks/${taskId}/timer/start`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setActiveTimer({ taskId, startTime: new Date() });
      alert('Timer started!');
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to start timer');
    }
  };

  const handleStopTimer = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(`http://localhost:5000/api/employee/tasks/timer/stop`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setActiveTimer(null);
      fetchDashboardData();
      alert('Timer stopped and logged!');
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to stop timer');
    }
  };

  if (loading) return <div className="flex items-center justify-center h-full">Loading...</div>;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Employee Dashboard</h1>
        <p className="text-slate-500">Overview of your tasks, projects and productivity.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Total Tasks" 
          value={stats.totalTasks} 
          icon={<FileText className="w-5 h-5 text-brand-primary" />} 
          color="bg-brand-primary/10"
        />
        <StatCard 
          title="Completed" 
          value={stats.completedTasks} 
          icon={<CheckCircle2 className="w-5 h-5 text-emerald-500" />} 
          color="bg-emerald-50"
        />
        <StatCard 
          title="Pending" 
          value={stats.pendingTasks} 
          icon={<Clock className="w-5 h-5 text-amber-500" />} 
          color="bg-amber-50"
        />
        <StatCard 
          title="Hours Logged" 
          value={`${stats.totalTimeHours}h`} 
          icon={<TrendingUp className="w-5 h-5 text-brand-primary" />} 
          color="bg-brand-primary/10"
        />
      </div>

      {/* Active Timer Strip (if any) */}
      {activeTimer && (
        <div className="bg-brand-primary text-white p-4 rounded-xl flex items-center justify-between shadow-lg shadow-brand-primary/30">
          <div className="flex items-center gap-3">
            <div className="animate-pulse bg-white/20 p-2 rounded-full">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-brand-primary/20 font-medium">Active Session</p>
              <p className="font-semibold text-lg">Focusing on Task #{activeTimer.taskId}</p>
            </div>
          </div>
          <button 
            onClick={handleStopTimer}
            className="bg-white text-brand-primary px-4 py-2 rounded-lg font-bold hover:bg-brand-primary/10 transition-colors flex items-center gap-2"
          >
            <Square className="w-4 h-4 fill-current" /> Stop Tracking
          </button>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tasks List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-800">Assigned Tasks ({tasks.length})</h2>
            <div className="flex gap-2">
                {/* Add filters here if needed */}
            </div>
          </div>
          
          <div className="space-y-3">
            {tasks.length > 0 ? tasks.map(task => (
              <TaskItem 
                key={task.id} 
                task={task} 
                onStartTimer={() => handleStartTimer(task.id)}
                isActive={activeTimer?.taskId === task.id}
              />
            )) : (
              <div className="bg-white border border-slate-200 border-dashed rounded-xl p-8 text-center text-slate-400">
                No tasks assigned to you.
              </div>
            )}
          </div>
        </div>

        {/* Sidebar info */}
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
               <CalendarIcon className="w-4 h-4 text-brand-primary" />
               Upcoming Deadlines
            </h3>
            <div className="space-y-3">
               {tasks.filter(t => t.dueDate && t.status !== 'Completed').slice(0, 3).map(t => (
                 <div key={t.id} className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-lg transition-colors">
                    <span className="text-sm font-medium text-slate-700 truncate max-w-[120px]">{t.title}</span>
                    <span className="text-xs font-bold text-red-500 bg-red-50 px-2 py-0.5 rounded-full">{t.dueDate}</span>
                 </div>
               ))}
               {tasks.filter(t => t.dueDate && t.status !== 'Completed').length === 0 && (
                 <p className="text-xs text-slate-400 text-center py-2">No upcoming deadlines.</p>
               )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon, color }) => (
  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
    <div className={`p-3 rounded-xl ${color}`}>
      {icon}
    </div>
    <div>
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
    </div>
  </div>
);

const TaskItem = ({ task, onStartTimer, isActive }) => {
  const getStatusColor = (status) => {
    switch (status) {
      case 'Completed': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'In Progress': return 'bg-brand-primary/20 text-brand-primary border-brand-primary/30';
      case 'On Hold': return 'bg-amber-100 text-amber-700 border-amber-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className={`bg-white p-4 rounded-xl border ${isActive ? 'border-brand-primary ring-2 ring-brand-primary/10' : 'border-slate-200'} shadow-sm hover:shadow-md transition-all`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStatusColor(task.status)} uppercase tracking-wider`}>
              {task.status}
            </span>
            <span className="text-xs text-slate-400 font-medium">#{task.id}</span>
          </div>
          <h4 className="font-semibold text-slate-800 leading-snug">{task.title}</h4>
          <p className="text-sm text-slate-500 mt-1 line-clamp-1">{task.description}</p>
          
          <div className="flex items-center gap-4 mt-3">
             <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                <CalendarIcon className="w-3.5 h-3.5" />
                {task.dueDate || 'No date'}
             </div>
             <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                <MessageSquare className="w-3.5 h-3.5" />
                0 Comments
             </div>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          {task.status !== 'Completed' && !isActive && (
            <button 
              onClick={onStartTimer}
              className="p-2 bg-brand-primary/10 text-brand-primary rounded-lg hover:bg-brand-primary hover:text-white transition-all group"
              title="Start Timer"
            >
              <Play className="w-4 h-4 fill-current group-hover:fill-white" />
            </button>
          )}
          {isActive && (
            <div className="flex h-8 w-8 items-center justify-center">
               <div className="animate-ping absolute h-4 w-4 rounded-full bg-indigo-400 opacity-75"></div>
               <div className="relative h-2 w-2 rounded-full bg-brand-primary"></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;
