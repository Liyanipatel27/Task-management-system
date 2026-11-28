import React, { useState } from 'react';
import { 
  Megaphone, 
  Send, 
  AlertTriangle, 
  Info, 
  CheckCircle, 
  Zap,
  Clock,
  History,
  Trash2
} from 'lucide-react';
import { broadcastMessageAPI } from '../../services/adminApi';

const BroadcastTool = () => {
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    type: 'INFO',
    expiresAt: ''
  });
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      await broadcastMessageAPI(formData);
      setStatus({ type: 'success', message: 'Message broadcasted successfully!' });
      setFormData({ title: '', message: '', type: 'INFO', expiresAt: '' });
    } catch (err) {
      setStatus({ type: 'error', message: 'Failed to broadcast message.' });
    } finally {
      setLoading(false);
    }
  };

  const types = [
    { id: 'INFO', label: 'Information', icon: Info, color: 'text-brand-primary bg-brand-primary/10 border-brand-primary/20', active: 'bg-brand-primary text-white border-brand-primary' },
    { id: 'SUCCESS', label: 'Success', icon: CheckCircle, color: 'text-emerald-600 bg-emerald-50 border-emerald-100', active: 'bg-emerald-600 text-white border-emerald-600' },
    { id: 'WARNING', label: 'Warning', icon: AlertTriangle, color: 'text-amber-600 bg-amber-50 border-amber-100', active: 'bg-amber-600 text-white border-amber-600' },
    { id: 'URGENT', label: 'Urgent', icon: Zap, color: 'text-rose-600 bg-rose-50 border-rose-100', active: 'bg-rose-600 text-white border-rose-600' },
  ];

  return (
    <div className="p-6 lg:p-10 space-y-8 animate-in fade-in duration-500 max-w-5xl mx-auto">
      <div className="flex justify-between items-center bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">System Broadcast</h1>
          <p className="text-slate-500 mt-1">Send immediate, system-wide notifications to all employees.</p>
        </div>
        <div className="w-14 h-14 bg-brand-primary/10 rounded-2xl flex items-center justify-center text-brand-primary border border-brand-primary/20 shadow-inner">
          <Megaphone className="w-7 h-7" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSubmit} className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm space-y-6">
            <div className="space-y-4">
              <label className="text-sm font-bold text-slate-700 block ml-1 uppercase tracking-wider text-[10px]">1. Notification Severity</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {types.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFormData({ ...formData, type: t.id })}
                    className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all text-center ${
                      formData.type === t.id ? t.active : `bg-white border-slate-100 text-slate-500 hover:bg-slate-50`
                    }`}
                  >
                    <t.icon className="w-5 h-5" />
                    <span className="text-[10px] font-bold uppercase tracking-tighter">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4 pt-4">
              <label className="text-sm font-bold text-slate-700 block ml-1 uppercase tracking-wider text-[10px]">2. Broadcast Content</label>
              <input 
                type="text"
                placeholder="Message Title (e.g., System Maintenance)"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm outline-none focus:bg-white focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all font-medium"
              />
              <textarea 
                placeholder="Write your broadcast message here..."
                rows="5"
                required
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-3xl text-sm outline-none focus:bg-white focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all font-medium resize-none"
              ></textarea>
            </div>

            <div className="flex flex-col md:flex-row gap-6 pt-4">
                <div className="flex-1 space-y-3">
                    <label className="text-sm font-bold text-slate-700 block ml-1 uppercase tracking-wider text-[10px]">3. Expiration (Optional)</label>
                    <div className="relative">
                        <Clock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                        <input 
                            type="datetime-local"
                            value={formData.expiresAt}
                            onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                            className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-brand-primary/10"
                        />
                    </div>
                </div>
                <div className="flex items-end">
                    <button 
                        disabled={loading}
                        className="w-full md:w-auto px-8 py-3.5 bg-slate-900 border border-slate-800 hover:bg-black text-white rounded-2xl font-bold flex items-center justify-center gap-3 transition-all hover:shadow-xl hover:shadow-brand-primary/20 disabled:opacity-50"
                    >
                        {loading ? 'Transmitting...' : (
                            <>
                                <Send className="w-4 h-4" />
                                Transmit Message
                            </>
                        )}
                    </button>
                </div>
            </div>

            {status && (
                <div className={`p-4 rounded-2xl border flex items-center gap-3 animate-in slide-in-from-top-2 ${
                    status.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-rose-50 border-rose-100 text-rose-700'
                }`}>
                    {status.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                    <p className="text-sm font-bold">{status.message}</p>
                </div>
            )}
          </form>
        </div>

        <div className="space-y-6">
            <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-brand-primary" />
                    Live Preview
                </h3>
                <div className={`p-5 rounded-3xl border shadow-lg shadow-slate-100/50 space-y-3 transition-all ${
                    types.find(t => t.id === formData.type)?.color || 'bg-white border-slate-100'
                }`}>
                    <div className="flex justify-between items-start">
                        <span className="text-[10px] font-black uppercase tracking-widest opacity-60">System Notification</span>
                        <div className="w-2 h-2 rounded-full bg-current animate-pulse"></div>
                    </div>
                    <div>
                        <h4 className="font-bold text-sm leading-tight">{formData.title || 'Notification Title'}</h4>
                        <p className="text-xs mt-1 leading-relaxed opacity-80">{formData.message || 'The content of your broadcast will appear here exactly as typed.'}</p>
                    </div>
                    <div className="pt-2 flex justify-end">
                        <button className="px-3 py-1 bg-white/20 hover:bg-white/40 rounded-lg text-[10px] font-bold backdrop-blur-sm transition-all">
                            Dismiss
                        </button>
                    </div>
                </div>
                <p className="text-[10px] text-slate-400 p-2 italic">
                    Note: Broadcasts are visible to all authenticated users in real-time across the platform.
                </p>
            </div>

            <div className="bg-brand-primary p-6 rounded-[32px] shadow-xl shadow-brand-primary/30 text-white space-y-4">
                <h3 className="text-sm font-bold flex items-center gap-2">
                    <History className="w-4 h-4" />
                    Quick Templates
                </h3>
                <div className="space-y-2">
                    <button 
                        onClick={() => setFormData({ ...formData, title: 'Scheduled Maintenance', message: 'System will be unavailable for 30 minutes starting at 11:00 PM for critical updates.', type: 'WARNING' })}
                        className="w-full text-left p-3 bg-white/10 hover:bg-white/20 rounded-xl transition-all border border-white/5"
                    >
                        <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">Maintenance</p>
                        <p className="text-xs font-semibold">Scheduled Downtime</p>
                    </button>
                    <button 
                         onClick={() => setFormData({ ...formData, title: 'Quarterly Town Hall', message: 'Everyone is requested to join the conference room at 2:00 PM for the quarterly briefing.', type: 'INFO' })}
                        className="w-full text-left p-3 bg-white/10 hover:bg-white/20 rounded-xl transition-all border border-white/5"
                    >
                        <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">General</p>
                        <p className="text-xs font-semibold">Company Gathering</p>
                    </button>
                    <button 
                         onClick={() => setFormData({ ...formData, title: 'Critical Security Patch', message: 'Please log out and log back in to apply the latest security updates to your session.', type: 'URGENT' })}
                        className="w-full text-left p-3 bg-white/10 hover:bg-white/20 rounded-xl transition-all border border-white/5"
                    >
                        <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">Urgent</p>
                        <p className="text-xs font-semibold">Security Protocol</p>
                    </button>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default BroadcastTool;
