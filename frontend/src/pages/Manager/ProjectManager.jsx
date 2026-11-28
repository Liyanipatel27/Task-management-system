import React, { useState, useEffect } from 'react';
import { 
  Briefcase, 
  Plus, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  Calendar,
  Layers,
  ChevronRight,
  User,
  Activity
} from 'lucide-react';
import { 
  getManagerProjectsAPI, 
  createManagerProjectAPI, 
  updateManagerProjectAPI, 
  deleteManagerProjectAPI 
} from '../../services/managerApi';

const ProjectManager = () => {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({ name: '', description: '', startDate: '', dueDate: '', modules: '' });
    const [editingId, setEditingId] = useState(null);

    useEffect(() => {
        fetchProjects();
    }, []);

    const fetchProjects = async () => {
        setLoading(true);
        try {
            const data = await getManagerProjectsAPI();
            setProjects(data);
        } catch (err) {
            console.error('Failed to fetch projects');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingId) {
                await updateManagerProjectAPI(editingId, formData);
            } else {
                await createManagerProjectAPI(formData);
            }
            setShowModal(false);
            setEditingId(null);
            setFormData({ name: '', description: '', startDate: '', dueDate: '', modules: '' });
            fetchProjects();
        } catch (err) {
            alert('Operation failed');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure?')) return;
        try {
            await deleteManagerProjectAPI(id);
            fetchProjects();
        } catch (err) {
            alert('Delete failed');
        }
    };

    if (loading) return <div className="p-10 text-center animate-pulse">Synchronizing project dossiers...</div>;

    return (
        <div className="p-6 lg:p-10 space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto">
            <div className="flex justify-between items-center bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Project Portfolio</h1>
                    <p className="text-slate-500 mt-1">Manage lifecycle and modular breakdowns of assigned initiatives.</p>
                </div>
                <button 
                    onClick={() => { setShowModal(true); setEditingId(null); }}
                    className="bg-slate-900 text-white px-6 py-3 rounded-2xl text-sm font-bold hover:bg-black transition-all shadow-xl shadow-slate-200 flex items-center gap-2"
                >
                    <Plus className="w-4 h-4" />
                    New Project
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {projects.map((proj) => (
                    <div key={proj.id} className="bg-white rounded-[32px] border border-slate-100 shadow-sm hover:shadow-xl transition-all group overflow-hidden flex flex-col">
                        <div className="p-8 pb-0 flex justify-between items-start">
                            <div className="w-12 h-12 bg-brand-primary/10 rounded-2xl flex items-center justify-center text-brand-primary transition-transform group-hover:scale-110">
                                <Briefcase className="w-6 h-6" />
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => { setEditingId(proj.id); setFormData(proj); setShowModal(true); }} className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 hover:text-brand-primary transition-colors">
                                    <Edit2 className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleDelete(proj.id)} className="p-2 hover:bg-rose-50 rounded-xl text-slate-400 hover:text-rose-600 transition-colors">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                        
                        <div className="p-8 space-y-4 flex-grow">
                            <h3 className="text-lg font-bold text-slate-900">{proj.name}</h3>
                            <p className="text-xs text-slate-500 leading-relaxed line-clamp-3">{proj.description || 'No description provided.'}</p>
                            
                            <div className="flex items-center gap-4 py-4 border-y border-slate-50">
                                <div className="flex items-center gap-2 text-slate-400">
                                    <Calendar className="w-3.5 h-3.5" />
                                    <span className="text-[10px] font-bold uppercase tracking-wider">{proj.dueDate || 'No Deadline'}</span>
                                </div>
                                <div className="flex items-center gap-2 text-emerald-500">
                                    <Activity className="w-3.5 h-3.5" />
                                    <span className="text-[10px] font-bold uppercase tracking-wider">{proj.status}</span>
                                </div>
                            </div>
                        </div>

                        <div className="p-6 bg-slate-50/50 flex justify-between items-center group-hover:bg-brand-primary/10/50 transition-colors">
                            <div className="flex items-center gap-2 text-slate-500">
                                <Layers className="w-4 h-4" />
                                <span className="text-xs font-bold">{proj.tasks?.length || 0} Tasks</span>
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-brand-primary group-hover:translate-x-1 transition-all" />
                        </div>
                    </div>
                ))}
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-[32px] w-full max-w-lg shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="p-8 border-b border-slate-50">
                            <h2 className="text-xl font-bold text-slate-900">{editingId ? 'Refine Project' : 'Initiate New Project'}</h2>
                        </div>
                        <form onSubmit={handleSubmit} className="p-8 space-y-6">
                            <div className="space-y-4">
                                <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Project Name</label>
                                    <input 
                                        type="text" required
                                        value={formData.name}
                                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                                        className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all text-sm font-medium"
                                        placeholder="Enter project name..."
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Description</label>
                                    <textarea 
                                        rows="3"
                                        value={formData.description}
                                        onChange={(e) => setFormData({...formData, description: e.target.value})}
                                        className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all text-sm font-medium resize-none"
                                        placeholder="Project objectives..."
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Start Date</label>
                                        <input 
                                            type="date"
                                            value={formData.startDate}
                                            onChange={(e) => setFormData({...formData, startDate: e.target.value})}
                                            className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-medium outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Due Date</label>
                                        <input 
                                            type="date"
                                            value={formData.dueDate}
                                            onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
                                            className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-medium outline-none"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Modules (Comma Separated)</label>
                                    <input 
                                        type="text"
                                        value={formData.modules}
                                        onChange={(e) => setFormData({...formData, modules: e.target.value})}
                                        className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white text-sm font-medium"
                                        placeholder="Auth, Core, Database..."
                                    />
                                </div>
                            </div>
                            <div className="flex gap-4 pt-4">
                                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50 rounded-2xl transition-all">Cancel</button>
                                <button type="submit" className="flex-1 py-3 text-sm font-bold bg-brand-primary text-white rounded-2xl hover:bg-brand-primary transition-all shadow-lg shadow-brand-primary/20">
                                    {editingId ? 'Update Project' : 'Launch Project'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProjectManager;
