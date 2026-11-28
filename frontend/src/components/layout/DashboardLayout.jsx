import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import PresenceManager from '../common/PresenceManager';

const DashboardLayout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const closeSidebar = () => setIsSidebarOpen(false);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  }, [navigate]);

  // 30-Minute Idle Timer
  useEffect(() => {
    let idleTimer;
    const idleThreshold = 30 * 60 * 1000;

    const resetTimer = () => {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        handleLogout();
      }, idleThreshold);
    };

    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    events.forEach(name => document.addEventListener(name, resetTimer));
    resetTimer();

    return () => {
      if (idleTimer) clearTimeout(idleTimer);
      events.forEach(name => document.removeEventListener(name, resetTimer));
    };
  }, [handleLogout]);

  return (
    <PresenceManager>
        <div className="flex h-screen bg-slate-50 font-sans overflow-hidden">
        <Sidebar isOpen={isSidebarOpen} closeSidebar={closeSidebar} />

        <div className="flex-1 flex flex-col h-screen overflow-hidden">
            <Navbar toggleSidebar={toggleSidebar} />

            <main className="flex-1 overflow-x-hidden overflow-y-auto bg-slate-50 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl">
                {/* Show Back button only for sub-pages, not main navigation landing pages */}
                {!['/dashboard', '/chat', '/tasks', '/projects', '/meetings', '/daily-planner', '/calendar', '/activities', '/users', '/profile', '/training'].includes(location.pathname) && !location.pathname.startsWith('/training/') && !location.pathname.startsWith('/manager/training') && !location.pathname.startsWith('/tasks/') && (
                <button 
                    onClick={() => navigate(-1)}
                    className="mb-6 flex items-center gap-2 text-slate-400 hover:text-brand-primary transition-colors group"
                >
                    <div className="p-1.5 rounded-lg bg-white border border-slate-200 group-hover:border-brand-primary/20 group-hover:shadow-sm transition-all">
                    <ArrowLeft size={16} />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-widest">Go Back</span>
                </button>
                )}
                {children || <div className="p-8 border-2 border-dashed border-slate-200 rounded-2xl text-center text-slate-400">No content loaded</div>}
            </div>
            </main>
        </div>
        </div>
    </PresenceManager>
  );
};

export default DashboardLayout;
