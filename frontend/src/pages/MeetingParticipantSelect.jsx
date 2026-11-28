import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUsersAPI } from '../services/api';
import DashboardLayout from '../components/layout/DashboardLayout';
import Button from '../components/common/Button';
import { Search, Users, CheckSquare, Square, ChevronLeft, UserPlus, Info } from 'lucide-react';

const MeetingParticipantSelect = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedIds, setSelectedIds] = useState([]);
    const navigate = useNavigate();

    useEffect(() => {
        // Load All Users
        getUsersAPI().then(data => {
            setUsers(data);
            setLoading(false);
        }).catch(err => {
            console.error('Failed to load users:', err);
            setLoading(false);
        });

        // Load current selection from sessionStorage
        const savedData = sessionStorage.getItem('meeting_form_data');
        if (savedData) {
            try {
                const parsed = JSON.parse(savedData);
                if (parsed.participants) {
                    setSelectedIds(parsed.participants);
                }
            } catch (e) {}
        }
    }, []);

    const toggleUser = (id) => {
        setSelectedIds(prev => 
            prev.includes(id) ? prev.filter(uid => uid !== id) : [...prev, id]
        );
    };

    const handleSelectAll = (deselect = false) => {
        if (deselect) {
            setSelectedIds([]);
        } else {
            setSelectedIds(users.map(u => u.id));
        }
    };

    const handleSave = () => {
        const savedData = sessionStorage.getItem('meeting_form_data');
        if (savedData) {
            try {
                const parsed = JSON.parse(savedData);
                parsed.participants = selectedIds;
                sessionStorage.setItem('meeting_form_data', JSON.stringify(parsed));
            } catch (e) {}
        }
        navigate('/meetings/new');
    };

    const filteredUsers = users.filter(u => 
        u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        u.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <DashboardLayout>
            <div className="max-w-4xl mx-auto pb-12">
                <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm mb-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div>
                            <h2 className="text-3xl font-black text-slate-800 flex items-center gap-4">
                                <UserPlus className="text-brand-primary w-10 h-10" />
                                Workforce Selection
                            </h2>
                            <p className="text-slate-500 mt-2 font-medium">Select all personnel required for this strategic summit.</p>
                        </div>
                        <div className="flex items-center gap-2">
                             <div className="bg-brand-primary/5 px-4 py-2 rounded-2xl border border-brand-primary/10">
                                <span className="text-lg font-black text-brand-primary">{selectedIds.length}</span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-2">Selected</span>
                             </div>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-[40px] border border-slate-200 shadow-sm overflow-hidden min-h-[500px] flex flex-col">
                    <div className="p-6 bg-slate-50/50 border-b border-slate-100 flex flex-col md:flex-row gap-4 items-center justify-between">
                        <div className="relative w-full md:w-96">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                            <input 
                                type="text"
                                placeholder="Search by name or email..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all font-medium"
                            />
                        </div>
                        <div className="flex gap-2 w-full md:w-auto">
                            <button 
                                onClick={() => handleSelectAll(false)}
                                className="flex-1 md:flex-none px-4 py-2 text-[10px] font-black uppercase tracking-widest bg-white border border-slate-200 text-slate-600 hover:border-brand-primary hover:text-brand-primary rounded-xl transition-all shadow-sm"
                            >
                                Select All
                            </button>
                            <button 
                                onClick={() => handleSelectAll(true)}
                                className="flex-1 md:flex-none px-4 py-2 text-[10px] font-black uppercase tracking-widest bg-white border border-slate-200 text-slate-600 hover:text-rose-500 hover:border-rose-200 rounded-xl transition-all shadow-sm"
                            >
                                Deselect All
                            </button>
                        </div>
                    </div>

                    <div className="flex-grow p-6 overflow-y-auto max-h-[600px] custom-scrollbar">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-20 text-slate-400 animate-pulse">
                                <Users size={48} className="mb-4 opacity-20" />
                                <p className="font-bold text-sm">Synchronizing Personnel Database...</p>
                            </div>
                        ) : filteredUsers.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                                <Search size={48} className="mb-4 opacity-20" />
                                <p className="font-bold text-sm">No matching personnel found</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {filteredUsers.map(user => {
                                    const isSelected = selectedIds.includes(user.id);
                                    return (
                                        <div 
                                            key={user.id} 
                                            onClick={() => toggleUser(user.id)}
                                            className={`group flex items-center justify-between p-4 rounded-[30px] border-2 cursor-pointer transition-all ${
                                                isSelected 
                                                ? 'bg-white border-brand-primary shadow-md shadow-brand-primary/10' 
                                                : 'bg-transparent border-slate-100 hover:border-slate-200'
                                            }`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black transition-all ${
                                                    isSelected ? 'bg-brand-primary text-white pill-shadow' : 'bg-slate-100 text-slate-400'
                                                }`}>
                                                    {user.name.charAt(0)}
                                                </div>
                                                <div className="min-w-0">
                                                    <span className={`text-sm font-bold block truncate ${isSelected ? 'text-slate-900' : 'text-slate-600'}`}>
                                                        {user.name}
                                                    </span>
                                                    <span className="text-[10px] font-medium text-slate-400 block truncate">
                                                        {user.email}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className={`transition-all ${isSelected ? 'text-brand-primary scale-110' : 'text-slate-200'}`}>
                                                {isSelected ? <CheckSquare size={20} /> : <Square size={20} />}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="p-8 bg-slate-50 border-t border-slate-100 flex flex-col md:flex-row items-center justify-between gap-6">
                        <div className="flex items-start gap-3 max-w-lg">
                            <div className="w-10 h-10 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary shrink-0">
                                <Info size={18} />
                            </div>
                            <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                                Personnel selected here will be added to the synchronization registry. They will receive invites and automatic conflict checks upon deployment.
                            </p>
                        </div>
                        <Button 
                            onClick={handleSave}
                            color="brand" 
                            className="w-full md:w-64 py-5 rounded-[25px] font-black shadow-xl shadow-brand-primary/20 hover:scale-105 active:scale-95 transition-all"
                        >
                            FINALIZE SELECTION
                        </Button>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default MeetingParticipantSelect;
