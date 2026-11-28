import React, { useState, useEffect } from 'react';
import { 
    getAdminRolesAPI, 
    getAdminPermissionsAPI, 
    createAdminRoleAPI, 
    updateAdminRoleAPI, 
    deleteAdminRoleAPI 
} from '../../services/adminApi';
import { Shield, Plus, Edit2, Trash2, Check, X, Info } from 'lucide-react';

const RolePermissionManagement = () => {
    const [roles, setRoles] = useState([]);
    const [permissions, setPermissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingRole, setEditingRole] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        selectedPermissions: []
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [rolesData, permissionsData] = await Promise.all([
                getAdminRolesAPI(),
                getAdminPermissionsAPI()
            ]);
            setRoles(rolesData);
            setPermissions(permissionsData);
        } catch (err) {
            console.error('Failed to fetch RBAC data', err);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (role = null) => {
        if (role) {
            setEditingRole(role);
            setFormData({
                name: role.name,
                description: role.description || '',
                selectedPermissions: role.permissions?.map(p => p.id) || []
            });
        } else {
            setEditingRole(null);
            setFormData({
                name: '',
                description: '',
                selectedPermissions: []
            });
        }
        setShowModal(true);
    };

    const togglePermission = (permId) => {
        setFormData(prev => ({
            ...prev,
            selectedPermissions: prev.selectedPermissions.includes(permId)
                ? prev.selectedPermissions.filter(id => id !== permId)
                : [...prev.selectedPermissions, permId]
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                name: formData.name,
                description: formData.description,
                permissions: formData.selectedPermissions
            };

            if (editingRole) {
                await updateAdminRoleAPI(editingRole.id, payload);
            } else {
                await createAdminRoleAPI(payload);
            }
            setShowModal(false);
            fetchData();
        } catch (err) {
            alert('Failed to save role: ' + (err.response?.data?.error || err.message));
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this role? This might affect users assigned to it.')) return;
        try {
            await deleteAdminRoleAPI(id);
            fetchData();
        } catch (err) {
            alert('Failed to delete role');
        }
    };

    return (
        <div className="p-6 max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
                        <Shield className="text-brand-primary" />
                        Role & Permission Management
                    </h2>
                    <p className="text-slate-500 text-sm mt-1">Configure system access levels and functional permissions</p>
                </div>
                <button 
                    onClick={() => handleOpenModal()}
                    className="flex items-center gap-2 bg-brand-primary hover:bg-brand-primary text-white px-4 py-2.5 rounded-xl transition-all shadow-sm font-medium"
                >
                    <Plus size={18} />
                    Create New Role
                </button>
            </div>

            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="h-64 bg-slate-100 rounded-2xl border border-slate-200"></div>
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {roles.map((role) => (
                        <div key={role.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col">
                            <div className="p-6 flex-grow">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="w-12 h-12 bg-brand-primary/10 rounded-xl flex items-center justify-center text-brand-primary">
                                        <Shield size={24} />
                                    </div>
                                    <div className="flex gap-2">
                                        <button 
                                            onClick={() => handleOpenModal(role)}
                                            className="p-2 text-slate-400 hover:text-brand-primary hover:bg-brand-primary/10 rounded-lg transition-all"
                                        >
                                            <Edit2 size={16} />
                                        </button>
                                        <button 
                                            onClick={() => handleDelete(role.id)}
                                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                                <h3 className="text-lg font-bold text-slate-800 mb-1 capitalize">{role.name}</h3>
                                <p className="text-slate-500 text-sm mb-6 line-clamp-2">{role.description || 'No description provided.'}</p>
                                
                                <div className="space-y-3">
                                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Permissions</p>
                                    <div className="flex flex-wrap gap-2">
                                        {role.permissions?.map(perm => (
                                            <span key={perm.id} className="px-2.5 py-1 bg-slate-50 border border-slate-100 rounded-md text-[11px] font-medium text-slate-600 lowercase">
                                                {perm.name}
                                            </span>
                                        )) || <span className="text-slate-400 text-xs italic">No permissions assigned</span>}
                                    </div>
                                </div>
                            </div>
                            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 rounded-b-2xl flex justify-between items-center">
                                <span className="text-xs font-medium text-slate-500">
                                    {role.permissions?.length || 0} Total Permissions
                                </span>
                                <div className="flex -space-x-2">
                                    <div className="w-6 h-6 rounded-full border-2 border-white bg-slate-200"></div>
                                    <div className="w-6 h-6 rounded-full border-2 border-white bg-slate-300"></div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Role Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                    <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0">
                            <h3 className="text-xl font-bold text-slate-800">
                                {editingRole ? 'Edit Role' : 'Create New Role'}
                            </h3>
                            <button onClick={() => setShowModal(false)} className="p-2 text-slate-400 hover:bg-slate-50 rounded-xl transition-all">
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="flex-grow overflow-y-auto p-6 md:p-8 custom-scrollbar">
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">Role Name</label>
                                    <input 
                                        type="text" 
                                        required
                                        value={formData.name}
                                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary outline-none transition-all placeholder:text-slate-400"
                                        placeholder="e.g. Lead Designer"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">Description</label>
                                    <textarea 
                                        value={formData.description}
                                        onChange={(e) => setFormData({...formData, description: e.target.value})}
                                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary outline-none transition-all h-24 resize-none placeholder:text-slate-400"
                                        placeholder="Briefly describe what this role does..."
                                    />
                                </div>

                                <div>
                                    <div className="flex justify-between items-end mb-4">
                                        <div>
                                            <label className="block text-sm font-semibold text-slate-700">Assign Permissions</label>
                                            <p className="text-xs text-slate-500 mt-1">Select the access levels granted to this role</p>
                                        </div>
                                        <div className="bg-amber-50 text-amber-600 px-3 py-1 rounded-lg text-[10px] font-bold uppercase flex items-center gap-1.5 border border-amber-100">
                                            <Info size={12} />
                                            Selected: {formData.selectedPermissions.length}
                                        </div>
                                    </div>
                                    
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto p-1 custom-scrollbar">
                                        {permissions.map(perm => {
                                            const isSelected = formData.selectedPermissions.includes(perm.id);
                                            return (
                                                <div 
                                                    key={perm.id}
                                                    onClick={() => togglePermission(perm.id)}
                                                    className={`
                                                        p-3 rounded-xl border cursor-pointer transition-all flex items-center gap-3
                                                        ${isSelected 
                                                            ? 'bg-brand-primary/10 border-brand-primary/30 text-brand-primary ring-1 ring-brand-primary/30' 
                                                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'}
                                                    `}
                                                >
                                                    <div className={`
                                                        w-5 h-5 rounded-md flex items-center justify-center transition-all
                                                        ${isSelected ? 'bg-brand-primary text-white' : 'bg-slate-100 text-transparent'}
                                                    `}>
                                                        <Check size={12} strokeWidth={3} />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold capitalize leading-none mb-0.5">{perm.name.replace(':', ' ')}</p>
                                                        <p className="text-[10px] text-slate-500 capitalize">{perm.name.split(':')[0]} Control</p>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </form>

                        <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 sticky bottom-0">
                            <button 
                                onClick={() => setShowModal(false)}
                                className="px-6 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-all"
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={handleSubmit}
                                className="bg-brand-primary hover:bg-brand-primary text-white px-8 py-2.5 rounded-xl transition-all shadow-md font-bold"
                            >
                                {editingRole ? 'Update Role' : 'Create Role'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RolePermissionManagement;
