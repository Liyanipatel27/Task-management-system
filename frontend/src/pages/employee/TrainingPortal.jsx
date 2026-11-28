import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMyTrainingProgressAPI } from '../../services/api';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { Shield, Lock, Unlock, PlayCircle, CheckCircle } from 'lucide-react';
import TrainingHub from '../Manager/TrainingHub';

const TrainingPortal = () => {
    const userStr = localStorage.getItem('user');
    let role = '';
    if (userStr) {
        try { role = JSON.parse(userStr).role; } catch (e) {}
    }

    // Role-based routing: Managers and Admins see the module management hub
    if (role === 'Admin' || role === 'Manager') {
        return <TrainingHub />;
    }

    const [modules, setModules] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        getMyTrainingProgressAPI().then(data => {
            setModules(data);
            setLoading(false);
        }).catch(() => {
            alert('Failed to load training progress');
            setLoading(false);
        });
    }, []);

    if (loading) return <DashboardLayout><div className="p-10 text-center text-slate-400">Loading curriculum...</div></DashboardLayout>;

    return (
        <DashboardLayout>
            <div className="max-w-6xl mx-auto space-y-6">
                <div>
                    <h1 className="text-3xl font-black text-slate-800 uppercase tracking-tight flex items-center gap-3">
                        <Shield className="text-brand-primary" /> Learning Center
                    </h1>
                    <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mt-1">Complete your required corporate curriculum</p>
                </div>

                <div className="space-y-4 relative before:absolute before:inset-0 before:ml-8 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-1 before:bg-slate-200">
                    {modules.map((mod, index) => {
                        const isLocked = mod.progress?.status === 'LOCKED';
                        const isCompleted = mod.progress?.status === 'COMPLETED';
                        
                        return (
                            <div key={mod.id} className="relative flex items-center justify-between md:justify-normal md:even:flex-row-reverse group">
                                <div className={`flex items-center justify-center w-16 h-16 rounded-full border-4 border-white shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-lg z-10 ${isCompleted ? 'bg-emerald-500 text-white' : isLocked ? 'bg-slate-200 text-slate-400' : 'bg-brand-primary text-white'}`}>
                                    {isCompleted ? <CheckCircle size={24} /> : isLocked ? <Lock size={24} /> : <Unlock size={24} />}
                                </div>

                                <div className={`w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-6 rounded-[2rem] border ${isCompleted ? 'bg-emerald-50/30 border-emerald-100' : isLocked ? 'bg-slate-50 border-slate-100 opacity-70 cursor-not-allowed' : 'bg-white border-brand-primary/20 shadow-xl shadow-brand-primary/5 cursor-pointer hover:-translate-y-1 transition-transform'}`}
                                    onClick={() => {
                                        if(!isLocked) navigate(`/training/module/${mod.id}`);
                                    }}
                                >
                                    <h3 className={`text-lg font-black uppercase mb-2 ${isLocked ? 'text-slate-500' : 'text-slate-800'}`}>{index + 1}. {mod.title}</h3>
                                    <p className="text-sm font-medium text-slate-500 line-clamp-2 leading-relaxed">{mod.description}</p>
                                    
                                    <div className="mt-4 pt-4 border-t border-slate-100/50 flex justify-between items-center text-xs font-bold uppercase tracking-widest">
                                        <span className={isCompleted ? 'text-emerald-600' : isLocked ? 'text-slate-400' : 'text-brand-primary'}>
                                            {isCompleted ? `Passed (${mod.progress.highestScore}%)` : isLocked ? 'Locked' : 'Available Now'}
                                        </span>
                                        {!isLocked && !isCompleted && <span className="text-brand-primary flex items-center gap-1"><PlayCircle size={14} /> Start</span>}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </DashboardLayout>
    );
};

export default TrainingPortal;
