import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getEmployeeTasksAPI, updateEmployeeTaskStatusAPI } from '../../services/api';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Button from '../../components/common/Button';
import StatusDropdown from '../../components/common/StatusDropdown';

const EmployeeTaskList = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [filterStatus, setFilterStatus] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchTasks();
  }, [filterStatus]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filterStatus) params.status = filterStatus;
      const data = await getEmployeeTasksAPI(params);
      setTasks(data);
    } catch (err) {
      setError('Failed to load assignments.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await updateEmployeeTaskStatusAPI(taskId, newStatus);
      fetchTasks();
    } catch (err) {
      alert('Failed to update task status.');
    }
  };

  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 leading-tight">My Assignments</h2>
          <p className="text-slate-500 text-sm mt-1">Manage and execute your tasks</p>
        </div>
        <Button onClick={() => navigate('/tasks/new')} color="brand" className="shrink-0 shadow-lg shadow-brand-primary/20">
          + New Task
        </Button>
      </div>

      {error && <div className="mb-6 p-3 bg-red-50 text-red-600 rounded-xl text-sm border border-red-100">{error}</div>}

      <div className="bg-white p-4 rounded-xl border border-slate-200 mb-6 flex items-center gap-4">
         <span className="text-sm font-semibold text-slate-600">Filter Status:</span>
         <div className="flex gap-2">
            {['', 'Pending', 'In Progress', 'Completed'].map(statusOption => (
              <button 
                 key={statusOption}
                 onClick={() => setFilterStatus(statusOption)}
                 className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${filterStatus === statusOption ? 'bg-brand-primary text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                 {statusOption || 'All'}
              </button>
            ))}
         </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
         {loading ? (
             <div className="p-12 text-center text-slate-400 text-sm animate-pulse">Loading tasks...</div>
         ) : tasks.length === 0 ? (
           <div className="p-12 text-center">
              <h3 className="text-base font-semibold text-slate-700">No tasks found</h3>
              <p className="text-slate-500 text-sm mt-1">Try adjusting your filters or enjoy your free time!</p>
           </div>
         ) : (
           <div className="divide-y divide-slate-100">
             {tasks.map(task => (
               <div key={task.id} className="p-5 hover:bg-slate-50/60 transition-colors flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                 <div className="flex-1 min-w-0">
                   <div className="flex items-center gap-3 mb-1">
                      <h4 className="font-semibold text-slate-800">{task.title}</h4>
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase border 
                        ${task.priority === 'High' ? 'bg-red-50 text-red-600 border-red-200' : task.priority === 'Medium' ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-brand-primary/10 text-brand-primary border-brand-primary/30'}`}>
                        {task.priority}
                      </span>
                   </div>
                   {task.project && (
                     <p className="text-xs text-brand-primary font-medium mb-3 border border-brand-primary/20 bg-brand-primary/10 inline-block px-2 py-0.5 rounded">
                       Project: {task.project.title}
                     </p>
                   )}
                   <div className="text-sm text-slate-500 flex items-center gap-6">
                      <div className="flex items-center gap-2">
                         <span className="font-medium">Status:</span>
                         <StatusDropdown 
                            value={task.status} 
                            onChange={(newStatus) => handleStatusChange(task.id, newStatus)}
                            size="xs"
                          />
                      </div>
                      {task.dueDate && (
                         <div className="flex items-center gap-2">
                             <span className="font-medium">Due Date:</span>
                             {new Date(task.dueDate).toLocaleDateString()}
                         </div>
                      )}
                      {task.creator && (
                         <div className="flex items-center gap-2">
                             <span className="font-medium">Assigned by:</span>
                             {task.creator.name}
                         </div>
                      )}
                   </div>
                 </div>
                 <div className="flex gap-3">
                    <Button variant="outline" color="brand" onClick={() => navigate(`/tasks/${task.id}`)} className="text-sm px-4 py-2">Execute Task</Button>
                 </div>
               </div>
             ))}
           </div>
         )}
      </div>
    </DashboardLayout>
  );
};
export default EmployeeTaskList;
