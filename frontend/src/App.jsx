import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';

// Import Pages
import Login from './pages/Login';
import Signup from './pages/Signup';
import TaskCreate from './pages/TaskCreate';
import TaskList from './pages/TaskList';
import TaskDetails from './pages/TaskDetails';
import ProjectCreate from './pages/ProjectCreate';
import ProjectList from './pages/ProjectList';
import ProjectDetails from './pages/ProjectDetails';
import ActivityLog from './pages/ActivityLog';
import MeetingCreate from './pages/MeetingCreate';
import MeetingList from './pages/MeetingList';
import MeetingDetails from './pages/MeetingDetails';
import MeetingRoom from './pages/MeetingRoom';
import MeetingPublicJoin from './pages/MeetingPublicJoin';
import MeetingThanks from './pages/MeetingThanks';
import Users from './pages/Users';
import Dashboard from './pages/Dashboard';
import Notifications from './pages/Notifications';
import EmployeeCalendar from './pages/employee/Calendar';
import Profile from './pages/Profile';
import DailyReport from './pages/Admin/DailyReport';
import Chat from './pages/Chat';
import MeetingParticipantSelect from './pages/MeetingParticipantSelect';

// Import Layout
import DashboardLayout from './components/layout/DashboardLayout';
import NotificationManager from './components/common/NotificationManager';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  const userJSON = localStorage.getItem('user');
  const location = useLocation();
  let isGuest = false;
  
  if (userJSON) {
    try {
      const user = JSON.parse(userJSON);
      isGuest = !!user.isGuest;
    } catch (e) {}
  }

  // If not logged in and not a guest, bounce to login
  if (!token && !isGuest) {
    return <Navigate to="/login" replace />;
  }

  // Safety: If guest (no token), only allow meeting room access
  const isMeetingRoom = location.pathname.startsWith('/meeting/') || 
                        location.pathname.startsWith('/meetings/room/');
  
  if (isGuest && !token && !isMeetingRoom) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// Manager Protected Route (Now accessible to all authenticated users)
const ManagerRoute = ({ children }) => {
  const userStr = localStorage.getItem('user');
  let role = '';
  if (userStr) {
    try { role = JSON.parse(userStr).role; } catch(e){}
  }
  
  if (role !== 'Admin' && role !== 'Manager') {
    return <Navigate to="/dashboard" replace />;
  }
  return <ProtectedRoute>{children}</ProtectedRoute>;
};

// Admin Protected Route (Restricted to Admins only)
const AdminRoute = ({ children }) => {
  const userStr = localStorage.getItem('user');
  let role = '';
  if (userStr) {
    try { role = JSON.parse(userStr).role; } catch(e){}
  }
  
  if (role !== 'Admin') {
    return <Navigate to="/dashboard" replace />;
  }
  return <ProtectedRoute>{children}</ProtectedRoute>;
};

// Import Admin Pages
import AdminDashboard from './pages/Admin/AdminDashboard';
import UserManagement from './pages/Admin/UserManagement';
import SystemMonitoring from './pages/Admin/SystemMonitoring';
import ActivityLogViewer from './pages/Admin/ActivityLogViewer';
import SecurityPanel from './pages/Admin/SecurityPanel';
import RolePermissionManagement from './pages/Admin/RolePermissionManagement';
import BroadcastTool from './pages/Admin/BroadcastTool';
import SystemSettings from './pages/Admin/SystemSettings';

// Import Manager Pages
import ManagerDashboard from './pages/Manager/ManagerDashboard';
import ProjectManager from './pages/Manager/ProjectManager';
import TaskManager from './pages/Manager/TaskManager';
import TeamManager from './pages/Manager/TeamManager';
import MeetingHub from './pages/Manager/MeetingHub';
import CalendarView from './pages/Manager/CalendarView';

// Import Training Pages
import TrainingHub from './pages/Manager/TrainingHub';
import TrainingModuleBuilder from './pages/Manager/TrainingModuleBuilder';
import TrainingPortal from './pages/employee/TrainingPortal';
import ModuleViewer from './pages/employee/ModuleViewer';
import MaterialViewer from './pages/employee/MaterialViewer';
import QuizAttempt from './pages/employee/QuizAttempt';

import { AuthProvider } from './contexts/AuthContext';

