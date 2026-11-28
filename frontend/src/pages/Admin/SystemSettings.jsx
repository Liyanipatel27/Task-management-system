import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  Save, 
  RefreshCcw, 
  Globe, 
  Lock, 
  Mail, 
  Bell, 
  Shield, 
  Cpu,
  Database,
  Cloud,
  Layers
} from 'lucide-react';
import { getAdminSettingsAPI, updateAdminSettingAPI } from '../../services/adminApi';

const SystemSettings = () => {
    const [settings, setSettings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        setLoading(true);
        try {
            const data = await getAdminSettingsAPI();
            // If no settings exist, initialize with defaults
            if (data.length === 0) {
                const defaults = [
                    { key: 'app_name', value: 'TMS', type: 'STRING', description: 'The name of the application displayed in the UI.' },
                    { key: 'maintenance_mode', value: 'false', type: 'BOOLEAN', description: 'Enable maintenance mode to restrict access to non-admin users.' },
                    { key: 'session_timeout', value: '3600', type: 'NUMBER', description: 'User session timeout in seconds (e.g., 3600 for 1 hour).' },
                    { key: 'max_upload_size', value: '5242880', type: 'NUMBER', description: 'Maximum file upload size in bytes (e.g., 5MB).' },
                ];
                setSettings(defaults);
            } else {
                setSettings(data);
            }
        } catch (err) {
            console.error('Failed to fetch settings');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdate = async (key, value) => {
        try {
            await updateAdminSettingAPI({ key, value });
            setMessage({ type: 'success', text: `Setting '${key}' updated.` });
            setTimeout(() => setMessage(null), 3000);
        } catch (err) {
            setMessage({ type: 'error', text: `Failed to update '${key}'.` });
        }
    };

    const handleChange = (key, newValue) => {
        setSettings(prev => prev.map(s => s.key === key ? { ...s, value: newValue } : s));
    };

    if (loading) return (
        <div className="p-10 text-center text-slate-400 animate-pulse font-medium">
            Synchronizing global configurations...
        </div>
    );

    return (
        <div className="p-6 lg:p-10 space-y-8 animate-in fade-in duration-500 max-w-6xl mx-auto">
            <div className="flex justify-between items-center bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">System Configuration</h1>
                    <p className="text-slate-500 mt-1">Configure global application behavior and environment parameters.</p>
                </div>
                <div className="w-14 h-14 bg-slate-900 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-slate-200">
                    <Settings className="w-7 h-7" />
                </div>
            </div>

            {message && (
                <div className={`p-4 rounded-2xl border flex items-center gap-3 animate-in slide-in-from-top-2 ${
                    message.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-rose-50 border-rose-100 text-rose-700'
                }`}>
                    <Shield className="w-5 h-5" />
                    <p className="text-sm font-bold">{message.text}</p>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden">
                        <div className="p-6 border-b border-slate-50 flex items-center justify-between">
                            <h2 className="font-bold text-slate-800 flex items-center gap-2">
                                <Cpu className="w-4 h-4 text-brand-primary" />
                                Core Parameters
                            </h2>
                            <button onClick={fetchSettings} className="p-2 hover:bg-slate-50 rounded-lg text-slate-400 transition-all">
                                <RefreshCcw className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="divide-y divide-slate-50">
                            {settings.map((setting) => (
                                <div key={setting.key} className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/30 transition-colors">
                                    <div className="space-y-1 md:max-w-md">
                                        <p className="text-sm font-bold text-slate-900 uppercase tracking-wider text-[10px]">{setting.key.replace(/_/g, ' ')}</p>
                                        <p className="text-xs text-slate-400 leading-relaxed">{setting.description}</p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        {setting.type === 'BOOLEAN' ? (
                                            <button 
                                                onClick={() => {
                                                    const newVal = setting.value === 'true' ? 'false' : 'true';
                                                    handleChange(setting.key, newVal);
                                                    handleUpdate(setting.key, newVal);
                                                }}
                                                className={`w-12 h-6 rounded-full p-1 transition-all ${
                                                    setting.value === 'true' ? 'bg-brand-primary' : 'bg-slate-200'
                                                }`}
                                            >
                                                <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-all transform ${
                                                    setting.value === 'true' ? 'translate-x-6' : 'translate-x-0'
                                                }`} />
                                            </button>
                                        ) : (
                                            <div className="flex gap-2">
                                                <input 
                                                    type="text"
                                                    value={setting.value}
                                                    onChange={(e) => handleChange(setting.key, e.target.value)}
                                                    className="px-4 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold w-40 outline-none focus:bg-white focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary"
                                                />
                                                <button 
                                                    onClick={() => handleUpdate(setting.key, setting.value)}
                                                    className="p-2 bg-slate-900 text-white rounded-xl hover:bg-black transition-all shadow-md shadow-slate-100"
                                                >
                                                    <Save className="w-4 h-4" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="bg-brand-primary p-8 rounded-[32px] shadow-xl shadow-brand-primary/30 text-white space-y-6">
                        <h3 className="text-lg font-bold flex items-center gap-2">
                            <Cloud className="w-5 h-5" />
                            Engine Status
                        </h3>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between p-4 bg-white/10 rounded-2xl border border-white/5">
                                <span className="text-xs font-medium opacity-80">Database Latency</span>
                                <span className="text-sm font-bold">12ms</span>
                            </div>
                            <div className="flex items-center justify-between p-4 bg-white/10 rounded-2xl border border-white/5">
                                <span className="text-xs font-medium opacity-80">Socket Threads</span>
                                <span className="text-sm font-bold">Active (4)</span>
                            </div>
                            <div className="flex items-center justify-between p-4 bg-white/10 rounded-2xl border border-white/5">
                                <span className="text-xs font-medium opacity-80">Last Backup</span>
                                <span className="text-sm font-bold">2h ago</span>
                            </div>
                        </div>
                        <p className="text-[10px] text-brand-primary/20 leading-relaxed italic opacity-70">
                            Warning: Modifying system-level parameters can affect application stability across all connected clients in real-time.
                        </p>
                    </div>

                    <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm space-y-4">
                        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                            <Layers className="w-4 h-4 text-emerald-500" />
                            Module Integrity
                        </h3>
                        <div className="space-y-3">
                            <div className="flex items-center justify-between text-xs p-3 hover:bg-slate-50 rounded-xl transition-all">
                                <span className="font-semibold text-slate-600">RBAC Engine</span>
                                <span className="text-emerald-500 font-bold">Healthy</span>
                            </div>
                            <div className="flex items-center justify-between text-xs p-3 hover:bg-slate-50 rounded-xl transition-all">
                                <span className="font-semibold text-slate-600">Storage API</span>
                                <span className="text-emerald-500 font-bold">Healthy</span>
                            </div>
                            <div className="flex items-center justify-between text-xs p-3 hover:bg-slate-50 rounded-xl transition-all">
                                <span className="font-semibold text-slate-600">Auth Guard</span>
                                <span className="text-emerald-500 font-bold">Healthy</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SystemSettings;
