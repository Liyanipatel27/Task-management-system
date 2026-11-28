import React from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/common/Button';
import { CheckCircle } from 'lucide-react';

const MeetingThanks = () => {
    const navigate = useNavigate();
    const [isClosed, setIsClosed] = React.useState(false);

    const handleClose = () => {
        setIsClosed(true);
        window.close();
    };

    if (isClosed) {
        return (
            <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-8 text-center">
                <div className="w-16 h-16 bg-emerald-500/20 text-emerald-500 rounded-full flex items-center justify-center mb-6 border border-emerald-500/30">
                    <CheckCircle size={32} />
                </div>
                <h1 className="text-2xl font-bold text-white mb-3">Session Ended</h1>
                <p className="text-zinc-500 text-sm max-w-sm leading-relaxed">
                    Your connection has been closed. You can safely close this tab.
                </p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4 font-sans">
            <div className="bg-white w-full max-w-md rounded-2xl shadow-sm border border-slate-200 overflow-hidden relative">
                
                {/* Close Button */}
                <button 
                    onClick={handleClose}
                    className="absolute top-4 right-4 z-20 p-2 bg-slate-50 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors border border-slate-100"
                    title="Close"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>

                <div className="p-8 text-center">
                    <div className="w-16 h-16 bg-emerald-500 text-white rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/20">
                        <CheckCircle size={32} />
                    </div>
                    
                    <h1 className="text-2xl font-bold text-slate-800 mb-3">
                        Meeting Ended
                    </h1>
                    
                    <div className="bg-slate-50 p-5 rounded-xl border border-slate-100 mb-6">
                        <p className="text-slate-600 text-sm leading-relaxed mb-2">
                            You've successfully left the meeting.
                        </p>
                        <p className="text-slate-400 text-xs">
                            Your session has been safely closed. You may now close this tab.
                        </p>
                    </div>

                    <Button 
                        onClick={handleClose} 
                        color="gray" 
                        variant="outline" 
                        className="w-full py-2.5 text-sm"
                    >
                        Close Tab
                    </Button>

                    <p className="mt-6 text-xs text-slate-300">
                        TMS
                    </p>
                </div>
            </div>
        </div>
    );
};

export default MeetingThanks;
