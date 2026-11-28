import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTasksAPI, updateTaskStatusAPI, deleteTaskAPI, getProjectsAPI, getUsersAPI } from '../services/api';
import DashboardLayout from '../components/layout/DashboardLayout';
import Button from '../components/common/Button';
import SearchableSelect from '../components/common/SearchableSelect';
import { 
  ChevronDown, 
  ChevronRight, 
  Layers, 
  Target, 
  Calendar, 
  ArrowRight, 
  Search, 
  ChevronLeft,
  Edit2,
  Trash2,
  AlertCircle,
  MoreVertical,
  Download,
  Link as LinkIcon
} from 'lucide-react';

import EmployeeTaskList from './employee/TaskList';
import { Check } from 'lucide-react';

const TaskList = () => {
  const userStr = localStorage.getItem('user');
  let role = '';
  if(userStr) {
     try { role = JSON.parse(userStr).role; } catch(e){}
  }

  // if (role === 'Employee') {
  //   return <EmployeeTaskList />;
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const navigate = useNavigate();

  const fetchTasks = async () => {
    try {
      const data = await getTasksAPI();
      setTasks(data);
    } catch (err) {
      setError('Failed to load tasks. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    fetchTasks();
    const fetchMetadata = async () => {
        try {
            const [projectsData, usersData] = await Promise.all([
                getProjectsAPI(),
                getUsersAPI()
            ]);
            setProjects(projectsData || []);
            setUsers(usersData || []);
        } catch (e) {
            console.error('Failed to load metadata:', e);
        }
    };
    fetchMetadata();
  }, []);

  const handleStatusChange = async (taskId, newStatus) => {
    const previousTasks = [...tasks];
    try {
      setError('');
      setTasks(prevTasks => prevTasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
      await updateTaskStatusAPI(taskId, newStatus);
    } catch (err) {
      const serverError = err.response?.data?.error || err.message || 'Operation failed';
      setError(`Status update failed: ${serverError}`);
      setTasks(previousTasks);
    }
  };

  const handleHeaderSort = (field) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  const handleDeleteTask = async (taskId) => {
      if (!window.confirm('Are you sure you want to delete this task?')) return;
      try {
          await deleteTaskAPI(taskId);
          setTasks(tasks.filter(t => t.id !== taskId));
      } catch (err) {
          alert(err.response?.data?.error || 'Failed to delete task.');
      }
  };

  const formatCSVCell = (val) => {
    if (val === null || val === undefined) return '""';
    let stringVal = String(val);
    stringVal = stringVal.replace(/\r?\n|\r/g, ' ');
    stringVal = stringVal.replace(/"/g, '""');
    return `"${stringVal}"`;
  };

  const handleExportCSV = () => {
    const filtered = tasks.filter(t => {
        const matchesSearch = t.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                             t.description?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesPriority = !priorityFilter || t.priority === priorityFilter;
        const matchesProject = !projectFilter || t.projectId === parseInt(projectFilter);
        const matchesAssignee = !assigneeFilter || t.assignees?.some(a => a.id === parseInt(assigneeFilter));
        return matchesSearch && matchesPriority && matchesProject && matchesAssignee;
    });

    const headers = ['ID', 'Title', 'Description', 'Status', 'Priority', 'Project', 'Due Date', 'Progress'];
    const rows = filtered.map(t => [
        t.id,
        t.title,
        t.description || 'No description',
        t.status,
        t.priority,
        t.Project?.name || t.projectId || 'N/A',
        t.dueDate ? new Date(t.dueDate).toLocaleDateString() : 'No Date',
        t.checklist ? `${t.checklist.filter(c => c.completed).length}/${t.checklist.length}` : '0/0'
    ]);

    const csvContent = '\uFEFF' + [
        headers.map(formatCSVCell).join(','), 
        ...rows.map(r => r.map(formatCSVCell).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `tasks_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderTaskRow = (task) => {
    return (
      <React.Fragment key={task.id}>
        <div className="group flex items-center px-5 py-4 border-b border-slate-100 transition-all hover:bg-slate-50/80 bg-white">
          {/* Icon */}
          <div className="flex items-center gap-1.5">
            <div className="w-8 h-8 rounded-lg bg-brand-primary/10 flex items-center justify-center text-brand-primary group-hover:bg-brand-primary group-hover:text-white transition-all">
                <Target size={16} />
            </div>
          </div>

          <div className="flex-grow flex flex-col min-w-0 px-4">
            <div className="flex items-center gap-2">
                <span className="font-bold text-slate-800 text-sm truncate">
                    {task.title}
                </span>
                {task.dependencyId && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-amber-50 text-amber-600 border border-amber-100 rounded-md text-[9px] font-black uppercase tracking-tighter" title="Has dependencies">
                        <LinkIcon size={9} /> Blocked
                    </span>
                )}
            </div>
            {task.description && (
                <p className="text-xs text-slate-500 truncate mt-0.5 font-medium">{task.description}</p>
            )}
            <div className="mt-1 flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-slate-400">
                <span>Created By:</span> <span className="text-brand-primary/80">{task.creator?.name || 'System'}</span>
            </div>
          </div>

          {/* Meta */}
          <div className="hidden lg:flex items-center gap-6 px-4 border-x border-slate-50 mx-2">
               <div className="w-28">
                 <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border flex items-center gap-1 w-fit
                     ${task.priority === 'High' ? 'bg-red-50 text-red-600 border-red-200' : task.priority === 'Medium' ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-brand-primary/10 text-brand-primary border-brand-primary/30'}`}>
                     <div className={`w-1 h-1 rounded-full ${task.priority === 'High' ? 'bg-red-500' : task.priority === 'Medium' ? 'bg-amber-500' : 'bg-brand-primary'}`}></div>
                     {task.priority}
                 </span>
               </div>

                <div className="flex -space-x-2 w-28">
                     {task.assignees?.slice(0, 3).map(a => (
                         <div key={a.id} className="w-7 h-7 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center text-[10px] font-bold text-slate-600 uppercase" title={a.name}>
                             {a.name.charAt(0)}
                         </div>
                     ))}
                     {task.assignees?.length > 3 && (
                         <div className="w-7 h-7 rounded-full bg-slate-50 border-2 border-white flex items-center justify-center text-[10px] font-bold text-slate-400">
                             +{task.assignees.length - 3}
                         </div>
                     )}
                     {(!task.assignees || task.assignees.length === 0) && <span className="text-xs text-slate-400">—</span>}
                </div>

                <div className="w-28 flex items-center gap-2">
                    {task.checklist && task.checklist.length > 0 && (
                        <div className="flex items-center gap-1.5 px-2 py-0.5 bg-slate-50 border border-slate-100 rounded-md text-[10px] font-black text-slate-500" title="Checklist Progress">
                            <Check size={10} className="text-emerald-500" />
                            {task.checklist.filter(c => c.completed).length}/{task.checklist.length}
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-2 text-slate-600 text-xs w-32 font-bold">
                  <Calendar size={13} className="text-slate-400" />
                  {task.dueDate ? new Date(task.dueDate).toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: '2-digit'}) : 'No Deadline'}
               </div>
          </div>

          {/* Status & Action */}
          <div className="flex items-center gap-4 ml-auto shrink-0">
            <select 
               value={task.status}
               onChange={(e) => handleStatusChange(task.id, e.target.value)}
               className={`text-[11px] rounded-lg font-black uppercase tracking-wider outline-none transition-all border px-3 py-1.5 cursor-pointer shadow-sm
                 ${task.status === 'Completed' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' 
                 : task.status === 'In Progress' ? 'bg-brand-primary/5 text-brand-primary border-brand-primary/20'
                 : task.status === 'Pending' ? 'bg-amber-50 text-amber-600 border-amber-200'
                 : task.status === 'Approved' ? 'bg-green-50 text-green-600 border-green-200'
                 : task.status === 'On Hold' ? 'bg-orange-50 text-orange-600 border-orange-200'
                 : 'bg-white border-slate-200 text-slate-400'}
               `}
             >
               <option value="Not Started">Not Started</option>
               <option value="Pending">Pending</option>
               <option value="Approved">Approved</option>
               <option value="In Progress">In Progress</option>
               <option value="On Hold">On Hold</option>
               <option value="Completed">Completed</option>
             </select>

            <div className="flex items-center gap-1">
                <button 
                    onClick={() => navigate(`/tasks/${task.id}?edit=true`)}
                    className="p-2 text-slate-400 hover:text-brand-primary hover:bg-brand-primary/5 rounded-lg transition-all"
                    title="Edit Task"
                >
                    <Edit2 size={15} />
                </button>
                <button 
                    onClick={() => handleDeleteTask(task.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                    title="Delete Task"
                >
                    <Trash2 size={15} />
                </button>
                <button 
                    onClick={() => navigate(`/tasks/${task.id}`)}
                    className="p-2 text-slate-500 hover:text-brand-primary hover:bg-brand-primary/5 rounded-lg transition-all"
                    title="View Details"
                >
                    <ArrowRight size={16} />
                </button>
            </div>
          </div>
        </div>
      </React.Fragment>
    );
  };

  return (
    <DashboardLayout>
      <div className="mb-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Tasks</h2>
            <p className="text-slate-500 font-medium text-sm mt-1">Manage and track your project tasks efficiently</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
             <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input 
                  type="text"
                  placeholder="Search tasks, descriptions..."
                  value={searchTerm}
                  onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all font-medium h-[44px] shadow-sm"
                />
              </div>
              <Button onClick={() => navigate('/tasks/new')} color="brand" className="h-[44px] px-6 rounded-xl font-black uppercase text-[10px] tracking-widest shrink-0">
                  + New Task
              </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
          <div className="w-40">
            <select 
                value={priorityFilter} 
                onChange={(e) => { setPriorityFilter(e.target.value); setCurrentPage(1); }}
                className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary cursor-pointer shadow-sm h-[44px]"
            >
                <option value="">All Priorities</option>
                <option value="High">High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
            </select>
          </div>

          <div className="w-56">
            <SearchableSelect 
                placeholder="All Projects"
                options={projects}
                value={projectFilter}
                onChange={(val) => { setProjectFilter(val); setCurrentPage(1); }}
                searchField="name"
            />
          </div>

          {(role === 'Admin' || role === 'Manager') && (
            <div className="w-56">
                <SearchableSelect 
                    placeholder="All Owners"
                    options={users}
                    value={assigneeFilter}
                    onChange={(val) => { setAssigneeFilter(val); setCurrentPage(1); }}
                    searchField="name"
                />
            </div>
          )}

          <div className="ml-auto flex items-center gap-3">
              <button 
                  onClick={handleExportCSV}
                  className="h-[44px] px-5 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all border border-slate-200 bg-white shadow-sm flex items-center gap-2 text-[10px] font-black uppercase tracking-widest"
                  title="Export to CSV"
              >
                  <Download size={16} />
                  <span>Export CSV</span>
              </button>
          </div>
        </div>
      </div>

      {error && <div className="mb-6 p-3 bg-red-50 text-red-600 rounded-xl border border-red-100 text-sm font-medium">{error}</div>}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {loading ? (
            <div className="p-16 text-center text-slate-400 animate-pulse text-sm">Loading tasks...</div>
        ) : (() => {
            const filtered = tasks.filter(t => {
                const matchesSearch = t.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                                     t.description?.toLowerCase().includes(searchTerm.toLowerCase());
                const matchesPriority = !priorityFilter || t.priority === priorityFilter;
                const matchesProject = !projectFilter || t.projectId === parseInt(projectFilter);
                const matchesAssignee = !assigneeFilter || t.assignees?.some(a => a.id === parseInt(assigneeFilter));
                return matchesSearch && matchesPriority && matchesProject && matchesAssignee;
            });

            // Sorting logic
            const sorted = [...filtered].sort((a, b) => {
                let valA, valB;
                
                if (sortBy === 'priority') {
                    const weights = { High: 3, Medium: 2, Low: 1 };
                    valA = weights[a.priority] || 0;
                    valB = weights[b.priority] || 0;
                } else if (sortBy === 'dueDate') {
                    valA = a.dueDate ? new Date(a.dueDate).getTime() : 0;
                    valB = b.dueDate ? new Date(b.dueDate).getTime() : 0;
                } else if (sortBy === 'status') {
                    valA = a.status;
                    valB = b.status;
                } else if (sortBy === 'title') {
                    valA = a.title.toLowerCase();
                    valB = b.title.toLowerCase();
                } else {
                    valA = new Date(a.createdAt).getTime();
                    valB = new Date(b.createdAt).getTime();
                }

                if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
                if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
                return 0;
            });

            const totalPages = Math.ceil(sorted.length / itemsPerPage);
            const startIndex = (currentPage - 1) * itemsPerPage;
            const paginated = sorted.slice(startIndex, startIndex + itemsPerPage);

            if (sorted.length === 0) {
                return (
                    <div className="p-16 text-center text-slate-400 font-medium">
                        No tasks found matching your search.
                    </div>
                );
            }

            return (
                <div className="flex flex-col">
                    {/* Interactive Header Row */}
                    <div className="hidden md:flex items-center px-5 py-3 bg-slate-50/80 border-b border-slate-100 backdrop-blur-sm sticky top-0 z-10">
                        {/* Icon placeholder */}
                        <div className="w-8 shrink-0"></div>
                        
                        {/* Title Column */}
                        <div 
                            className="flex-grow px-4 text-[10px] font-black text-slate-500 uppercase tracking-widest cursor-pointer hover:text-brand-primary transition-colors flex items-center gap-1 group"
                            onClick={() => handleHeaderSort('title')}
                        >
                            Task Title
                            <span className={`transition-all ${sortBy === 'title' ? 'opacity-100' : 'opacity-0 group-hover:opacity-50'}`}>
                                {sortBy === 'title' ? (sortOrder === 'asc' ? '↑' : '↓') : '↕'}
                            </span>
                        </div>

                        {/* Meta Columns */}
                        <div className="hidden lg:flex items-center gap-6 px-4 mx-2">
                             <div 
                                className="w-28 text-[10px] font-black text-slate-500 uppercase tracking-widest cursor-pointer hover:text-brand-primary transition-colors flex items-center gap-1 group"
                                onClick={() => handleHeaderSort('priority')}
                             >
                                 Priority
                                 <span className={`transition-all ${sortBy === 'priority' ? 'opacity-100' : 'opacity-0 group-hover:opacity-50'}`}>
                                     {sortBy === 'priority' ? (sortOrder === 'asc' ? '↑' : '↓') : '↕'}
                                 </span>
                             </div>
                             <div className="w-28 text-[10px] font-black text-slate-500 uppercase tracking-widest">Team</div>
                             <div className="w-28 text-[10px] font-black text-slate-500 uppercase tracking-widest">Progress</div>
                             <div 
                                className="w-32 text-[10px] font-black text-slate-500 uppercase tracking-widest cursor-pointer hover:text-brand-primary transition-colors flex items-center gap-1 group"
                                onClick={() => handleHeaderSort('dueDate')}
                             >
                                 Due Date
                                 <span className={`transition-all ${sortBy === 'dueDate' ? 'opacity-100' : 'opacity-0 group-hover:opacity-50'}`}>
                                     {sortBy === 'dueDate' ? (sortOrder === 'asc' ? '↑' : '↓') : '↕'}
                                 </span>
                             </div>
                        </div>

                        {/* Status Column */}
                        <div 
                            className="w-[120px] text-[10px] font-black text-slate-500 uppercase tracking-widest cursor-pointer hover:text-brand-primary transition-colors flex items-center justify-end gap-1 group pr-2"
                            onClick={() => handleHeaderSort('status')}
                        >
                            Status
                            <span className={`transition-all ${sortBy === 'status' ? 'opacity-100' : 'opacity-0 group-hover:opacity-50'}`}>
                                {sortBy === 'status' ? (sortOrder === 'asc' ? '↑' : '↓') : '↕'}
                            </span>
                        </div>
                        
                        {/* Actions Placeholder */}
                        <div className="w-[88px] shrink-0"></div>
                    </div>

                    <div className="divide-y divide-slate-100">
                        {paginated.map(task => renderTaskRow(task))}
                        
                        {/* Pagination Controls */}
                        {(totalPages > 1 || itemsPerPage !== 10) && (
                            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 p-5 bg-slate-50/50 border-t border-slate-100">
                                <div className="flex items-center gap-3">
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Show</span>
                                    <select 
                                        value={itemsPerPage} 
                                        onChange={(e) => { setItemsPerPage(parseInt(e.target.value)); setCurrentPage(1); }}
                                        className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-black text-slate-700 outline-none cursor-pointer shadow-sm"
                                    >
                                        <option value={5}>5</option>
                                        <option value={10}>10</option>
                                        <option value={20}>20</option>
                                        <option value={50}>50</option>
                                    </select>
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">per page</span>
                                </div>

                                {totalPages > 1 && (
                                    <div className="flex items-center gap-2">
                                        <button 
                                            disabled={currentPage === 1}
                                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-brand-primary hover:border-brand-primary/20 shadow-sm disabled:opacity-30 transition-all active:scale-90"
                                        >
                                            <ChevronLeft size={16} />
                                        </button>
                                        <div className="flex items-center gap-1.5 mx-2">
                                            {[...Array(totalPages)].map((_, i) => (
                                                <button 
                                                    key={i}
                                                    onClick={() => setCurrentPage(i + 1)}
                                                    className={`w-9 h-9 rounded-xl font-black text-xs transition-all ${currentPage === i + 1 ? 'bg-brand-primary text-white shadow-xl shadow-brand-primary/30 ring-2 ring-brand-primary/20' : 'bg-white text-slate-600 border border-slate-200 hover:border-brand-primary/20'}`}
                                                >
                                                    {i + 1}
                                                </button>
                                            ))}
                                        </div>
                                        <button 
                                            disabled={currentPage === totalPages}
                                            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-brand-primary hover:border-brand-primary/20 shadow-sm disabled:opacity-30 transition-all active:scale-90"
                                        >
                                            <ChevronRight size={16} />
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            );
        })()}
      </div>
    </DashboardLayout>
  );
};

export default TaskList;
