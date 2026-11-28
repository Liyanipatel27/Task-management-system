import React, { useState, useEffect } from 'react';
import { 
  CheckSquare, 
  Plus, 
  Search, 
  Filter, 
  Clock, 
  AlertCircle,
  MoreVertical,
  MessageSquare,
  Paperclip,
  ChevronDown,
  User,
  Tag
} from 'lucide-react';
import { 
  getManagerTasksAPI, 
  createManagerTaskAPI, 
  updateManagerTaskAPI, 
  getManagerProjectsAPI,
  getManagerTeamAPI,
  approveTaskAPI,
  rejectTaskAPI
} from '../../services/managerApi';

const TaskManager = () => {
    const [tasks, setTasks] = useState([]);
    const [projects, setProjects] = useState([]);
    const [team, setTeam] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({ 
        title: '', 
        description: '', 
        status: 'Pending', 
        priority: 'Medium', 
        dueDate: '', 
        projectId: '', 
        assignees: [] 
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [t, p, tm] = await Promise.all([
                getManagerTasksAPI(),
                getManagerProjectsAPI(),
                getManagerTeamAPI()
            ]);
            setTasks(t);
            setProjects(p);
            setTeam(tm);
        } catch (err) {
            console.error('Failed to load tasks');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await createManagerTaskAPI(formData);
            setShowModal(false);
            setFormData({ title: '', description: '', status: 'Pending', priority: 'Medium', dueDate: '', projectId: '', assignees: [] });
            fetchData();
        } catch (err) {
            alert('Failed to create task');
        }
    };

    const handleStatusUpdate = async (taskId, newStatus) => {
        try {
            await updateManagerTaskAPI(taskId, { status: newStatus });
            fetchData();
        } catch (err) {
            alert('Update failed');
        }
    };

    const handleApprove = async (id) => {
        try {
            await approveTaskAPI(id);
            fetchData();
        } catch (err) {
            alert('Approval failed');
        }
    };

    const handleReject = async (id) => {
        const feedback = prompt('Enter rejection feedback:');
        if (feedback === null) return;
        try {
            await rejectTaskAPI(id, feedback);
            fetchData();
        } catch (err) {
            alert('Rejection failed');
        }
    };

    if (loading) return <div className="p-10 text-center animate-pulse">Orchestrating task pipeline...</div>;

    const getPriorityColor = (p) => {
        if (p === 'High') return 'text-rose-500 bg-rose-50';
        if (p === 'Medium') return 'text-amber-500 bg-amber-50';
        return 'text-emerald-500 bg-emerald-50';
    };

    return (
        <div className="p-6 lg:p-10 space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Mission Control</h1>
                    <p className="text-slate-500 mt-1">Deploy tasks, track progress, and coordinate assignments.</p>
                </div>
                <button 
                    onClick={() => setShowModal(true)}
                    className="w-full md:w-auto bg-brand-primary text-white px-8 py-3.5 rounded-2xl text-sm font-bold hover:bg-brand-primary transition-all shadow-xl shadow-brand-primary/20 flex items-center justify-center gap-2"
                >
                    <Plus className="w-5 h-5" />
                    Deploy Task
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {tasks.map((task) => (
                    <div key={task.id} className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm hover:shadow-xl transition-all group relative overflow-hidden flex flex-col">
                        <div className="flex justify-between items-start mb-6">
                            <span className={`px-4 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest ${getPriorityColor(task.priority)}`}>
                                {task.priority} Priority
                            </span>
                            <div className="flex items-center gap-2">
                                <Clock className={`w-4 h-4 ${new Date(task.dueDate) < new Date() ? 'text-rose-500' : 'text-slate-300'}`} />
                                <span className="text-[10px] font-bold text-slate-500">{task.dueDate || 'No Deadline'}</span>
                            </div>
                        </div>

                        <div className="space-y-3 mb-8 flex-grow">
                            <h3 className="text-lg font-bold text-slate-900 group-hover:text-brand-primary transition-colors uppercase tracking-tight">{task.title}</h3>
                            <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">{task.description}</p>
                            <p className="text-[10px] font-bold text-brand-primary uppercase flex items-center gap-1.5 bg-brand-primary/10/50 w-fit px-3 py-1.5 rounded-lg border border-brand-primary/20/50">
                                <Tag className="w-3 h-3" />
                                {task.project?.name || 'Isolated Task'}
                            </p>
                        </div>

                        <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                            <div className="flex -space-x-3">
                                {task.assignees?.map((emp, i) => (
                                    <div key={i} className="w-9 h-9 rounded-full bg-white border-2 border-slate-50 flex items-center justify-center text-[10px] font-bold text-slate-600 shadow-sm" title={emp.name}>
                                        {emp.name.charAt(0)}
                                    </div>
                                ))}
                                {task.assignees?.length === 0 && <span className="text-[10px] text-slate-300 italic">No assignees</span>}
                            </div>
                            <select 
                                value={task.status}
                                onChange={(e) => handleStatusUpdate(task.id, e.target.value)}
                                className="bg-slate-50 border border-slate-100 px-4 py-1.5 rounded-xl text-[10px] font-bold text-slate-700 outline-none focus:ring-4 focus:ring-brand-primary/10"
                            >
                                <option>Pending</option>
                                <option>In Progress</option>
                                <option>In Review</option>
                                <option>Completed</option>
                            </select>
                            {task.status === 'In Review' && (
                                <div className="flex gap-2">
                                    <button 
                                        onClick={() => handleApprove(task.id)}
                                        className="p-1.5 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-all shadow-md shadow-emerald-100"
                                        title="Approve"
                                    >
                                        <CheckSquare className="w-3.5 h-3.5" />
                                    </button>
                                    <button 
                                        onClick={() => handleReject(task.id)}
                                        className="p-1.5 bg-rose-500 text-white rounded-lg hover:bg-rose-600 transition-all shadow-md shadow-rose-100"
                                        title="Reject"
                                    >
                                        <AlertCircle className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                             <button className="p-2 bg-white/80 backdrop-blur rounded-full text-slate-400 hover:text-brand-primary hover:scale-110 transition-all pointer-events-auto">
                                <MoreVertical className="w-4 h-4" />
                             </button>
                        </div>
                    </div>
                ))}
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-[32px] w-full max-w-xl shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="p-8 border-b border-slate-50 flex justify-between items-center">
                            <h2 className="text-xl font-bold text-slate-900 uppercase tracking-tight">Deploy Strategic Task</h2>
                            <button onClick={() => setShowModal(false)} className="text-slate-300 hover:text-slate-600 transition-colors">
                                <AlertCircle className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-8 space-y-6">
                            <div className="space-y-5">
                                <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Target Project</label>
                                    <select 
                                        required
                                        value={formData.projectId}
                                        onChange={(e) => setFormData({...formData, projectId: e.target.value})}
                                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-brand-primary/10 transition-all text-sm font-medium"
                                    >
                                        <option value="">Select operational context...</option>
                                        {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Title</label>
                                    <input 
                                        type="text" required
                                        value={formData.title}
                                        onChange={(e) => setFormData({...formData, title: e.target.value})}
                                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white text-sm font-medium"
                                        placeholder="Strategic objective name..."
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Priority</label>
                                        <select 
                                            value={formData.priority}
                                            onChange={(e) => setFormData({...formData, priority: e.target.value})}
                                            className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-medium"
                                        >
                                            <option>Low</option>
                                            <option>Medium</option>
                                            <option>High</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Deadline</label>
                                        <input 
                                            type="date"
                                            value={formData.dueDate}
                                            onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
                                            className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-medium"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Assign Personnel</label>
                                    <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-2 bg-slate-50 rounded-2xl border border-slate-100">
                                        {team.map(user => (
                                            <button 
                                                key={user.id}
                                                type="button"
                                                onClick={() => {
                                                    const current = formData.assignees;
                                                    if (current.includes(user.id)) {
                                                        setFormData({...formData, assignees: current.filter(id => id !== user.id)});
                                                    } else {
                                                        setFormData({...formData, assignees: [...current, user.id]});
                                                    }
                                                }}
                                                className={`px-3 py-1.5 rounded-xl text-[10px] font-bold transition-all border ${
                                                    formData.assignees.includes(user.id) 
                                                    ? 'bg-brand-primary text-white border-brand-primary shadow-md shadow-brand-primary/20' 
                                                    : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-400'
                                                }`}
                                            >
                                                {user.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                            <div className="flex gap-4 pt-4">
                                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-4 text-sm font-bold text-slate-600 hover:bg-slate-50 rounded-2xl transition-all">Abort</button>
                                <button type="submit" className="flex-1 py-4 text-sm font-bold bg-slate-900 text-white rounded-2xl hover:bg-black transition-all shadow-xl shadow-slate-100">
                                    Finalize Deployment
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TaskManager;
