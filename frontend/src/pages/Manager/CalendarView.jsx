import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Clock, 
  Target, 
  Video,
  Filter
} from 'lucide-react';
import { getManagerCalendarAPI } from '../../services/managerApi';

const CalendarView = () => {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedType, setSelectedType] = useState('All');

    useEffect(() => {
        fetchEvents();
    }, []);

    const fetchEvents = async () => {
        setLoading(true);
        try {
            const data = await getManagerCalendarAPI();
            setEvents(data);
        } catch (err) {
            console.error('Failed to load calendar');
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
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
                        <CalendarIcon className="w-8 h-8 text-brand-primary" />
                        Strategic Timeline
                    </h1>
                    <p className="text-slate-500 mt-1 uppercase text-[10px] font-bold tracking-widest">{monthName} {year} • Operational Oversight</p>
                </div>
                <div className="flex items-center gap-4 bg-slate-50 p-2 rounded-2xl border border-slate-100">
                    <button 
                        onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() - 1)))}
                        className="p-2 hover:bg-white hover:text-brand-primary rounded-xl transition-all shadow-sm group"
                    >
                        <ChevronLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
                    </button>
                    <span className="text-sm font-bold text-slate-900 min-w-32 text-center uppercase tracking-tight">{monthName} {year}</span>
                    <button 
                        onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() + 1)))}
                        className="p-2 hover:bg-white hover:text-brand-primary rounded-xl transition-all shadow-sm group"
                    >
                        <ChevronRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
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
            days.push(<div key={`empty-${i}`} className="h-40 bg-slate-50/30 border border-slate-100 rounded-2xl opacity-50" />);
        }

        for (let d = 1; d <= totalDays; d++) {
            const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const dayEvents = events.filter(e => {
                const eDate = e.start.split('T')[0];
                return eDate === dateStr && (selectedType === 'All' || e.type === selectedType);
            });

            days.push(
                <div key={d} className="h-40 bg-white border border-slate-100 rounded-3xl p-4 hover:border-brand-primary/30 hover:shadow-lg transition-all group relative overflow-hidden flex flex-col">
                    <div className="flex justify-between items-start mb-2">
                        <span className={`text-sm font-bold ${new Date().toDateString() === new Date(dateStr).toDateString() ? 'bg-brand-primary text-white w-7 h-7 flex items-center justify-center rounded-lg shadow-lg shadow-brand-primary/20' : 'text-slate-400'}`}>
                            {d}
                        </span>
                        {dayEvents.length > 0 && <span className="w-1.5 h-1.5 rounded-full bg-brand-primary animate-pulse" />}
                    </div>
                    
                    <div className="space-y-1 overflow-y-auto custom-scrollbar flex-grow">
                        {dayEvents.slice(0, 3).map(event => (
                            <div key={event.id} className={`px-2 py-1 rounded-lg text-[9px] font-bold uppercase truncate border ${
                                event.type === 'Task' 
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                                : 'bg-brand-primary/10 text-brand-primary border-brand-primary/20'
                            }`}>
                                {event.title.replace('DEADLINE: ', '').replace('SYNC: ', '')}
                            </div>
                        ))}
                        {dayEvents.length > 3 && (
                            <div className="text-[8px] font-bold text-slate-400 text-center uppercase tracking-tighter">
                                +{dayEvents.length - 3} more entries
                            </div>
                        )}
                    </div>

                    <div className="absolute top-0 right-0 w-12 h-12 bg-brand-primary/5 rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
            );
        }

        return (
            <div className="space-y-6">
                <div className="grid grid-cols-7 gap-4">
                    {weekDays.map(day => (
                        <div key={day} className="text-[10px] font-bold text-slate-400 text-center uppercase tracking-widest py-2">
                            {day}
                        </div>
                    ))}
                </div>
                <div className="grid grid-cols-7 gap-4">
                    {days}
                </div>
            </div>
        );
    };

    if (loading) return <div className="p-10 text-center animate-pulse tracking-widest text-slate-400 uppercase font-black">Synthesizing Temporal Map...</div>;

    return (
        <div className="p-6 lg:p-10 space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto pb-20">
            {renderHeader()}
            
            <div className="flex gap-4 mb-8">
                {['All', 'Task', 'Meeting'].map(type => (
                    <button 
                        key={type}
                        onClick={() => setSelectedType(type)}
                        className={`px-6 py-2.5 rounded-2xl text-[10px] font-bold uppercase tracking-widest transition-all border ${
                            selectedType === type 
                            ? 'bg-slate-900 text-white border-slate-900 shadow-xl shadow-slate-200' 
                            : 'bg-white text-slate-500 border-slate-100 hover:bg-slate-50'
                        }`}
                    >
                        {type}s
                    </button>
                ))}
            </div>

            {renderDays()}
        </div>
    );
};

export default CalendarView;
