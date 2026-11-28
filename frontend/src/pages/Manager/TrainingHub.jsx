import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTrainingModulesAPI, deleteTrainingModuleAPI } from '../../services/api';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Button from '../../components/common/Button';
import { Edit2, Plus, Trash2, Shield, Eye } from 'lucide-react';

const TrainingHub = () => {
    const [modules, setModules] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    const fetchModules = async () => {
        try {
            const data = await getTrainingModulesAPI();
            setModules(data);
        } catch (error) {
            alert('Failed to load training modules');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchModules();
    }, []);

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this specific training module completely?')) return;
        try {
            await deleteTrainingModuleAPI(id);
            fetchModules();
        } catch (err) {
            alert('Failed to delete');
        }
    };

    if (loading) return <DashboardLayout><div className="p-10 text-center animate-pulse text-slate-400">Loading modules...</div></DashboardLayout>;

    return (
        <DashboardLayout>
            <div className="max-w-6xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-black text-slate-800 uppercase tracking-tight flex items-center gap-3">
                            <Shield className="text-brand-primary" />
                            Training Hub
                        </h1>
                        <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mt-1">Manage corporate training modules</p>
                    </div>
                    <Button onClick={() => navigate('/manager/training/new')} color="indigo" className="px-6 py-3 font-bold rounded-xl shadow-lg">
                        <Plus className="mr-2" size={18} /> Add Module
                    </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {modules.map((mod, index) => (
                        <div key={mod.id} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 flex flex-col group relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-16 h-16 bg-brand-primary/5 rounded-bl-full group-hover:scale-150 transition-transform"></div>
                            <div className="flex items-center justify-between mb-4">
                                <span className="bg-slate-100 text-slate-500 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest border border-slate-200">
                                    Sequence: {mod.sequenceOrder || index + 1}
                                </span>
                                <div className="flex gap-2 relative z-10">
                                    <button onClick={() => navigate(`/training/module/${mod.id}`)} className="p-2 bg-slate-50 text-slate-400 hover:text-emerald-600 rounded-lg transition-colors border border-slate-100 shadow-sm" title="Preview Module"><Eye size={14} /></button>
                                    <button onClick={() => navigate(`/manager/training/${mod.id}`)} className="p-2 bg-slate-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-colors border border-slate-100 shadow-sm" title="Edit Properties"><Edit2 size={14} /></button>
                                    <button onClick={() => handleDelete(mod.id)} className="p-2 bg-slate-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors border border-slate-100 shadow-sm" title="Delete Module"><Trash2 size={14} /></button>
                                </div>
                            </div>
                            <h3 className="text-lg font-black text-slate-800 mb-2 leading-tight uppercase relative z-10">{mod.title}</h3>
                            <p className="text-sm text-slate-500 flex-grow mb-6 line-clamp-3 leading-relaxed relative z-10">{mod.description || 'No description provided.'}</p>
                            
                            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider relative z-10">
                                <span>{mod.quiz ? 'Quiz Available' : 'No Assessment'}</span>
                                <span className={mod.isActive ? 'text-emerald-500' : 'text-slate-400'}>{mod.isActive ? 'Active' : 'Draft'}</span>
                            </div>
                        </div>
                    ))}
                    {modules.length === 0 && (
                        <div className="col-span-full py-20 text-center bg-white rounded-[2rem] border-2 border-dashed border-slate-200">
                            <p className="text-slate-400 font-bold uppercase tracking-widest">No training modules found. Build your first curriculum piece.</p>
                        </div>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
};

export default TrainingHub;
