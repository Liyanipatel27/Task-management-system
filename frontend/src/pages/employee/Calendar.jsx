import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { getEmployeeTasksAPI, getMeetingsAPI } from '../../services/api';

const EmployeeCalendar = () => {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedType, setSelectedType] = useState('All');
    const navigate = useNavigate();

    useEffect(() => {
        fetchEvents();
    }, []);

    const fetchEvents = async () => {
        setLoading(true);
        try {
            const [tasksData, meetingsData] = await Promise.all([
                getEmployeeTasksAPI(),
                getMeetingsAPI()
            ]);

            const mappedEvents = [];
            tasksData.forEach(task => {
                const dateSource = task.dueDate || task.startDate;
                if(dateSource) {
                    const dStr = typeof dateSource === 'string' ? dateSource : new Date(dateSource).toISOString();
                    mappedEvents.push({
                        id: `task-${task.id}`,
                        rawId: task.id,
                        title: task.title,
                        start: dStr.split('T')[0],
                        type: 'Task'
                    });
                }
            });
            meetingsData.forEach(meeting => {
                if(meeting.date) {
                    const dStr = typeof meeting.date === 'string' ? meeting.date : new Date(meeting.date).toISOString();
                    mappedEvents.push({
                        id: `meet-${meeting.id}`,
                        rawId: meeting.id,
                        title: meeting.title,
                        start: dStr.split('T')[0],
                        type: 'Meeting'
                    });
                }
            });

            setEvents(mappedEvents);
        } catch (err) {
            console.error('Failed to load employee calendar data');
        } finally {
            setLoading(false);
        }
    };

    const daysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

    const renderHeader = () => {
        const monthName = currentDate.toLocaleString('default', { month: 'long' });
        const year = currentDate.getFullYear();
        return (
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-white p-6 sm:p-8 rounded-2xl sm:rounded-[32px] border border-slate-100 shadow-sm mb-8">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-3">
                        <CalendarIcon className="w-8 h-8 text-brand-primary" />
                        My Schedule
                    </h1>
                    <p className="text-slate-500 mt-1 uppercase text-[10px] font-bold tracking-widest">{monthName} {year} • Deadlines & Meetings</p>
                </div>
                <div className="flex items-center gap-4 bg-slate-50 p-2 rounded-2xl border border-slate-100">
                    <button 
                        onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() - 1)))}
                        className="p-2 hover:bg-white hover:text-brand-primary rounded-xl transition-all shadow-sm group"
                    >
                        <ChevronLeft className="w-5 h-5" />
                    </button>
                    <span className="text-sm font-bold text-slate-900 min-w-[100px] text-center uppercase">{monthName} {year}</span>
                    <button 
                        onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() + 1)))}
                        className="p-2 hover:bg-white hover:text-brand-primary rounded-xl transition-all shadow-sm group"
                    >
                        <ChevronRight className="w-5 h-5" />
                    </button>
                </div>
            </div>
        );
    };

    const renderDays = () => {
        const days = [];
        const totalDays = daysInMonth(currentDate.getFullYear(), currentDate.getMonth());
        const startDay = firstDayOfMonth(currentDate.getFullYear(), currentDate.getMonth());
        const weekDays = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

        // Add Empty slots for the first week
        for (let i = 0; i < startDay; i++) {
            days.push(<div key={`empty-${i}`} className="h-32 sm:h-40 bg-slate-50/30 border border-slate-100 rounded-xl sm:rounded-2xl opacity-50" />);
        }

        for (let d = 1; d <= totalDays; d++) {
            const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const dayEvents = events.filter(e => {
                const eDate = e.start.split('T')[0];
                return eDate === dateStr && (selectedType === 'All' || e.type === selectedType);
            });

            days.push(
                <div key={d} className="h-32 sm:h-40 bg-white border border-slate-100 rounded-xl sm:rounded-2xl p-2 sm:p-4 hover:border-brand-primary/30 hover:shadow-md transition-all flex flex-col">
                    <div className="flex justify-between items-start mb-2">
                         <span className={`text-xs sm:text-sm font-bold ${new Date().toDateString() === new Date(dateStr).toDateString() ? 'bg-brand-primary text-white w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded border border-brand-primary shadow-sm' : 'text-slate-400'}`}>
                            {d}
                        </span>
                        {dayEvents.length > 0 && <span className="w-1.5 h-1.5 rounded-full bg-brand-primary" />}
                    </div>
                    
                    <div className="space-y-1 overflow-y-auto custom-scrollbar flex-grow">
                        {dayEvents.slice(0, 3).map(event => (
                            <div 
                                key={event.id} 
                                onClick={(e) => {
                                    e.stopPropagation();
                                    navigate(event.type === 'Task' ? `/tasks/${event.rawId}` : `/meetings/${event.rawId}`);
                                }}
                                className={`px-1.5 py-1 rounded text-[9px] font-bold uppercase truncate border cursor-pointer hover:scale-105 transition-all ${
                                    event.type === 'Task' 
                                    ? 'bg-amber-50 text-amber-700 border-amber-100 hover:bg-amber-100' 
                                    : 'bg-brand-primary/10 text-brand-primary border-brand-primary/20 hover:bg-brand-primary/20'
                                }`}
                            >
                                {event.title}
                            </div>
                        ))}
                        {dayEvents.length > 3 && (
                            <div className="text-[8px] font-bold text-slate-400 text-center uppercase tracking-tighter mt-1">
                                +{dayEvents.length - 3} more
                            </div>
                        )}
                    </div>
                </div>
            );
        }

        return (
            <div className="space-y-4 sm:space-y-6">
                <div className="grid grid-cols-7 gap-2 sm:gap-4">
                    {weekDays.map(day => (
                        <div key={day} className="text-[9px] sm:text-[10px] font-bold text-slate-400 text-center uppercase tracking-widest py-1 sm:py-2">
                            {day}
                        </div>
                    ))}
                </div>
                <div className="grid grid-cols-7 gap-2 sm:gap-4">
                    {days}
                </div>
            </div>
        );
    };

    if (loading) return <DashboardLayout><div className="p-10 text-center animate-pulse tracking-widest text-slate-400 uppercase font-black text-sm">Loading Schedule Map...</div></DashboardLayout>;

    return (
        <DashboardLayout>
            <div className="p-2 sm:p-6 lg:p-8 space-y-6 animate-in fade-in duration-500 max-w-7xl mx-auto pb-20">
                {renderHeader()}
                
                <div className="flex gap-3 mb-6 flex-wrap">
                    {['All', 'Task', 'Meeting'].map(type => (
                        <button 
                            key={type}
                            onClick={() => setSelectedType(type)}
                            className={`px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl text-[10px] sm:text-xs font-bold uppercase tracking-widest transition-all border ${
                                selectedType === type 
                                ? 'bg-brand-primary text-white border-brand-primary shadow-sm' 
                                : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                            {type === 'All' ? 'All' : `${type}s`}
                        </button>
                    ))}
                </div>

                {renderDays()}
            </div>
        </DashboardLayout>
    );
};

export default EmployeeCalendar;
