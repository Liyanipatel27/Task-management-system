import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  getTasksAPI, getMeetingsAPI, getProjectsAPI, getUsersAPI, 
  updateTaskStatusAPI 
} from '../services/api';
import DashboardLayout from '../components/layout/DashboardLayout';
import Button from '../components/common/Button';
import StatusDropdown from '../components/common/StatusDropdown';
import UserAvatar from '../components/common/UserAvatar';
import { 
  Plus, BarChart3, Calendar, Users as UsersIcon, 
  Briefcase, CheckCircle2, Clock, ChevronRight,
  TrendingUp, MessageSquare, Bell, Video
} from 'lucide-react';

const Dashboard = () => {
  const [tasks, setTasks] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [projects, setProjects] = useState([]);
  const [systemUsers, setSystemUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const userStr = localStorage.getItem('user');
  let currentUser = null;
  if(userStr) {
     try { currentUser = JSON.parse(userStr); } catch(e){}
  }
  const isAdmin = currentUser?.role === 'Admin';

  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const promises = [getTasksAPI(), getMeetingsAPI()];
      if (isAdmin) {
        promises.push(getProjectsAPI(), getUsersAPI());
      }
      
      const [tasksData, meetingsData, projectsData, usersData] = await Promise.all(promises);
      setTasks(tasksData || []);
      setMeetings(meetingsData || []);
      if (isAdmin) {
        setProjects(projectsData || []);
        setSystemUsers(usersData || []);
      }
    } catch (err) {
      setError('Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  const handleTaskStatusChange = async (taskId, newStatus) => {
    try {
      await updateTaskStatusAPI(taskId, newStatus);
      fetchDashboardData();
    } catch (err) {
      alert('Failed to update task status.');
    }
  };

  // Stats calculation
  const stats = {
    totalTasks: tasks.length,
    completedTasks: tasks.filter(t => t.status === 'Completed').length,
    pendingTasks: tasks.filter(t => t.status === 'Pending' || t.status === 'In Progress').length,
    totalProjects: projects.length,
    totalUsers: systemUsers.length,
    totalMeetings: meetings.length,
    upcomingMeetings: meetings.filter(m => new Date(m.startTime) > new Date()).slice(0, 5)
  };

  if (loading) return <DashboardLayout><div className="p-16 text-center text-slate-400 animate-pulse text-sm">Loading your overview...</div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-8 pb-10">
        
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-slate-800 tracking-tight">System Overview</h1>
            <p className="text-slate-600 font-bold">Welcome back, <span className="text-brand-primary font-extrabold">{currentUser?.name}</span>. Here's what's happening today.</p>
          </div>
          <div className="flex items-center gap-3">
            <Button onClick={() => navigate('/tasks/new')} variant="outline" color="brand" className="rounded-xl shadow-sm bg-white">
              <Plus size={18} className="mr-1" /> New Task
            </Button>
            <Button onClick={() => navigate('/meetings/new')} variant="outline" color="brand" className="rounded-xl shadow-sm bg-white border-brand-primary/20">
              <Video size={18} className="mr-1" /> New Meeting
            </Button>
            {isAdmin && (
              <Button onClick={() => navigate('/projects/new')} color="brand" className="rounded-xl shadow-md shadow-brand-primary/20">
                <Briefcase size={18} className="mr-1" /> New Project
              </Button>
            )}
          </div>
        </div>

        {error && <div className="p-4 bg-red-50 text-red-600 rounded-2xl border border-red-100 text-sm font-bold flex items-center gap-2">
          <Bell size={18} /> {error}
        </div>}

        {/* Holistic KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
           <KpiCard icon={<BarChart3 />} label="Total Tasks" value={stats.totalTasks} subValue={`${stats.completedTasks} Completed`} color="blue" />
           <KpiCard icon={<Plus />} label="System Projects" value={stats.totalProjects} subValue="Active Portfolios" color="brand" />
           <KpiCard icon={<UsersIcon />} label="Members" value={stats.totalUsers} subValue="Active Personnel" color="emerald" />
           <KpiCard icon={<Calendar />} label="Meetings" value={stats.totalMeetings} subValue="This Week" color="amber" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Main Column: Projects & Tasks */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* Projects Overview (Admin Only) */}
            {isAdmin && projects.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    <Briefcase size={20} className="text-brand-primary" />
                    Projects Progress
                  </h2>
                  <Link to="/projects" className="text-xs font-bold text-brand-primary hover:underline">View All Projects</Link>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {projects.slice(0, 4).map(project => (
                    <div key={project.id} className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-brand-primary/30 transition-all shadow-sm group">
                      <div className="flex justify-between items-start mb-3">
                        <h3 className="font-bold text-slate-800 group-hover:text-brand-primary transition-colors truncate">{project.name}</h3>
                        <span className="text-[10px] font-black text-brand-primary uppercase px-2 py-0.5 bg-brand-primary/10 rounded-lg">{project.status}</span>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-[11px] font-black text-slate-500 uppercase tracking-tighter">
                          <span>Progress</span>
                          <span>{project.stats?.progress || 0}%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div 
                            className="bg-brand-primary h-full rounded-full transition-all duration-1000" 
                            style={{ width: `${project.stats?.progress || 0}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Recent Activity / Tasks */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Clock size={20} className="text-rose-600" />
                  Recent Active Tasks
                </h2>
                <Link to="/tasks" className="text-xs font-bold text-brand-primary hover:underline">Manage All Tasks</Link>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="divide-y divide-slate-100">
                  {tasks.length > 0 ? [...tasks].sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6).map(task => (
                    <div key={task.id} className="p-4 hover:bg-slate-50 transition-all flex items-center justify-between group">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${task.status === 'Completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                          {task.status === 'Completed' ? <CheckCircle2 size={20} /> : <TrendingUp size={20} />}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-800 truncate group-hover:text-brand-primary transition-colors">{task.title}</h4>
                          <div className="flex items-center gap-3 text-[11px] text-slate-500 font-black uppercase tracking-tight">
                            <span className="flex items-center gap-1"><Briefcase size={12} className="text-brand-primary" /> {task.project?.name || 'No Project'}</span>
                            <span className="flex items-center gap-1"><Clock size={12} className="text-rose-500" /> {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No date'}</span>
                          </div>
                        </div>
                      </div>
                      <Link to={`/tasks/${task.id}`} className="p-2 text-slate-300 hover:text-brand-primary transition-colors">
                        <ChevronRight size={20} />
                      </Link>
                    </div>
                  )) : (
                    <div className="p-10 text-center text-slate-400 text-sm italic font-medium">No tasks found in the system.</div>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Meetings & People */}
          <div className="lg:col-span-4 space-y-8">
            
            {/* Upcoming Meetings */}
            <section>
              <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Calendar size={20} className="text-brand-primary" />
                Upcoming Meetings
              </h2>
              <div className="space-y-3">
                {stats.upcomingMeetings.length > 0 ? stats.upcomingMeetings.map(meeting => (
                  <div key={meeting.id} className="bg-white p-4 rounded-2xl border border-slate-200 hover:shadow-md transition-all">
                    <div className="flex justify-between items-start mb-2">
                       <h4 className="font-bold text-slate-800 text-sm line-clamp-1">{meeting.topic}</h4>
                       <span className="p-1.5 bg-brand-primary/10 text-brand-primary rounded-lg"><Calendar size={14} /></span>
                    </div>
                    <div className="text-[11px] font-black text-slate-600 flex items-center gap-2 mb-3 uppercase tracking-tight">
                       <Clock size={12} className="text-rose-500 stroke-[3]" />
                       {new Date(meeting.startTime).toLocaleString('en-IN', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex -space-x-2">
                        {meeting.participants?.slice(0, 3).map(p => (
                          <UserAvatar key={p.id} user={p} size="xs" />
                        ))}
                        {meeting.participants?.length > 3 && (
                          <div className="w-6 h-6 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center text-[10px] font-bold text-slate-400">+{meeting.participants.length - 3}</div>
                        )}
                      </div>
                      <Link to={`/meetings/${meeting.id}`} className="text-xs font-black text-brand-primary uppercase tracking-wider">Join</Link>
                    </div>
                  </div>
                )) : (
                  <div className="p-8 text-center bg-white rounded-2xl border border-dashed border-slate-200 text-slate-400 text-sm font-medium">No scheduled meetings.</div>
                )}
                <Button onClick={() => navigate('/meetings/new')} variant="ghost" color="brand" className="w-full text-xs font-bold">Schedule New Meeting</Button>
              </div>
            </section>

            {/* Quick Actions / People (Admin Only) */}
            {isAdmin && systemUsers.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                  <UsersIcon size={20} className="text-emerald-600" />
                  Recent Team Members
                </h2>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-4">
                  {systemUsers.slice(0, 5).map(member => (
                    <div key={member.id} className="flex items-center justify-between">
                       <div className="flex items-center gap-3">
                          <UserAvatar user={member} size="sm" />
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-800 truncate">{member.name}</div>
                            <div className="text-[10px] text-slate-500 font-black uppercase tracking-[0.1em]">{member.role}</div>
                          </div>
                       </div>
                       <div className={`w-2 h-2 rounded-full ${member.status?.toLowerCase() === 'online' ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>
                    </div>
                  ))}
                  <Button onClick={() => navigate('/users')} variant="outline" size="sm" className="w-full rounded-xl text-xs font-bold">Manage Members</Button>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

const KpiCard = ({ icon, label, value, subValue, color }) => {
  const colorClasses = {
    blue: 'text-brand-primary bg-brand-primary/10 border-brand-primary/20',
    brand: 'text-brand-primary bg-brand-primary/5 border-brand-primary/20',
    emerald: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    amber: 'text-amber-600 bg-amber-50 border-amber-100',
  };

  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
      <div className={`absolute top-0 right-0 p-8 opacity-[0.03] group-hover:scale-125 transition-transform duration-500 ${colorClasses[color]}`}>
        {React.cloneElement(icon, { size: 80 })}
      </div>
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 border ${colorClasses[color]}`}>
        {React.cloneElement(icon, { size: 22 })}
      </div>
      <div className="space-y-1">
        <h3 className="text-4xl font-black text-slate-800 tracking-tighter">{value}</h3>
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">{label}</p>
      </div>
      <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
        <span className="text-[11px] font-black text-slate-600 uppercase tracking-widest">{subValue}</span>
        <TrendingUp size={14} className={colorClasses[color].split(' ')[0]} />
      </div>
    </div>
  );
};

export default Dashboard;
