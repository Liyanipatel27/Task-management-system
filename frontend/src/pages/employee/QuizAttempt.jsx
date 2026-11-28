import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getTrainingQuizAttemptAPI, submitTrainingQuizAttemptAPI } from '../../services/api';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Button from '../../components/common/Button';
import { CheckCircle, XCircle, ArrowRight } from 'lucide-react';

const QuizAttempt = () => {
    const { id } = useParams(); // moduleId
    const navigate = useNavigate();
    const [quizData, setQuizData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [answers, setAnswers] = useState({}); // { questionId: selectedIndex }
    const [result, setResult] = useState(null); // { passed, scorePercentage, correct, total }

    useEffect(() => {
        getTrainingQuizAttemptAPI(id).then(data => {
            setQuizData(data);
            setLoading(false);
        }).catch(() => {
            alert('Failed to load quiz');
            setLoading(false);
        });
    }, [id]);

    const handleSelect = (qId, optIdx) => {
        setAnswers(prev => ({ ...prev, [qId]: optIdx }));
    };

    const handleSubmit = async () => {
        if (!quizData) return;
        const totalQ = quizData.questions.length;
        if (Object.keys(answers).length < totalQ) {
            if(!window.confirm('You have unanswered questions. Submit anyway?')) return;
        }

        try {
            const formattedAnswers = Object.entries(answers).map(([qId, idx]) => ({
                questionId: parseInt(qId),
                selectedOptionIndex: idx
            }));
            const res = await submitTrainingQuizAttemptAPI(id, formattedAnswers);
            setResult(res);
        } catch (e) {
            alert('Failed to submit quiz');
        }
    };

    if (loading) return <DashboardLayout><div className="p-10 text-center animate-pulse text-slate-400">Preparing assessment...</div></DashboardLayout>;
    if (!quizData) return <DashboardLayout><div className="p-10 text-center text-red-500">Quiz setup not found for this module.</div></DashboardLayout>;

    if (result) {
        return (
            <DashboardLayout>
                <div className="max-w-3xl mx-auto mt-10">
                    <div className={`p-10 rounded-[3rem] text-center border-4 shadow-2xl ${result.passed ? 'bg-emerald-50 border-emerald-500 shadow-emerald-500/20' : 'bg-rose-50 border-rose-500 shadow-rose-500/20'}`}>
                        <div className="flex justify-center mb-6">
                            {result.passed ? <CheckCircle size={80} className="text-emerald-500" /> : <XCircle size={80} className="text-rose-500" />}
                        </div>
                        <h2 className={`text-4xl font-black uppercase tracking-tight mb-2 ${result.passed ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {result.passed ? 'Module Passed!' : 'Assessment Failed'}
                        </h2>
                        <p className="text-lg font-bold text-slate-600 mb-8 uppercase tracking-widest">
                            Score: {result.scorePercentage.toFixed(1)}% <span className="opacity-50">({result.correct}/{result.total})</span>
                        </p>

                        <div className="space-y-4">
                            {result.passed ? (
                                <Button onClick={() => navigate('/training')} color="green" className="px-10 py-4 font-black uppercase tracking-widest rounded-2xl">
                                    Return to Training Hub <ArrowRight className="inline ml-2" size={18} />
                                </Button>
                            ) : (
                                <div className="flex justify-center gap-4">
                                    <Button onClick={() => window.location.reload()} color="red" className="px-8 py-3 font-bold">Retry Quiz</Button>
                                    <Button onClick={() => navigate(`/training/module/${id}`)} color="gray" variant="outline" className="px-8 py-3 font-bold">Review Materials</Button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="bg-white p-8 rounded-[2rem] border border-brand-primary/20 shadow-xl shadow-brand-primary/5 text-center">
                    <h1 className="text-3xl font-black text-slate-800 uppercase tracking-tight mb-2">{quizData.quiz.title}</h1>
                    <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Passing Criteria: {quizData.quiz.passPercentage}%</p>
                </div>

                <div className="space-y-6">
                    {quizData.questions.map((q, idx) => {
                        const opts = typeof q.options === 'string' ? JSON.parse(q.options) : q.options;
                        return (
                            <div key={q.id} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-2 h-full bg-slate-200"></div>
                                <h3 className="text-lg font-bold text-slate-800 mb-5 pl-4">{idx + 1}. {q.question}</h3>
                                <div className="space-y-2 pl-4">
                                    {opts.map((o, i) => (
                                        <label key={i} className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${answers[q.id] === i ? 'bg-indigo-50 border-indigo-500' : 'bg-slate-50 border-slate-100 hover:border-indigo-200'}`}>
                                            <input 
                                                type="radio" 
                                                name={`q-${q.id}`} 
                                                className="w-5 h-5 text-indigo-600 focus:ring-indigo-500"
                                                checked={answers[q.id] === i}
                                                onChange={() => handleSelect(q.id, i)}
                                            />
                                            <span className="font-semibold text-slate-700">{o}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="pt-8 flex justify-end pb-20">
                    <Button onClick={handleSubmit} color="indigo" className="px-12 py-4 text-lg font-black uppercase tracking-widest shadow-xl shadow-indigo-500/30 rounded-full">
                        Submit Answers
                    </Button>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default QuizAttempt;
