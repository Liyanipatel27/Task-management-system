import React, { useState, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

export default function Register() {
    const { register, login } = useContext(AuthContext);
    const navigate = useNavigate();
    
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [roleId, setRoleId] = useState('3');
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await register(name, email, password, parseInt(roleId));
            await login(email, password);
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.msg || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 py-12 px-4">
            <div className="w-full max-w-md">
                {/* Brand */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-12 h-12 bg-brand-primary rounded-xl shadow-lg shadow-brand-primary/20 mb-4">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <h1 className="text-2xl font-bold text-slate-800">Create Account</h1>
                    <p className="text-slate-500 mt-1 text-sm">Join the TMS platform</p>
                </div>

                {/* Card */}
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200/80">
                    {error && (
                        <div className="mb-5 text-sm text-red-600 bg-red-50 p-3 rounded-xl border border-red-100 font-medium">
                            {error}
                        </div>
                    )}
                    
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
                            <input 
                                type="text" value={name} onChange={(e) => setName(e.target.value)}
                                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary outline-none transition-colors text-sm"
                                placeholder="Jane Doe" required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1.5">Email Address</label>
                            <input 
                                type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary outline-none transition-colors text-sm"
                                placeholder="you@company.com" required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1.5">Role</label>
                            <select 
                                value={roleId} onChange={(e) => setRoleId(e.target.value)}
                                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary outline-none transition-colors text-sm cursor-pointer"
                            >
                                <option value="3">Employee</option>
                                <option value="2">Manager</option>
                                <option value="1">Admin</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
                            <input 
                                type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary outline-none transition-colors text-sm"
                                placeholder="••••••••" required minLength={6}
                            />
                            <p className="text-xs text-slate-400 mt-1.5">Must be at least 6 characters.</p>
                        </div>

                        <button 
                            type="submit" disabled={loading}
                            className={`w-full bg-brand-primary hover:bg-brand-primary text-white font-semibold py-2.5 mt-2 rounded-xl shadow-sm transition-colors cursor-pointer ${loading && 'opacity-70 cursor-wait'}`}
                        >
                            {loading ? 'Creating account...' : 'Sign Up'}
                        </button>
                    </form>
                </div>
                
                <p className="mt-6 text-center text-sm text-slate-500">
                    Already have an account?{' '}
                    <Link to="/login" className="text-brand-primary hover:text-brand-primary font-semibold transition-colors">
                        Sign In
                    </Link>
                </p>
            </div>
        </div>
    );
}
