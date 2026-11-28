import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserPlus, 
  Search, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  Key, 
  Shield, 
  CheckCircle, 
  XCircle,
  Mail,
  Filter
} from 'lucide-react';
import { getAdminUsersAPI, updateAdminUserAPI, deleteAdminUserAPI, resetAdminPasswordAPI, createAdminUserAPI, getAdminUserTrainingStatsAPI } from '../../services/adminApi';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [showModal, setShowModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [formData, setFormData] = useState({ name: '', email: '', role: 'Employee', password: '' });
  const [trainingStats, setTrainingStats] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const data = await getAdminUsersAPI();
      setUsers(data);
    } catch (err) {
      console.error('Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      if (selectedUser) {
        await updateAdminUserAPI(selectedUser.id, formData);
      } else {
        await createAdminUserAPI(formData);
      }
      setShowModal(false);
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.error || 'Operation failed');
    }
  };

  const openEditModal = async (user) => {
    setSelectedUser(user);
    setFormData({ name: user.name, email: user.email, role: user.role, password: '' });
    setShowModal(true);
    setTrainingStats(null);
    try {
        const stats = await getAdminUserTrainingStatsAPI(user.id);
        setTrainingStats(stats || []);
    } catch (e) {
        setTrainingStats([]);
    }
  };

  const handleToggleActive = async (user) => {
    try {
      await updateAdminUserAPI(user.id, { isActive: !user.isActive });
      fetchUsers();
    } catch (err) {
      console.error('Failed to toggle active status');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        await deleteAdminUserAPI(id);
        fetchUsers();
      } catch (err) {
        console.error('Failed to delete user');
      }
    }
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch = u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         u.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'All' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="p-6 lg:p-10 space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">User Management</h1>
          <p className="text-slate-500 mt-1">Manage personnel, roles, and access controls.</p>
        </div>
        <button 
          onClick={() => { setSelectedUser(null); setFormData({ name: '', email: '', role: 'Employee', password: '' }); setShowModal(true); }}
          className="flex items-center gap-2 bg-brand-primary hover:opacity-90 text-white px-5 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-brand-primary/20 h-[44px]"
        >
          <UserPlus className="w-4 h-4" />
          Add New User
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input 
            type="text" 
            placeholder="Search by name or email..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all h-[44px]"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select 
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="bg-slate-50 border border-slate-100 rounded-xl text-sm font-semibold px-4 py-2.5 outline-none focus:ring-4 focus:ring-brand-primary/10 h-[44px]"
          >
            <option>All</option>
            <option>Admin</option>
            <option>Manager</option>
            <option>Employee</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          {(() => {
            const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
            const startIndex = (currentPage - 1) * itemsPerPage;
            const paginatedUsers = filteredUsers.slice(startIndex, startIndex + itemsPerPage);

            return (
              <>
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-100">
                      <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">User</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Role</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Account</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {paginatedUsers.length === 0 ? (
                        <tr>
                            <td colSpan="5" className="px-6 py-10 text-center text-slate-400 italic text-sm">No users found.</td>
                        </tr>
                    ) : (
                        paginatedUsers.map((user) => (
                            <tr key={user.id} className="hover:bg-slate-50/50 transition-colors group">
                            <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary font-bold">
                                    {user.name.charAt(0)}
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-slate-800">{user.name}</p>
                                    <p className="text-xs text-slate-500">{user.email}</p>
                                </div>
                                </div>
                            </td>
                            <td className="px-6 py-4">
                                <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                                user.role === 'Admin' ? 'bg-brand-primary/10 text-brand-primary' :
                                user.role === 'Manager' ? 'bg-amber-50 text-amber-600' :
                                'bg-slate-50 text-slate-600'
                                }`}>
                                {user.role}
                                </span>
                            </td>
                            <td className="px-6 py-4">
                                <div className="flex items-center gap-1.5">
                                <span className={`w-2 h-2 rounded-full ${user.status === 'Online' ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
                                <span className="text-xs font-semibold text-slate-600">{user.status}</span>
                                </div>
                            </td>
                            <td className="px-6 py-4">
                                <button 
                                onClick={() => handleToggleActive(user)}
                                className={`flex items-center gap-1 text-xs font-bold ${user.isActive ? 'text-emerald-600' : 'text-rose-600'}`}
                                >
                                {user.isActive ? <CheckCircle className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                                {user.isActive ? 'Active' : 'Disabled'}
                                </button>
                            </td>
                            <td className="px-6 py-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                <button onClick={() => openEditModal(user)} className="p-2 hover:bg-white hover:shadow-md rounded-lg text-slate-400 hover:text-brand-primary transition-all" title="Edit User">
                                    <Edit2 className="w-4 h-4" />
                                </button>
                                <button className="p-2 hover:bg-white hover:shadow-md rounded-lg text-slate-400 hover:text-amber-600 transition-all" title="Reset Password" onClick={() => {
                                    const newPass = prompt('Enter new password:');
                                    if (newPass) resetAdminPasswordAPI(user.id, newPass).then(() => alert('Success'));
                                }}>
                                    <Key className="w-4 h-4" />
                                </button>
                                <button className="p-2 hover:bg-white hover:shadow-md rounded-lg text-slate-400 hover:text-rose-600 transition-all" title="Delete User" onClick={() => handleDelete(user.id)}>
                                    <Trash2 className="w-4 h-4" />
                                </button>
                                </div>
                            </td>
                            </tr>
                        ))
                    )}
                  </tbody>
                </table>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between px-6 py-4 bg-slate-50/50 border-t border-slate-100">
                        <p className="text-xs text-slate-500 font-medium">
                            Showing <span className="text-slate-900 font-bold">{startIndex + 1}</span> to <span className="text-slate-900 font-bold">{Math.min(startIndex + itemsPerPage, filteredUsers.length)}</span> of <span className="text-slate-900 font-bold">{filteredUsers.length}</span> members
                        </p>
                        <div className="flex items-center gap-2">
                            <button 
                                disabled={currentPage === 1}
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-white disabled:opacity-30 transition-all"
                            >
                                Previous
                            </button>
                            <div className="flex items-center gap-1">
                                {[...Array(totalPages)].map((_, i) => (
                                    <button 
                                        key={i}
                                        onClick={() => setCurrentPage(i + 1)}
                                        className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${currentPage === i + 1 ? 'bg-brand-primary text-white shadow-md' : 'text-slate-500 hover:bg-white'}`}
                                    >
                                        {i + 1}
                                    </button>
                                ))}
                            </div>
                            <button 
                                disabled={currentPage === totalPages}
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-white disabled:opacity-30 transition-all"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
              </>
            );
          })()}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className={`bg-white rounded-3xl w-full ${selectedUser ? 'max-w-4xl' : 'max-w-lg'} shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100 flex flex-col max-h-[90vh]`}>
                <div className="px-8 py-6 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between shrink-0">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">{selectedUser ? 'User Details & Access' : 'Add New User'}</h2>
                        <p className="text-xs text-slate-500 mt-0.5">{selectedUser ? 'View training progress and update role' : 'Fill in to create a new organization member'}</p>
                    </div>
                    <button onClick={() => setShowModal(false)} className="p-2 hover:bg-white hover:shadow-md rounded-xl text-slate-400 hover:text-slate-600 transition-all">
                        <XCircle className="w-5 h-5" />
                    </button>
                </div>
                
                <div className="flex flex-col md:flex-row flex-1 overflow-y-auto">
                    <form onSubmit={handleFormSubmit} className="p-8 space-y-5 flex-1 border-r border-slate-100">
                        <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Full Name</label>
                            <input 
                                required
                                type="text" 
                                value={formData.name}
                                onChange={(e) => setFormData({...formData, name: e.target.value})}
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all font-medium"
                                placeholder="Jane Doe"
                            />
                        </div>
                        
                        <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Email Address</label>
                            <input 
                                required
                                type="email" 
                                value={formData.email}
                                onChange={(e) => setFormData({...formData, email: e.target.value})}
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all font-medium"
                                placeholder="jane@example.com"
                            />
                        </div>

                        {!selectedUser && (
                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Initial Password</label>
                                <input 
                                    required
                                    type="password" 
                                    value={formData.password}
                                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all font-medium"
                                    placeholder="••••••••"
                                />
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Organization Role</label>
                            <select 
                                value={formData.role}
                                onChange={(e) => setFormData({...formData, role: e.target.value})}
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all font-bold cursor-pointer"
                            >
                                <option value="Employee">Employee</option>
                                <option value="Manager">Manager</option>
                                <option value="Admin">Admin</option>
                            </select>
                        </div>

                        <div className="pt-4 flex gap-3">
                            <button 
                                type="button"
                                onClick={() => setShowModal(false)}
                                className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl transition-all"
                            >
                                Cancel
                            </button>
                            <button 
                                type="submit"
                                className="flex-1 py-3 bg-brand-primary hover:opacity-90 text-white font-bold rounded-xl transition-all shadow-lg shadow-brand-primary/20"
                            >
                                {selectedUser ? 'Save Changes' : 'Create User'}
                            </button>
                        </div>
                    </form>

                    {selectedUser && (
                        <div className="flex-1 p-8 bg-slate-50/30">
                            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest mb-4">Training Progress</h3>
                            
                            {!trainingStats ? (
                                <div className="text-center py-10 animate-pulse text-slate-400 text-xs font-bold uppercase tracking-widest">
                                    Loading stats...
                                </div>
                            ) : trainingStats.length === 0 ? (
                                <div className="text-center py-10 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center bg-white">
                                    <Shield className="w-8 h-8 text-slate-300 mb-2" />
                                    <p className="text-sm font-bold text-slate-400">No training modules started</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {trainingStats.map((prog) => (
                                        <div key={prog.id} className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
                                            <div className="flex items-center justify-between mb-2">
                                                <h4 className="font-bold text-slate-800 text-sm tracking-tight">{prog.module?.title || 'Unknown Module'}</h4>
                                                <span className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${
                                                    prog.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                                                }`}>
                                                    {prog.status}
                                                </span>
                                            </div>
                                            {(prog.highestScore !== null && prog.highestScore > 0) && (
                                                <div className="mt-3 flex items-center justify-between text-xs pt-3 border-t border-slate-100">
                                                    <span className="font-bold text-slate-500 uppercase tracking-wider">Quiz Score</span>
                                                    <span className={`font-black ${prog.highestScore >= (prog.module?.quiz?.passPercentage || 80) ? 'text-emerald-500' : 'text-slate-600'}`}>{prog.highestScore}%</span>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