function App() {
  return (
    <AuthProvider>
      <Router>
        <NotificationManager />
        <Routes>
          {/* Default route pushes user to Login */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          
          {/* Authentication Pages */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Navigate to="/login" replace />} />

          {/* Public Join Page (No ProtectedRoute) */}
          <Route path="/meeting/p/:roomId" element={<MeetingPublicJoin />} />
          <Route path="/meeting/thanks" element={<MeetingThanks />} />

          {/* Dashboard Protected Routes */}
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/projects" element={<ProtectedRoute><ProjectList /></ProtectedRoute>} />
          <Route path="/projects/new" element={<ManagerRoute><ProjectCreate /></ManagerRoute>} />
          <Route path="/projects/:id" element={<ProtectedRoute><ProjectDetails /></ProtectedRoute>} />
          <Route path="/meetings" element={<ProtectedRoute><MeetingList /></ProtectedRoute>} />
          <Route path="/meetings/new" element={<ProtectedRoute><MeetingCreate /></ProtectedRoute>} />
          <Route path="/meetings/new/select-participants" element={<ProtectedRoute><MeetingParticipantSelect /></ProtectedRoute>} />
          <Route path="/meetings/:id" element={<ProtectedRoute><MeetingDetails /></ProtectedRoute>} />
          <Route path="/meeting/:roomId" element={<ProtectedRoute><MeetingRoom /></ProtectedRoute>} />
          <Route path="/meetings/room/:roomId" element={<ProtectedRoute><MeetingRoom /></ProtectedRoute>} />
          <Route path="/users" element={
            <ProtectedRoute>
              {(() => {
                const userStr = localStorage.getItem('user');
                let role = '';
                if(userStr) {
                  try { role = JSON.parse(userStr).role; } catch(e){}
                }
                return role === 'Admin' ? <DashboardLayout><UserManagement /></DashboardLayout> : <Users />;
              })()}
            </ProtectedRoute>
          } />
          <Route path="/tasks" element={<ProtectedRoute><TaskList /></ProtectedRoute>} />
          <Route path="/tasks/new" element={<ProtectedRoute><TaskCreate /></ProtectedRoute>} />
          <Route path="/tasks/:id" element={<ProtectedRoute><TaskDetails /></ProtectedRoute>} />
          <Route path="/activities" element={<ManagerRoute><ActivityLog /></ManagerRoute>} />
          <Route path="/calendar" element={<ProtectedRoute><EmployeeCalendar /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/chat" element={<ProtectedRoute><Chat /></ProtectedRoute>} />
          <Route path="/notifications" element={<Navigate to="/dashboard" replace />} />
         <Route path="/admin/daily-reports" element={<ManagerRoute><DailyReport /></ManagerRoute>} />

          {/* Admin Panel Routes */}
          <Route path="/admin" element={<AdminRoute><DashboardLayout><AdminDashboard /></DashboardLayout></AdminRoute>} />
          <Route path="/admin/users" element={<AdminRoute><DashboardLayout><UserManagement /></DashboardLayout></AdminRoute>} />
          <Route path="/admin/monitoring" element={<AdminRoute><DashboardLayout><SystemMonitoring /></DashboardLayout></AdminRoute>} />
          <Route path="/admin/logs" element={<AdminRoute><DashboardLayout><ActivityLogViewer /></DashboardLayout></AdminRoute>} />
          <Route path="/admin/security" element={<AdminRoute><DashboardLayout><SecurityPanel /></DashboardLayout></AdminRoute>} />
          <Route path="/admin/roles" element={<AdminRoute><DashboardLayout><RolePermissionManagement /></DashboardLayout></AdminRoute>} />
          <Route path="/admin/broadcast" element={<AdminRoute><DashboardLayout><BroadcastTool /></DashboardLayout></AdminRoute>} />
          <Route path="/admin/settings" element={<AdminRoute><DashboardLayout><SystemSettings /></DashboardLayout></AdminRoute>} />

          {/* Manager Module Routes */}
          <Route path="/manager" element={<ManagerRoute><DashboardLayout><ManagerDashboard /></DashboardLayout></ManagerRoute>} />
          <Route path="/manager/projects" element={<ManagerRoute><DashboardLayout><ProjectManager /></DashboardLayout></ManagerRoute>} />
          <Route path="/manager/tasks" element={<ManagerRoute><DashboardLayout><TaskManager /></DashboardLayout></ManagerRoute>} />
          <Route path="/manager/team" element={<ManagerRoute><DashboardLayout><TeamManager /></DashboardLayout></ManagerRoute>} />
          <Route path="/manager/meetings" element={<ManagerRoute><DashboardLayout><MeetingHub /></DashboardLayout></ManagerRoute>} />
          <Route path="/manager/calendar" element={<ManagerRoute><DashboardLayout><CalendarView /></DashboardLayout></ManagerRoute>} />
          <Route path="/manager/training" element={<ManagerRoute><TrainingHub /></ManagerRoute>} />
          <Route path="/manager/training/new" element={<ManagerRoute><TrainingModuleBuilder /></ManagerRoute>} />
          <Route path="/manager/training/:id" element={<ManagerRoute><TrainingModuleBuilder /></ManagerRoute>} />

          {/* Employee Training Routes */}
          <Route path="/training" element={<ProtectedRoute><TrainingPortal /></ProtectedRoute>} />
          <Route path="/training/module/:id" element={<ProtectedRoute><ModuleViewer /></ProtectedRoute>} />
          <Route path="/training/module/:moduleId/material/:materialId" element={<ProtectedRoute><MaterialViewer /></ProtectedRoute>} />
          <Route path="/training/module/:id/quiz" element={<ProtectedRoute><QuizAttempt /></ProtectedRoute>} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
