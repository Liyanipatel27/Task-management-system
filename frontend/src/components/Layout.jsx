import React, { useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { CheckSquare, Folder, Calendar, LogOut, Bell, User } from 'lucide-react';

export default function Layout() {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const navItems = [
        { name: 'Tasks', path: '/', icon: <CheckSquare size={20} /> },
        { name: 'Projects', path: '/projects', icon: <Folder size={20} /> },
        { name: 'Meetings', path: '/meetings', icon: <Calendar size={20} /> },
    ];

    return (
        <div className="flex h-screen bg-gray-50 font-sans">
            {/* Sidebar */}
            <div className="w-64 flex-shrink-0 bg-slate-900 border-r border-slate-800 text-slate-300 flex flex-col shadow-2xl z-10">
                <div className="flex h-16 items-center px-6 border-b border-slate-800 bg-slate-950">
                    <div className="w-8 h-8 rounded bg-brand-primary flex items-center justify-center mr-3 shadow-lg shadow-brand-primary/30">
                        <CheckSquare size={18} className="text-white" />
                    </div>
                    <h1 className="text-xl font-bold tracking-tight text-white">TaskMgr</h1>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 py-6">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 px-3">Main Menu</p>
                    <nav className="space-y-1">
                        {navItems.map((item) => {
                            const isActive = location.pathname === item.path;
                            return (
                                <Link 
                                    key={item.name} 
                                    to={item.path} 
                                    className={`flex items-center space-x-3 rounded-lg px-3 py-2.5 transition-all duration-200 ${isActive ? 'bg-brand-primary text-white shadow-md shadow-brand-primary/20' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}
                                >
                                    {item.icon}
                                    <span className="font-medium">{item.name}</span>
                                </Link>
                            )
                        })}
                    </nav>
                </div>
                
                {/* User Profile Footer */}
                <div className="p-4 border-t border-slate-800 bg-slate-950/50">
                    <div className="flex items-center">
                        <div className="h-10 w-10 rounded-full bg-slate-800 flex items-center justify-center">
                            <User size={20} className="text-slate-400" />
                        </div>
                        <div className="ml-3 flex-1 overflow-hidden">
                            <p className="text-sm font-semibold text-white truncate">{user?.name || 'User'}</p>
                            <p className="text-xs font-medium text-slate-500">{user?.role_id === 1 ? 'Admin' : user?.role_id === 2 ? 'Manager' : 'Employee'}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex flex-1 flex-col overflow-hidden bg-gray-50/50 relative">
                <header className="flex h-16 items-center justify-between border-b border-gray-200 bg-white/80 backdrop-blur-md px-8 shadow-sm z-10">
                    <h2 className="text-2xl font-bold tracking-tight text-slate-800">
                        {navItems.find(i => i.path === location.pathname)?.name || 'Dashboard'}
                    </h2>
                    <div className="flex items-center space-x-5">
                        <button className="relative p-2 text-slate-400 hover:text-brand-primary hover:bg-brand-primary/10 rounded-full transition-colors">
                            <Bell size={20} />
                            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-500 border border-white"></span>
                        </button>
                        <div className="h-6 w-px bg-slate-200"></div>
                        <button onClick={handleLogout} className="flex items-center space-x-2 rounded-lg p-2 text-sm font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors">
                            <LogOut size={18} />
                            <span>Sign Out</span>
                        </button>
                    </div>
                </header>

                <main className="flex-1 overflow-y-auto p-8 relative">
                    <div className="max-w-7xl mx-auto">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
}
