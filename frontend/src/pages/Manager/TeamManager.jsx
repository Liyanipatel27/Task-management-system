import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  Mail, 
  Shield, 
  Activity, 
  CheckCircle2, 
  Clock,
  ExternalLink
} from 'lucide-react';
import { getManagerTeamAPI, getManagerPerformanceAPI } from '../../services/managerApi';

const TeamManager = () => {
    const [team, setTeam] = useState([]);
    const [performance, setPerformance] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchTeamData();
    }, []);

    const fetchTeamData = async () => {
        setLoading(true);
        try {
            const [t, p] = await Promise.all([
                getManagerTeamAPI(),
                getManagerPerformanceAPI()
            ]);
            setTeam(t);
            setPerformance(p);
        } catch (err) {
            console.error('Failed to load team data');
        } finally {
            setLoading(false);
        }
    };

    const filteredTeam = team.filter(member => 
        member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        member.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) return <div className="p-10 text-center animate-pulse">Syncing team rosters...</div>;

    return (
        <div className="p-6 lg:p-10 space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Active Personnel</h1>
                    <p className="text-slate-500 mt-1">Oversight of operational teams across your projects.</p>
                </div>
                <div className="relative w-full md:w-80">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                        type="text"
                        placeholder="Search team members..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all text-sm font-medium"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredTeam.map((member) => {
                    const stats = performance?.performanceByEmployee?.[member.name] || { total: 0, completed: 0 };
                    const completionRate = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

                    return (
                        <div key={member.id} className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm hover:shadow-xl transition-all group overflow-hidden flex flex-col">
                            <div className="flex items-center gap-4 mb-8">
                                <div className="w-16 h-16 rounded-3xl bg-brand-primary/10 flex items-center justify-center text-brand-primary text-xl font-bold border-4 border-white shadow-lg shadow-brand-primary/20 transition-transform group-hover:rotate-6">
                                    {member.name.charAt(0)}
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-900 leading-tight">{member.name}</h3>
                                    <p className="text-xs text-slate-500 font-medium flex items-center gap-1 mt-1">
                                        <Shield className="w-3 h-3 text-brand-primary" />
                                        {member.role}
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-6 flex-grow">
                                <div className="flex items-center gap-3 p-4 bg-slate-50/50 rounded-2xl border border-slate-100/50">
                                    <Mail className="w-4 h-4 text-slate-400" />
                                    <span className="text-[10px] font-bold text-slate-600 truncate">{member.email}</span>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-4 bg-emerald-50/30 rounded-2xl border border-emerald-100/50 text-center">
                                        <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1">Efficiency</p>
                                        <p className="text-lg font-bold text-emerald-700">{completionRate}%</p>
                                    </div>
                                    <div className="p-4 bg-brand-primary/10/30 rounded-2xl border border-brand-primary/20/50 text-center">
                                        <p className="text-[10px] font-bold text-brand-primary uppercase tracking-widest mb-1">Total Tasks</p>
                                        <p className="text-lg font-bold text-brand-primary">{stats.total}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-8 pt-6 border-t border-slate-50 flex justify-between items-center">
                                <div className="flex items-center gap-2">
                                    <div className={`w-2 h-2 rounded-full ${member.status === 'Active' ? 'bg-emerald-500' : 'bg-slate-300'} animate-pulse`} />
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Available</span>
                                </div>
                                <button className="p-2 text-slate-400 hover:text-brand-primary hover:bg-brand-primary/10 rounded-xl transition-all">
                                    <ExternalLink className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default TeamManager;
