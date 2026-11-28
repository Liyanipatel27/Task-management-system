import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getPublicMeetingByIdAPI } from '../services/api';
import { AuthContext } from '../contexts/AuthContext';
import Button from '../components/common/Button';
import { Video, User as UserIcon, Calendar, Clock } from 'lucide-react';

const MeetingPublicJoin = () => {
    const { roomId } = useParams();
    const navigate = useNavigate();
    const { user: loggedInUser } = useContext(AuthContext);
    const [meeting, setMeeting] = useState(null);
    const [guestName, setGuestName] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (loggedInUser) {
            navigate(`/meeting/${roomId}`);
            return;
        }

        const fetchMeeting = async () => {
            try {
                const data = await getPublicMeetingByIdAPI(roomId);
                setMeeting(data);
            } catch (err) {
                setError('Meeting not found or invalid link.');
            } finally {
                setLoading(false);
            }
        };
        fetchMeeting();
    }, [roomId, loggedInUser, navigate]);

    const handleJoin = (e) => {
        e.preventDefault();
        if (!guestName.trim()) return;

        const guestUser = {
            id: `guest_${Math.random().toString(36).substr(2, 9)}`,
            name: `${guestName} (Guest)`,
            role: 'GUEST',
            isGuest: true
        };

        localStorage.setItem('user', JSON.stringify(guestUser));
        navigate(`/meeting/${roomId}`);
    };

    if (loading) return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
            <div className="animate-pulse text-brand-primary font-medium text-sm">Loading meeting...</div>
        </div>
    );

    if (error) return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 text-center max-w-md">
                <div className="w-14 h-14 bg-red-50 text-red-500 rounded-xl flex items-center justify-center mx-auto mb-5">
                    <Video size={28} />
                </div>
                <h2 className="text-xl font-bold text-slate-800 mb-2">Link Invalid</h2>
                <p className="text-slate-500 text-sm mb-6">This meeting link doesn't exist or has expired.</p>
                <Button onClick={() => navigate('/')} color="gray" variant="outline" className="w-full py-2.5">Go Home</Button>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4 font-sans">
            <div className="bg-white w-full max-w-md rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-8 text-center">
                    <div className="bg-brand-primary w-14 h-14 rounded-xl flex items-center justify-center text-white mx-auto mb-6 shadow-lg shadow-brand-primary/20">
                        <Video size={28} />
                    </div>
                    
                    <h1 className="text-2xl font-bold text-slate-800 mb-2">
                        {meeting?.title}
                    </h1>
                    
                    <div className="flex items-center justify-center gap-4 mb-8">
                        <div className="flex items-center gap-1.5 text-slate-500 text-sm">
                            <Calendar size={14} className="text-brand-primary" />
                            {meeting?.date}
                        </div>
                        <div className="w-px h-4 bg-slate-200"></div>
                        <div className="flex items-center gap-1.5 text-slate-500 text-sm">
                            <Clock size={14} className="text-emerald-500" />
                            {meeting?.startTime}
                        </div>
                    </div>

                    <form onSubmit={handleJoin} className="space-y-4">
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                                <UserIcon size={16} />
                            </div>
                            <input
                                type="text"
                                value={guestName}
                                onChange={(e) => setGuestName(e.target.value)}
                                placeholder="Enter your name"
                                required
                                className="block w-full pl-10 pr-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm text-slate-700 placeholder:text-slate-400 focus:bg-white focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 transition-colors outline-none"
                            />
                        </div>

                        <Button type="submit" color="brand" className="w-full py-2.5 shadow-lg shadow-brand-primary/20">
                            Join as Guest
                        </Button>
                    </form>

                    <p className="mt-6 text-xs text-slate-400">
                        You're joining as a guest participant
                    </p>
                </div>
            </div>
        </div>
    );
};

export default MeetingPublicJoin;
