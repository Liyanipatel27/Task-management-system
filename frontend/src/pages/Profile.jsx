import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { getUserProfileAPI, updateUserProfileAPI, updateProfilePhotoAPI } from '../services/api';
import DashboardLayout from '../components/layout/DashboardLayout';
import Button from '../components/common/Button';
import UserAvatar from '../components/common/UserAvatar';
import { User, Mail, Shield, Camera } from 'lucide-react';

const Profile = () => {
    const { user: authUser, login } = useContext(AuthContext);
    const [profile, setProfile] = useState({ name: '', email: '', role: '', status: '' });
    const [formData, setFormData] = useState({ name: '', password: '', confirmPassword: '' });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const data = await getUserProfileAPI();
                setProfile(data);
                setFormData(prev => ({ ...prev, name: data.name }));
            } catch (err) {
                setError('Failed to load profile.');
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, []);

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (formData.password && formData.password !== formData.confirmPassword) {
            return setError('Passwords do not match.');
        }

        setSaving(true);
        try {
            const updateData = { name: formData.name };
            if (formData.password) {
                updateData.password = formData.password;
            }
            const updatedUser = await updateUserProfileAPI(updateData);
            setProfile(prev => ({ ...prev, name: updatedUser.name || formData.name }));
            setSuccess('Profile updated successfully.');
            setFormData(prev => ({ ...prev, password: '', confirmPassword: '' }));
            
            // Re-sync local storage so topbar updates
            const curUserStr = localStorage.getItem('user');
            if(curUserStr) {
               const cur = JSON.parse(curUserStr);
               localStorage.setItem('user', JSON.stringify({...cur, name: formData.name}));
            }
            
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update profile.');
        } finally {
            setSaving(false);
        }
    };
    const handlePhotoChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('profilePhoto', file);

        setSaving(true);
        setError('');
        try {
            const data = await updateProfilePhotoAPI(formData);
            setProfile(prev => ({ ...prev, profilePhoto: data.profilePhoto }));
            setSuccess('Profile photo updated successfully.');
            
            // Re-sync local storage
            const curUserStr = localStorage.getItem('user');
            if(curUserStr) {
               const cur = JSON.parse(curUserStr);
               localStorage.setItem('user', JSON.stringify({...cur, profilePhoto: data.profilePhoto}));
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to upload photo.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <DashboardLayout><div className="p-16 text-center animate-pulse text-slate-400">Loading your profile...</div></DashboardLayout>;

    return (
        <DashboardLayout>
            <div className="max-w-3xl mx-auto py-8">
                <div className="mb-8">
                    <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <User className="text-brand-primary" />
                        My Profile
                    </h2>
                    <p className="text-slate-500 text-sm mt-1">Manage your personal information and security</p>
                </div>

                {error && <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-xl border border-red-100 font-medium text-sm">{error}</div>}
                {success && <div className="mb-6 p-4 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100 font-medium text-sm">{success}</div>}

                <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                    <div className="bg-slate-50 border-b border-slate-200 p-8 text-center flex flex-col items-center">
                        <div className="relative group cursor-pointer mb-4">
                            <UserAvatar user={profile} size="xxl" showName={false} />
                            <label className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                                <Camera className="text-white w-8 h-8" />
                                <input 
                                    type="file" 
                                    className="hidden" 
                                    accept="image/*"
                                    onChange={handlePhotoChange}
                                    disabled={saving}
                                />
                            </label>
                        </div>
                        <h3 className="text-xl font-bold text-slate-800">{profile.name}</h3>
                        <p className="text-slate-500 text-sm uppercase font-semibold tracking-wider mt-1">{profile.role}</p>
                    </div>

                    <form onSubmit={handleSubmit} className="p-8 space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Full Name</label>
                                <div className="relative">
                                    <input 
                                        type="text" 
                                        name="name" 
                                        value={formData.name} 
                                        onChange={handleChange} 
                                        required
                                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary outline-none transition-all font-medium text-slate-700"
                                    />
                                    <User className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Email Address</label>
                                <div className="relative">
                                    <input 
                                        type="email" 
                                        value={profile.email} 
                                        disabled
                                        className="w-full pl-10 pr-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 font-medium cursor-not-allowed"
                                    />
                                    <Mail className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                </div>
                                <p className="text-[10px] text-slate-400 mt-1.5 ml-1">Email cannot be changed directly.</p>
                            </div>
                        </div>

                        <div className="pt-6 border-t border-slate-100">
                            <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                                <Shield className="text-brand-primary w-4 h-4" />
                                Security (Optional)
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">New Password</label>
                                    <input 
                                        type="password" 
                                        name="password" 
                                        value={formData.password} 
                                        onChange={handleChange} 
                                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary outline-none transition-all font-medium"
                                        placeholder="Leave blank to keep unchanged"
                                        minLength="6"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Confirm Password</label>
                                    <input 
                                        type="password" 
                                        name="confirmPassword" 
                                        value={formData.confirmPassword} 
                                        onChange={handleChange} 
                                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary outline-none transition-all font-medium"
                                        placeholder="Confirm new password"
                                        minLength="6"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end pt-6 border-t border-slate-100">
                            <Button type="submit" disabled={saving} color="brand" className="min-w-[140px] shadow-lg shadow-brand-primary/20">
                                {saving ? 'Saving...' : 'Save Changes'}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default Profile;
