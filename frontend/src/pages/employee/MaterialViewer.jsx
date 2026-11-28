import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getTrainingModuleDetailsAPI, markTrainingMaterialCompleteAPI } from '../../services/api';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Button from '../../components/common/Button';
import { ArrowLeft, CheckCircle } from 'lucide-react';

const MaterialViewer = () => {
    const { moduleId, materialId } = useParams();
    const navigate = useNavigate();
    const [material, setMaterial] = useState(null);
    const [loading, setLoading] = useState(true);
    const [completed, setCompleted] = useState(false);
    
    // Video specific
    const videoRef = useRef(null);
    const [highestTimeWatched, setHighestTimeWatched] = useState(0);

    // Document specific
    const [countdown, setCountdown] = useState(0);

    const API_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

    useEffect(() => {
        getTrainingModuleDetailsAPI(moduleId).then(data => {
            const mat = data.materials?.find(m => m.id === parseInt(materialId));
            if (mat) {
                setMaterial(mat);
                if (mat.type === 'DOCUMENT' && mat.minReadTimeSeconds > 0) {
                    setCountdown(mat.minReadTimeSeconds);
                }
            }
            setLoading(false);
        }).catch(() => {
            alert('Error loading material');
            setLoading(false);
        });
    }, [moduleId, materialId]);

    // Document Timer
    useEffect(() => {
        if (material?.type === 'DOCUMENT' && countdown > 0 && !completed) {
            const timer = setInterval(() => {
                setCountdown(prev => {
                    if (prev <= 1) {
                        clearInterval(timer);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
            return () => clearInterval(timer);
        }
    }, [material, countdown, completed]);

    // Handle Unskippable Video
    const handleTimeUpdate = () => {
        if (!videoRef.current) return;
        const cTime = videoRef.current.currentTime;
        // If they jump too far ahead (e.g. > 1 sec skip)
        if (cTime > highestTimeWatched + 1) {
            videoRef.current.currentTime = highestTimeWatched; // force back
        } else if (cTime > highestTimeWatched) {
            setHighestTimeWatched(cTime);
        }
    };

    const handleVideoEnded = async () => {
        try {
            await markTrainingMaterialCompleteAPI(material.id, Math.floor(highestTimeWatched));
            setCompleted(true);
        } catch (e) { console.error('Failed to mark complete'); }
    };

    const handleDocumentComplete = async () => {
        try {
            await markTrainingMaterialCompleteAPI(material.id, material.minReadTimeSeconds);
            setCompleted(true);
            navigate(`/training/module/${moduleId}`);
        } catch(e) { alert('Failed to save completion'); }
    };

    if (loading) return <DashboardLayout><div className="p-10 text-center animate-pulse text-slate-400">Loading viewer...</div></DashboardLayout>;
    if (!material) return <DashboardLayout><div className="p-10 text-center text-red-500">Material not found</div></DashboardLayout>;

    return (
        <DashboardLayout>
            <div className="max-w-5xl mx-auto space-y-6">
                 <button onClick={() => navigate(`/training/module/${moduleId}`)} className="text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-brand-primary flex items-center gap-2">
                    <ArrowLeft size={16} /> Back to Module
                </button>

                <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-xl shadow-slate-200/50">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight">{material.title}</h2>
                        {completed && <span className="bg-emerald-50 text-emerald-600 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2"><CheckCircle size={14}/> Completed</span>}
                    </div>

                    {material.type === 'VIDEO' ? (
                        <div className="rounded-2xl overflow-hidden bg-black aspect-video relative">
                            <video 
                                ref={videoRef}
                                src={`${API_URL}${material.fileUrl}`}
                                className="w-full h-full object-contain"
                                controls
                                disablePictureInPicture
                                controlsList="nodownload noplaybackrate"
                                onTimeUpdate={handleTimeUpdate}
                                onEnded={handleVideoEnded}
                                // Prevent native seeking behavior where possible
                                onSeeking={(e) => {
                                    if (videoRef.current.currentTime > highestTimeWatched + 1) {
                                        videoRef.current.currentTime = highestTimeWatched;
                                    }
                                }}
                            ></video>
                            <div className="mt-4 p-4 text-center">
                                {completed ? (
                                    <Button onClick={() => navigate(`/training/module/${moduleId}`)} color="indigo">Return to Module</Button>
                                ) : (
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Controls are restricted. Video must be watched sequentially.</p>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <div className="bg-slate-50 border border-slate-200 rounded-2xl h-[600px] w-full overflow-hidden flex items-center justify-center">
                                {/* If it's a PDF, we try to use an iframe */}
                                {material.fileUrl.endsWith('.pdf') ? (
                                    <iframe src={`${API_URL}${material.fileUrl}`} className="w-full h-full" title="Document Viewer"></iframe>
                                ) : (
                                    <a href={`${API_URL}${material.fileUrl}`} target="_blank" rel="noreferrer" className="text-indigo-600 font-bold underline">Click here to open document</a>
                                )}
                            </div>
                            
                            <div className="flex items-center justify-between p-4 bg-brand-primary/5 rounded-2xl border border-brand-primary/10">
                                <div className="text-sm font-bold text-slate-700 uppercase tracking-widest">
                                    {countdown > 0 ? `Please read for ${countdown} more seconds...` : 'Reading requirement fulfilled.'}
                                </div>
                                <Button 
                                    onClick={handleDocumentComplete} 
                                    disabled={countdown > 0}
                                    color={countdown > 0 ? 'gray' : 'green'}
                                >
                                    {completed ? 'Return to Module' : (countdown > 0 ? 'Wait...' : 'Mark as Completed')}
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
};

export default MaterialViewer;
