import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Button from '../../components/common/Button';
import { 
    createTrainingModuleAPI, getTrainingModuleDetailsAPI, updateTrainingModuleAPI,
    uploadTrainingMaterialAPI, deleteTrainingMaterialAPI,
    createTrainingQuizAPI, addTrainingQuestionAPI, deleteTrainingQuestionAPI
} from '../../services/api';
import { ArrowLeft, Plus, Trash2, Video, FileText, CheckCircle, Upload } from 'lucide-react';

const TrainingModuleBuilder = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const isEdit = id && id !== 'new';
    
    const [modData, setModData] = useState({ title: '', description: '', sequenceOrder: 1, isActive: true });
    const [materials, setMaterials] = useState([]);
    const [quiz, setQuiz] = useState({ title: 'Module Quiz', passPercentage: 80, displayQuestionCount: 5 });
    const [questions, setQuestions] = useState([]);
    
    // UI states
    const [activeTab, setActiveTab] = useState(location.state?.switchTab || 'basics');
    const [uploading, setUploading] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [materialForm, setMaterialForm] = useState({ title: '', type: 'VIDEO', minReadTimeSeconds: 60 });
    
    const [qForm, setQForm] = useState({ question: '', opt1: '', opt2: '', opt3: '', opt4: '', correct: 0 });

    useEffect(() => {
        if (isEdit) {
            getTrainingModuleDetailsAPI(id).then(data => {
                setModData({ title: data.title, description: data.description, sequenceOrder: data.sequenceOrder, isActive: data.isActive });
                setMaterials(data.materials || []);
                if (data.quiz) {
                    setQuiz({ title: data.quiz.title, passPercentage: data.quiz.passPercentage, displayQuestionCount: data.quiz.displayQuestionCount, id: data.quiz.id });
                    setQuestions(data.quiz.questions || []);
                }
            }).catch(() => alert('Failed to load module'));
        }
    }, [id, isEdit]);

    const handleSaveBasics = async () => {
        try {
            if (isEdit) {
                await updateTrainingModuleAPI(id, modData);
                setActiveTab('materials');
            } else {
                const res = await createTrainingModuleAPI(modData);
                navigate(`/manager/training/${res.id}`, { state: { switchTab: 'materials' } });
            }
        } catch (e) { alert('Failed to save module'); }
    };

    const handleUploadMaterial = async (e) => {
        e.preventDefault();
        if(!selectedFile) return alert('Select file');
        setUploading(true);
        try {
            const fd = new FormData();
            fd.append('file', selectedFile);
            fd.append('moduleId', id);
            fd.append('title', materialForm.title);
            fd.append('type', materialForm.type);
            fd.append('minReadTimeSeconds', materialForm.minReadTimeSeconds);
            
            const res = await uploadTrainingMaterialAPI(fd);
            setMaterials([...materials, res]);
            setMaterialForm({ title: '', type: 'VIDEO', minReadTimeSeconds: 60 });
            setSelectedFile(null);
        } catch (e) {
            alert('Upload failed. Check size limits.');
        } finally {
            setUploading(false);
        }
    };

    const handleDeleteMaterial = async (mId) => {
        try {
            await deleteTrainingMaterialAPI(mId);
            setMaterials(materials.filter(m => m.id !== mId));
        } catch(e) { alert('Failed to delete material'); }
    };

    const handleSaveQuizParams = async () => {
        try {
            const res = await createTrainingQuizAPI({ ...quiz, moduleId: id });
            setQuiz({ ...quiz, id: res.id });
            alert('Quiz settings saved');
        } catch(e) { alert('Failed to save quiz settings'); }
    };

    const handleAddQuestion = async () => {
        try {
            if (!quiz.id) return alert('Save quiz parameters first');
            if(!qForm.question || !qForm.opt1 || !qForm.opt2) return alert('At least question and two options are required');
            const opts = [qForm.opt1, qForm.opt2, qForm.opt3, qForm.opt4].filter(Boolean);
            const res = await addTrainingQuestionAPI({
                quizId: quiz.id,
                question: qForm.question,
                options: JSON.stringify(opts),
                correctOptionIndex: parseInt(qForm.correct)
            });
            setQuestions([...questions, res]);
            setQForm({ question: '', opt1: '', opt2: '', opt3: '', opt4: '', correct: 0 });
        } catch (e) { alert('Failed to add question'); }
    };

    const handleDeleteQ = async (qId) => {
        try {
            await deleteTrainingQuestionAPI(qId);
            setQuestions(questions.filter(q => q.id !== qId));
        } catch (e) { alert('Failed to delete'); }
    };

    return (
        <DashboardLayout>
            <div className="max-w-5xl mx-auto space-y-6">
                <button onClick={() => navigate('/training')} className="text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-brand-primary flex items-center gap-2">
                    <ArrowLeft size={16} /> Back to Hub
                </button>
                <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50">
                    <div className="flex border-b border-slate-100 mb-8">
                        <button onClick={() => setActiveTab('basics')} className={`px-6 py-4 text-sm font-black uppercase tracking-widest transition-all ${activeTab === 'basics' ? 'text-brand-primary border-b-2 border-brand-primary' : 'text-slate-400 hover:text-slate-600'}`}>1. Module Details</button>
                        <button disabled={!isEdit} onClick={() => setActiveTab('materials')} className={`px-6 py-4 text-sm font-black uppercase tracking-widest transition-all ${activeTab === 'materials' ? 'text-brand-primary border-b-2 border-brand-primary' : 'text-slate-400 hover:text-slate-600'} disabled:opacity-30 disabled:cursor-not-allowed`}>2. Materials</button>
                        <button disabled={!isEdit} onClick={() => setActiveTab('quiz')} className={`px-6 py-4 text-sm font-black uppercase tracking-widest transition-all ${activeTab === 'quiz' ? 'text-brand-primary border-b-2 border-brand-primary' : 'text-slate-400 hover:text-slate-600'} disabled:opacity-30 disabled:cursor-not-allowed`}>3. Quiz Setup</button>
                    </div>

                    {activeTab === 'basics' && (
                        <div className="space-y-6 max-w-2xl">
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Module Title</label>
                                <input value={modData.title} onChange={e => setModData({...modData, title: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-brand-primary font-bold" />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Description</label>
                                <textarea value={modData.description} onChange={e => setModData({...modData, description: e.target.value})} rows="4" className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-brand-primary font-medium" />
                            </div>
                            <div className="flex gap-6">
                                <div className="flex-1">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Sequence Order</label>
                                    <input type="number" value={modData.sequenceOrder} onChange={e => setModData({...modData, sequenceOrder: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-brand-primary font-bold" />
                                </div>
                                <div className="flex-1 flex items-center pt-8">
                                    <label className="flex items-center gap-3 cursor-pointer">
                                        <input type="checkbox" checked={modData.isActive} onChange={e => setModData({...modData, isActive: e.target.checked})} className="w-5 h-5 rounded" />
                                        <span className="text-sm font-black uppercase tracking-widest text-slate-700">Set Active</span>
                                    </label>
                                </div>
                            </div>
                            <Button onClick={handleSaveBasics} color="indigo" className="w-full py-4 text-sm mt-4">{isEdit ? 'Confirm Update' : 'Save & Continue'}</Button>
                        </div>
                    )}

                    {activeTab === 'materials' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                            <div>
                                <h3 className="font-black text-slate-800 uppercase tracking-widest mb-6">Uploaded Materials</h3>
                                <div className="space-y-3">
                                    {materials.map(m => (
                                        <div key={m.id} className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                {m.type === 'VIDEO' ? <Video size={18} className="text-pink-500" /> : <FileText size={18} className="text-blue-500" />}
                                                <div>
                                                    <p className="text-xs font-black text-slate-800 uppercase tracking-wider">{m.title}</p>
                                                    <p className="text-[10px] text-slate-400 font-bold tracking-widest mt-0.5">{m.type} {m.type === 'DOCUMENT' && `- ${m.minReadTimeSeconds}s read time`}</p>
                                                </div>
                                            </div>
                                            <button onClick={() => handleDeleteMaterial(m.id)} className="text-rose-400 hover:text-rose-600 p-2"><Trash2 size={16} /></button>
                                        </div>
                                    ))}
                                    {materials.length === 0 && <p className="text-sm text-slate-400">No materials uploaded yet.</p>}
                                </div>
                            </div>
                            <div className="bg-slate-50 p-6 rounded-2xl border border-dashed border-slate-300">
                                <h3 className="font-black text-slate-800 uppercase tracking-widest mb-6">Upload New</h3>
                                <form onSubmit={handleUploadMaterial} className="space-y-4">
                                    <input placeholder="Material Title" required value={materialForm.title} onChange={e => setMaterialForm({...materialForm, title: e.target.value})} className="w-full p-3 text-sm bg-white border border-slate-200 rounded-xl outline-none focus:border-brand-primary" />
                                    <div className="flex gap-4">
                                        <select value={materialForm.type} onChange={e => setMaterialForm({...materialForm, type: e.target.value})} className="flex-1 p-3 text-sm bg-white border border-slate-200 rounded-xl outline-none">
                                            <option value="VIDEO">Video</option>
                                            <option value="DOCUMENT">Document (PDF)</option>
                                        </select>
                                        {materialForm.type === 'DOCUMENT' && (
                                            <input type="number" placeholder="Read Time (sec)" value={materialForm.minReadTimeSeconds} onChange={e => setMaterialForm({...materialForm, minReadTimeSeconds: e.target.value})} className="flex-1 p-3 text-sm bg-white border border-slate-200 rounded-xl outline-none" />
                                        )}
                                    </div>
                                    <input type="file" accept={materialForm.type === 'VIDEO' ? 'video/mp4,video/webm' : 'application/pdf'} onChange={e => setSelectedFile(e.target.files[0])} className="w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-black file:uppercase file:bg-brand-primary/10 file:text-brand-primary hover:file:bg-brand-primary hover:file:text-white transition-all cursor-pointer bg-white border border-slate-200 rounded-xl" />
                                    <Button type="submit" disabled={uploading || !selectedFile} color="green" className="w-full py-3 mt-4 text-xs">
                                        {uploading ? 'Uploading...' : 'Upload Material'}
                                    </Button>
                                </form>
                            </div>
                        </div>
                    )}

                    {activeTab === 'quiz' && (
                        <div className="space-y-10">
                            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 flex gap-6 items-end">
                                <div className="flex-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Quiz Title</label>
                                    <input value={quiz.title} onChange={e => setQuiz({...quiz, title: e.target.value})} className="w-full p-3 text-sm bg-white border border-slate-200 rounded-xl outline-none focus:border-indigo-400 font-bold" />
                                </div>
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Pass %</label>
                                    <input type="number" value={quiz.passPercentage} onChange={e => setQuiz({...quiz, passPercentage: e.target.value})} className="w-24 p-3 text-sm bg-white border border-slate-200 rounded-xl outline-none text-center font-bold" />
                                </div>
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Display Qs</label>
                                    <input type="number" title="Number of questions randomly selected for each user" value={quiz.displayQuestionCount} onChange={e => setQuiz({...quiz, displayQuestionCount: e.target.value})} className="w-24 p-3 text-sm bg-white border border-slate-200 rounded-xl outline-none text-center font-bold" />
                                </div>
                                <Button onClick={handleSaveQuizParams} color="gray" variant="outline" className="py-3">Save Settings</Button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                                <div>
                                    <h3 className="font-black text-slate-800 uppercase tracking-widest mb-6">Question Pool ({questions.length})</h3>
                                    <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                                        {questions.map((q, idx) => {
                                            const opts = typeof q.options === 'string' ? JSON.parse(q.options) : q.options;
                                            return (
                                                <div key={q.id} className="p-4 bg-white border border-slate-200 rounded-2xl relative shadow-sm">
                                                    <button onClick={() => handleDeleteQ(q.id)} className="absolute top-3 right-3 text-slate-300 hover:text-red-500"><Trash2 size={14}/></button>
                                                    <p className="text-sm font-bold text-slate-800 mb-3">{idx + 1}. {q.question}</p>
                                                    <div className="space-y-1">
                                                        {opts.map((o, i) => (
                                                            <div key={i} className={`text-[11px] font-bold tracking-wide px-3 py-1.5 rounded-lg border ${q.correctOptionIndex === i ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-50 border-slate-100 text-slate-500'}`}>
                                                                {i === q.correctOptionIndex && <CheckCircle size={10} className="inline mr-1 -mt-0.5" />} {o} 
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        {questions.length === 0 && <p className="text-xs font-medium text-slate-400 italic">No questions added yet. Add below.</p>}
                                    </div>
                                </div>
                                <div className="bg-brand-primary/5 p-6 rounded-2xl border border-brand-primary/20">
                                    <h3 className="font-black text-brand-primary uppercase tracking-widest mb-6">Add New Question</h3>
                                    <div className="space-y-4">
                                        <textarea placeholder="Enter question text..." value={qForm.question} onChange={e => setQForm({...qForm, question: e.target.value})} rows="3" className="w-full p-3 text-sm bg-white border border-slate-200 rounded-xl outline-none focus:border-brand-primary resize-none font-medium"></textarea>
                                        <div className="space-y-2">
                                            {[1,2,3,4].map((num) => (
                                                <div key={num} className="flex items-center gap-3">
                                                    <input type="radio" name="correctOpt" checked={qForm.correct === (num-1)} onChange={() => setQForm({...qForm, correct: num-1})} className="w-4 h-4 text-brand-primary" />
                                                    <input placeholder={`Option ${num}`} value={qForm[`opt${num}`]} onChange={e => setQForm({...qForm, [`opt${num}`]: e.target.value})} className={`flex-1 p-2.5 text-xs bg-white border rounded-lg outline-none ${qForm.correct === (num-1) ? 'border-emerald-400 ring-2 ring-emerald-50' : 'border-slate-200'}`} />
                                                </div>
                                            ))}
                                        </div>
                                        <Button onClick={handleAddQuestion} color="indigo" className="w-full mt-4 text-xs">Add Question to Pool</Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
};

export default TrainingModuleBuilder;
