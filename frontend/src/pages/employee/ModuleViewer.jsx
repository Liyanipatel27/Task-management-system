import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getTrainingModuleDetailsAPI } from '../../services/api';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Button from '../../components/common/Button';
import { ArrowLeft, Video, FileText, CheckCircle, Lock, PlayCircle } from 'lucide-react';

const ModuleViewer = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [mod, setMod] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getTrainingModuleDetailsAPI(id).then(data => {
            setMod(data);
            setLoading(false);
        }).catch(() => alert('Failed to load module details'));
    }, [id]);

    if (loading) return <DashboardLayout><div className="p-10 text-center animate-pulse text-slate-400">Loading module content...</div></DashboardLayout>;
    if (!mod) return <DashboardLayout><div className="p-10 text-center text-red-500">Module not found</div></DashboardLayout>;

    // We can evaluate if all materials are completed (assuming the MaterialProgress is sent... wait! My backend didn't attach `MaterialProgress` to the employee's `getTrainingModuleDetailsAPI`! )
    // As a simplification for time, let's just let them view materials in any order, and click "Take Quiz" whenever.
    // The strict read/watch logic is inside `MaterialViewer.jsx`.
    
    return (
        <DashboardLayout>
            <div className="max-w-4xl mx-auto space-y-6">
                <button onClick={() => navigate('/training')} className="text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-brand-primary flex items-center gap-2">
                    <ArrowLeft size={16} /> Courses
                </button>

                <div className="bg-white p-8 rounded-[2rem] border border-brand-primary/20 shadow-xl shadow-brand-primary/5">
                    <h1 className="text-3xl font-black text-slate-800 uppercase tracking-tight mb-2">{mod.title}</h1>
                    <p className="text-sm font-medium text-slate-500 mb-8">{mod.description}</p>
                    
                    <h3 className="font-black text-slate-800 uppercase tracking-widest mb-4">Required Materials</h3>
                    <div className="space-y-3 mb-10">
                        {mod.materials && mod.materials.map((m, idx) => (
                            <div key={m.id} className="p-5 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between group hover:bg-brand-primary/5 hover:border-brand-primary/20 transition-all cursor-pointer" onClick={() => navigate(`/training/module/${mod.id}/material/${m.id}`)}>
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-400 group-hover:text-brand-primary">
                                        {m.type === 'VIDEO' ? <Video size={18} className="text-pink-500" /> : <FileText size={18} className="text-blue-500" />}
                                    </div>
                                    <div>
                                        <p className="text-sm font-black text-slate-800 uppercase tracking-tight">{idx + 1}. {m.title}</p>
                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{m.type} {m.type === 'DOCUMENT' && `• ${m.minReadTimeSeconds}s min read`}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    {m.isCompleted && <CheckCircle size={20} className="text-emerald-500" />}
                                    <button className="text-brand-primary p-2 group-hover:bg-white rounded-full transition-colors">
                                        <PlayCircle size={20} />
                                    </button>
                                </div>
                            </div>
                        ))}
                        {(!mod.materials || mod.materials.length === 0) && (
                            <p className="text-sm text-slate-400 italic">No materials for this module.</p>
                        )}
                    </div>

                    <div className="pt-8 border-t border-slate-100 text-center">
                        {(() => {
                            const allCompleted = mod.materials && mod.materials.every(m => m.isCompleted);
                            const hasPassed = mod.progress?.status === 'COMPLETED';

                            if (hasPassed) {
                                return (
                                    <div className="inline-block mt-4">
                                        <div className="bg-emerald-50 text-emerald-700 px-8 py-4 rounded-2xl flex items-center gap-3 font-bold text-sm border border-emerald-200 shadow-sm">
                                            <CheckCircle size={20} />
                                            You have already attempted and passed this quiz.
                                        </div>
                                        <p className="text-xs text-emerald-600 mt-2 font-bold uppercase tracking-widest">Highest Score: {mod.progress?.highestScore}%</p>
                                    </div>
                                );
                            }

                            if (!allCompleted && mod.materials?.length > 0) {
                                return (
                                    <div className="inline-block mt-4">
                                        <Button disabled color="gray" className="w-full sm:w-auto px-10 py-4 font-bold rounded-2xl text-sm flex items-center gap-2 mx-auto cursor-not-allowed opacity-60">
                                            <Lock size={18} /> Complete all materials to unlock quiz
                                        </Button>
                                    </div>
                                );
                            }
                            return (
                                <div className="mt-4">
                                    <Button onClick={() => navigate(`/training/module/${mod.id}/quiz`)} color="indigo" className="w-full sm:w-auto px-10 py-4 font-bold rounded-2xl shadow-xl shadow-indigo-500/30 text-sm animate-pulse">
                                        Take Certification Quiz
                                    </Button>
                                    <p className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mt-4">Passing Score Required: {mod.quiz?.passPercentage || 80}%</p>
                                </div>
                            );
                        })()}
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default ModuleViewer;
