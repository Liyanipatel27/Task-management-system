import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getUsersAPI, getProjectsAPI, createTaskAPI, getTaskByIdAPI, getTasksAPI, uploadTaskFileAPI } from '../services/api';
import DashboardLayout from '../components/layout/DashboardLayout';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import MultiSelect from '../components/common/MultiSelect';
import SearchableSelect from '../components/common/SearchableSelect';
import { Plus, Trash, Info, Users, Clock, AlertCircle, ArrowLeft, Paperclip } from 'lucide-react';

const TaskCreate = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const parentIdFromQuery = queryParams.get('parentId');

  const [formData, setFormData] = useState({
     title: '',
     description: '',
     status: 'Not Started',
     priority: 'Medium',
     startDate: '',
     dueDate: '',
     projectId: '',
     dependencyId: '',
     assigneeIds: [],
     followupIds: [],
     parentId: parentIdFromQuery || null
   });
  
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasksList, setTasksList] = useState([]);
  const [parentTask, setParentTask] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [usersData, projectsData, tasksData] = await Promise.all([
          getUsersAPI(),
          getProjectsAPI(),
          getTasksAPI()
        ]);
        setUsers(Array.isArray(usersData) ? usersData : []);
        setProjects(Array.isArray(projectsData) ? projectsData : []);
        setTasksList(Array.isArray(tasksData) ? tasksData : []);

        if (parentIdFromQuery) {
          const pTask = await getTaskByIdAPI(parentIdFromQuery);
          setParentTask(pTask);
          setFormData(prev => ({ 
            ...prev, 
            projectId: pTask.projectId || '',
            priority: pTask.priority || 'Medium',
            startDate: pTask.startDate || '',
            dueDate: pTask.dueDate || ''
          }));
        }
      } catch (err) {
        console.error('TaskCreate fetch error:', err);
        setError('Failed to load team members. Please make sure the backend server is running.');
      }
    };
    fetchData();
  }, [parentIdFromQuery]);

  const toggleUserSelection = (userIds, field) => {
    setFormData(prev => ({ ...prev, [field]: userIds }));
  };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.title) return setError('Task title is required.');
        if (!formData.dueDate) return setError('Due date is required.');
        if (formData.startDate && formData.dueDate && formData.dueDate < formData.startDate) {
            return setError('Due date cannot be earlier than start date.');
        }

    setLoading(true);
    try {
      const resp = await createTaskAPI(formData);
      
      // Upload file immediately if one was provided and task created successfully
      if (selectedFile && resp.task?.id) {
          try {
              const fileData = new FormData();
              fileData.append('file', selectedFile);
              await uploadTaskFileAPI(resp.task.id, fileData);
          } catch(uploadErr) {
              console.error('File bounded-upload failed:', uploadErr);
          }
      }

      setSuccessMsg('Task created successfully!');
      setTimeout(() => navigate(parentIdFromQuery ? `/tasks/${parentIdFromQuery}` : '/tasks'), 1500);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create task.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto mb-6">
        <button 
          onClick={() => navigate('/tasks')}
          className="flex items-center gap-2 px-3 py-1.5 text-slate-500 hover:text-brand-primary hover:bg-brand-primary/10 rounded-xl transition-all font-bold text-xs uppercase tracking-widest group"
        >
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          Back to Tasks
        </button>
      </div>

      <div className="max-w-3xl mx-auto space-y-6 pb-20">
        {/* Header */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200">
            <h2 className="text-2xl font-bold text-slate-800">
                {parentIdFromQuery ? 'Add Linked-Task' : 'Create New Task'}
            </h2>
            <p className="text-slate-600 font-medium text-sm mt-1">
                {parentIdFromQuery ? `Linked to: ${parentTask?.title || '...'}` : 'Fill in the details to create a new task'}
            </p>
            {parentTask && (
                <div className="mt-4 p-4 bg-brand-primary/10 rounded-xl border border-brand-primary/20 flex items-start gap-3">
                    <Info size={16} className="text-brand-primary mt-0.5 shrink-0" />
                    <div>
                        <span className="text-xs font-medium text-brand-primary block mb-0.5">Context</span>
                        <p className="text-sm text-brand-primary">{parentTask.description || 'No description provided.'}</p>
                    </div>
                </div>
            )}
        </div>

        {error && <div className="p-3 bg-red-50 text-red-600 rounded-xl border border-red-100 text-sm font-medium">{error}</div>}
        {successMsg && <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-100 text-sm font-medium">{successMsg}</div>}

        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Core Fields */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-5">
                <Input label="Task Title" name="title" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} placeholder="e.g., Design homepage layout" required />
                <div>
                    <label className="block text-sm font-black text-slate-800 mb-1.5 uppercase tracking-tight">Description</label>
                    <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} rows="4" className="w-full px-4 py-3 bg-slate-50/80 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary outline-none transition-colors text-sm placeholder:text-slate-400 font-bold text-slate-800" placeholder="Describe the task details..."></textarea>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                     <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1.5">Project</label>
                          <select value={formData.projectId} onChange={e => setFormData({...formData, projectId: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary cursor-pointer" disabled={!!parentIdFromQuery}>
                             <option value="">No Project</option>
                             {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                         </select>
                     </div>
                     <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
                          <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary cursor-pointer">
                             <option value="Not Started">Not Started</option>
                             <option value="Pending">Pending</option>
                             <option value="In Progress">In Progress</option>
                             <option value="On Hold">On Hold</option>
                             <option value="Completed">Completed</option>
                         </select>
                     </div>
                     <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1.5">Priority</label>
                          <select value={formData.priority} onChange={e => setFormData({...formData, priority: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary cursor-pointer">
                             <option value="Low">Low</option>
                             <option value="Medium">Medium</option>
                             <option value="High">High</option>
                         </select>
                     </div>
                      <div className="md:col-span-3">
                           <SearchableSelect 
                             label="Depends On"
                             placeholder="Search for a blocking task..."
                             options={tasksList}
                             value={formData.dependencyId}
                             onChange={id => setFormData({...formData, dependencyId: id})}
                             searchField="title"
                             color="amber"
                             renderOption={(task) => (
                               <div className="flex flex-col gap-1">
                                   <div className="flex items-center justify-between">
                                       <span className="font-bold text-slate-800 text-sm">{task.title}</span>
                                       <span className={`text-[10px] px-2 py-0.5 rounded-full font-black uppercase ${task.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                                           {task.status}
                                       </span>
                                   </div>
                                   <div className="flex items-center gap-3">
                                       <span className={`text-[10px] font-bold flex items-center gap-1 ${task.priority === 'High' ? 'text-rose-500' : task.priority === 'Medium' ? 'text-amber-500' : 'text-brand-primary'}`}>
                                           <AlertCircle size={10} /> {task.priority} Priority
                                       </span>
                                       {task.project?.name && (
                                           <span className="text-[10px] text-slate-400 font-medium">Project: {task.project.name}</span>
                                       )}
                                   </div>
                               </div>
                             )}
                             renderValue={(task) => (
                               <div className="flex items-center gap-2">
                                   <Clock size={14} className="text-amber-500" />
                                   <span className="font-bold text-amber-600 uppercase tracking-tight">{task.title}</span>
                               </div>
                             )}
                           />
                           <p className="text-[10px] text-slate-600 mt-1.5 ml-1 italic font-black uppercase tracking-tight">Select a task that must be considered before this one.</p>
                      </div>
                     <div className="md:col-span-1.5">
                          <label className="block text-sm font-medium text-slate-700 mb-1.5">Start Date</label>
                          <input type="date" value={formData.startDate} onChange={e => setFormData({...formData, startDate: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary cursor-pointer" />
                     </div>
                     <div className="md:col-span-1.5">
                          <label className="block text-sm font-medium text-slate-700 mb-1.5">Due Date</label>
                          <input 
                            type="date" 
                            min={formData.startDate}
                            value={formData.dueDate} 
                            onChange={e => setFormData({...formData, dueDate: e.target.value})} 
                            className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary cursor-pointer" 
                            required
                          />
                     </div>
                </div>
            </div>

            {/* Team Assignment */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-5">
                <h3 className="text-base font-semibold text-slate-800 flex items-center gap-2">
                    <Users size={18} className="text-brand-primary" />
                    Team Assignment
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <MultiSelect 
                        label="Assignees"
                        placeholder="Select primary team"
                        options={users}
                        selectedIds={formData.assigneeIds}
                        onChange={(ids) => toggleUserSelection(ids, 'assigneeIds')}
                        color="indigo"
                    />

                    <MultiSelect 
                        label="Follow-up Team"
                        placeholder="Select follow-up members"
                        options={users}
                        selectedIds={formData.followupIds}
                        onChange={(ids) => toggleUserSelection(ids, 'followupIds')}
                        color="amber"
                    />
                </div>
            </div>

            {/* Asset Attachment */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200">
                <h3 className="text-base font-semibold text-slate-800 flex items-center gap-2 mb-4">
                    <Paperclip size={18} className="text-brand-primary" />
                    Reference Material
                </h3>
                <input 
                    type="file" 
                    onChange={e => {
                        if(e.target.files && e.target.files[0]) {
                            setSelectedFile(e.target.files[0]);
                        }
                    }}
                    className="block w-full text-sm text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-brand-primary/10 file:text-brand-primary hover:file:bg-brand-primary/20 transition-all cursor-pointer border-2 border-dashed border-slate-200 rounded-2xl p-4 bg-slate-50/50"
                />
            </div>

            {/* Action Buttons */}
            <div className="bg-transparent border-t-0 p-0 rounded-none">
                <div className="pt-2">
                    <Button type="submit" disabled={loading} className="w-full py-3 font-semibold shadow-lg shadow-brand-primary/20">
                        {loading ? 'Creating...' : parentIdFromQuery ? 'Create Linked-Task' : 'Create Task'}
                    </Button>
                </div>
            </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default TaskCreate;
