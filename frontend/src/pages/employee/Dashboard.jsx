import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getEmployeeStatsAPI, getEmployeeTasksAPI, updateEmployeeTaskStatusAPI } from '../../services/api';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Button from '../../components/common/Button';
import StatusDropdown from '../../components/common/StatusDropdown';

const EmployeeDashboard = () => {
  const [stats, setStats] = useState(null);
  const [recentTasks, setRecentTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [statsData, tasksData] = await Promise.all([
          getEmployeeStatsAPI(),
          getEmployeeTasksAPI() // We'll just take top 5 recent tasks
        ]);
        setStats(statsData);
        setRecentTasks(tasksData.slice(0, 5));
      } catch (err) {
        setError('Failed to load employee dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  const handleTaskStatusChange = async (taskId, newStatus) => {
    try {
      await updateEmployeeTaskStatusAPI(taskId, newStatus);
      const tasksData = await getEmployeeTasksAPI();
      setRecentTasks(tasksData.slice(0, 5));
      const statsData = await getEmployeeStatsAPI();
      setStats(statsData);
    } catch (err) {
      alert('Failed to update task status.');
    }
  };

  const kpiCards = [
    { label: 'Total Assigned', value: stats?.totalTasks || 0, color: 'border-l-brand-primary' },
    { label: 'Completed', value: stats?.completedTasks || 0, color: 'border-l-emerald-500' },
    { label: 'Pending', value: stats?.pendingTasks || 0, color: 'border-l-amber-500' },
    { label: 'Time Logged (hrs)', value: stats?.totalTimeHours || 0, color: 'border-l-brand-primary' },
  ];

  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 leading-tight">My Workspace</h2>
          <p className="text-slate-500 text-sm mt-1">Overview of your productivity and assigned tasks</p>
        </div>
        <Button onClick={() => navigate('/tasks/new')} color="indigo" className="shrink-0">
          + New Task
        </Button>
      </div>

      {error && <div className="mb-6 p-3 bg-red-50 text-red-600 rounded-xl text-sm font-medium border border-red-100">{error}</div>}

      {loading ? (
        <div className="p-16 text-center text-slate-400 animate-pulse text-sm">Loading workspace...</div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {kpiCards.map(card => (
              <div key={card.label} className={`bg-white p-5 rounded-xl border border-slate-200 ${card.color} border-l-4 hover:shadow-sm transition-shadow`}>
                <div className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1.5">{card.label}</div>
                <div className="text-3xl font-bold text-slate-800">{card.value}</div>
              </div>
            ))}
          </div>

          <div className="mb-6 flex justify-between items-center">
             <h3 className="text-lg font-bold text-slate-800">Recent Assignments</h3>
             <Button variant="outline" color="indigo" onClick={() => navigate('/tasks')} className="text-xs">View All Tasks</Button>
          </div>

          {/* Recent Task List */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
             {recentTasks.length === 0 ? (
               <div className="p-12 text-center">
                  <h3 className="text-base font-semibold text-slate-700">No tasks assigned</h3>
                  <p className="text-slate-500 text-sm mt-1">You are all caught up!</p>
               </div>
             ) : (
               <div className="divide-y divide-slate-100">
                 {recentTasks.map(task => (
                   <div key={task.id} className="px-5 py-4 hover:bg-slate-50/60 transition-colors flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                     <div className="flex-1 min-w-0">
                       <h4 className="font-semibold text-slate-800 flex items-center gap-2 mb-1">
                         {task.title}
                         <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase border 
                           ${task.priority === 'High' ? 'bg-red-50 text-red-600 border-red-200' : task.priority === 'Medium' ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-brand-primary/10 text-brand-primary border-brand-primary/30'}`}>
                           {task.priority}
                         </span>
                       </h4>
                       <div className="text-sm text-slate-500 flex items-center gap-4">
                          <StatusDropdown 
                             value={task.status} 
                             onChange={(newStatus) => handleTaskStatusChange(task.id, newStatus)}
                             size="xs"
                           />
                          {task.dueDate && (
                             <span className="flex items-center gap-1.5 text-slate-400">
                                Due: {new Date(task.dueDate).toLocaleDateString()}
                             </span>
                          )}
                       </div>
                     </div>
                     <Button variant="outline" color="gray" onClick={() => navigate(`/tasks/${task.id}`)} className="text-xs px-4 py-2 shrink-0">Work on Task</Button>
                   </div>
                 ))}
               </div>
             )}
          </div>
        </>
      )}
    </DashboardLayout>
  );
};
export default EmployeeDashboard;
