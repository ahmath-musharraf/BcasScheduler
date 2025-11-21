import React, { useState, useMemo } from 'react';
import { CampusEvent, DayOfWeek, EventTarget, EventType, TimetableData } from '../types';
import { Plus, Trash2, Calendar, Megaphone, Target, Clock, X, CheckSquare, Square, AlertTriangle } from 'lucide-react';
import { DEPARTMENTS, BATCHES } from '../constants';

interface EventManagerProps {
  events: CampusEvent[];
  onAddEvent: (event: CampusEvent) => void;
  onDeleteEvent: (id: string) => void;
  timetableData?: TimetableData;
}

export const EventManager: React.FC<EventManagerProps> = ({ events, onAddEvent, onDeleteEvent, timetableData }) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [newEvent, setNewEvent] = useState<Partial<CampusEvent>>({
    title: '',
    description: '',
    day: DayOfWeek.MONDAY,
    startTime: '08:30',
    endTime: '12:30',
    target: EventTarget.ALL,
    type: EventType.CAMPUS,
    autoCancelSessions: false
  });

  // Helper to parse "HH:MM" to minutes for overlap check
  const parseTime = (timeStr: string) => {
      if (!timeStr) return 0;
      const [h, m] = timeStr.split(':').map(Number);
      return h * 60 + m;
  };

  // Calculate affected sessions in real-time
  const affectedSessions = useMemo(() => {
      if (!timetableData || !timetableData.schedule || !newEvent.day || !newEvent.startTime || !newEvent.endTime) {
          return [];
      }

      // 1. Check if Target matches the current Timetable Context
      let isTargetRelevant = false;
      if (newEvent.target === EventTarget.ALL) isTargetRelevant = true;
      else if (newEvent.target === EventTarget.DEPARTMENT && newEvent.targetValue === timetableData.department) isTargetRelevant = true;
      else if (newEvent.target === EventTarget.BATCH && newEvent.targetValue === timetableData.batch) isTargetRelevant = true;

      if (!isTargetRelevant) return [];

      // 2. Find sessions on the event day
      const daySchedule = timetableData.schedule.find(d => d.day === newEvent.day);
      if (!daySchedule || !daySchedule.sessions) return [];

      const eventStart = parseTime(newEvent.startTime);
      const eventEnd = parseTime(newEvent.endTime);

      // 3. Filter overlapping sessions
      return daySchedule.sessions.filter(session => {
          const sStart = parseTime(session.startTime);
          const sEnd = parseTime(session.endTime);
          // Overlap logic: (StartA < EndB) and (EndA > StartB)
          return (sStart < eventEnd) && (sEnd > eventStart);
      });

  }, [timetableData, newEvent.day, newEvent.startTime, newEvent.endTime, newEvent.target, newEvent.targetValue]);

  const handleAdd = () => {
    const eventToAdd: CampusEvent = {
        id: Math.random().toString(36).substr(2, 9),
        title: newEvent.title || 'Untitled Event',
        description: newEvent.description || '',
        day: newEvent.day as DayOfWeek,
        startTime: newEvent.startTime || '09:00',
        endTime: newEvent.endTime || '10:00',
        target: newEvent.target as EventTarget,
        targetValue: newEvent.target === EventTarget.ALL ? undefined : newEvent.targetValue,
        type: newEvent.type as EventType,
        autoCancelSessions: newEvent.autoCancelSessions
    };

    onAddEvent(eventToAdd);
    
    // Reset form
    setNewEvent({
        title: '',
        description: '',
        day: DayOfWeek.MONDAY,
        startTime: '08:30',
        endTime: '12:30',
        target: EventTarget.ALL,
        type: EventType.CAMPUS,
        targetValue: '',
        autoCancelSessions: false
    });
    setShowConfirm(false);
    setIsFormOpen(false);
  };

  // Fixed: Added the missing function that triggered the crash
  const handlePreSubmit = () => {
      if (!newEvent.title || !newEvent.startTime || !newEvent.endTime) return;

      // If auto-cancel is enabled and we actually have sessions that will be affected
      if (newEvent.autoCancelSessions && affectedSessions.length > 0) {
          setShowConfirm(true);
      } else {
          handleAdd();
      }
  };

  const getTypeColor = (type: EventType) => {
      switch(type) {
          case EventType.CAMPUS: return 'bg-indigo-100 text-indigo-700 border-indigo-200';
          case EventType.SOCIETY: return 'bg-pink-100 text-pink-700 border-pink-200';
          case EventType.HOLIDAY: return 'bg-emerald-100 text-emerald-700 border-emerald-200';
          default: return 'bg-slate-100';
      }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-10 relative">
        {/* Confirmation Modal */}
        {showConfirm && (
            <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
                <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-red-100">
                    <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4 mx-auto">
                        <AlertTriangle size={24} />
                    </div>
                    <h3 className="text-xl font-display font-bold text-center text-slate-800 mb-2">Confirm Cancellation</h3>
                    <p className="text-slate-500 text-center text-sm mb-6">
                        This event will automatically cancel <strong className="text-slate-800">{affectedSessions.length} scheduled sessions</strong> on the timetable. This action cannot be undone easily.
                    </p>
                    
                    <div className="bg-slate-50 rounded-xl p-3 mb-6 max-h-32 overflow-y-auto scrollbar-thin">
                         {affectedSessions.map((s, i) => (
                             <div key={i} className="text-xs text-slate-500 py-1 border-b border-slate-100 last:border-0 flex justify-between">
                                 <span>{s.subjectName}</span>
                                 <span className="font-bold">{s.startTime}</span>
                             </div>
                         ))}
                    </div>

                    <div className="flex gap-3">
                        <button 
                            onClick={() => setShowConfirm(false)}
                            className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold text-sm transition-all"
                        >
                            Go Back
                        </button>
                        <button 
                            onClick={handleAdd}
                            className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-red-200"
                        >
                            Confirm & Publish
                        </button>
                    </div>
                </div>
            </div>
        )}

        <header className="flex flex-col xl:flex-row xl:items-end justify-between gap-6">
            <div>
                <h1 className="text-3xl font-bold text-slate-900 font-display">Campus Updates</h1>
                <p className="text-slate-500 mt-1">Manage special events, holidays, and department cancellations.</p>
            </div>
            <button
                onClick={() => setIsFormOpen(!isFormOpen)}
                className={`
                    flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all shadow-sm
                    ${isFormOpen 
                        ? 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200' 
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200 hover:shadow-indigo-300 hover:-translate-y-0.5'}
                `}
            >
                <Plus size={18} className={`transition-transform duration-300 ${isFormOpen ? 'rotate-45' : ''}`} />
                {isFormOpen ? 'Close' : 'Add Event'}
            </button>
        </header>

        <div className={`grid grid-cols-1 ${isFormOpen ? 'lg:grid-cols-3' : ''} gap-8`}>
            {isFormOpen && (
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-fit sticky top-6 animate-fade-in slide-in-from-top-4 duration-300">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2 font-display">
                        <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                            <Megaphone size={18} />
                        </div>
                        Create New Event
                    </h3>

                    <div className="space-y-4">
                        <div>
                            <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Event Title</label>
                            <input 
                                value={newEvent.title}
                                onChange={(e) => setNewEvent({...newEvent, title: e.target.value})}
                                className="w-full mt-1 px-3 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm transition-all bg-slate-50 focus:bg-white"
                                placeholder="e.g. Science Fair 2025"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Type</label>
                                <select 
                                    value={newEvent.type}
                                    onChange={(e) => setNewEvent({...newEvent, type: e.target.value as EventType})}
                                    className="w-full mt-1 px-3 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm bg-slate-50 focus:bg-white"
                                >
                                    {Object.values(EventType).map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Day</label>
                                <select 
                                    value={newEvent.day}
                                    onChange={(e) => setNewEvent({...newEvent, day: e.target.value as DayOfWeek})}
                                    className="w-full mt-1 px-3 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm bg-slate-50 focus:bg-white"
                                >
                                    {Object.values(DayOfWeek).map(d => <option key={d} value={d}>{d}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Start</label>
                                <input 
                                    type="time"
                                    value={newEvent.startTime}
                                    onChange={(e) => setNewEvent({...newEvent, startTime: e.target.value})}
                                    className="w-full mt-1 px-3 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm bg-slate-50 focus:bg-white"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">End</label>
                                <input 
                                    type="time"
                                    value={newEvent.endTime}
                                    onChange={(e) => setNewEvent({...newEvent, endTime: e.target.value})}
                                    className="w-full mt-1 px-3 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm bg-slate-50 focus:bg-white"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Affected Target</label>
                            <div className="relative mt-1">
                                <select 
                                    value={newEvent.target}
                                    onChange={(e) => setNewEvent({...newEvent, target: e.target.value as EventTarget, targetValue: ''})}
                                    className="w-full px-3 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm bg-slate-50 focus:bg-white appearance-none"
                                >
                                    {Object.values(EventTarget).map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                                <div className="absolute right-3 top-3 pointer-events-none text-slate-400"><Target size={16} /></div>
                            </div>
                        </div>

                        {newEvent.target === EventTarget.DEPARTMENT && (
                            <div>
                                <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Select Department</label>
                                <select 
                                    value={newEvent.targetValue}
                                    onChange={(e) => setNewEvent({...newEvent, targetValue: e.target.value})}
                                    className="w-full mt-1 px-3 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm bg-slate-50 focus:bg-white"
                                >
                                    <option value="">Select Department...</option>
                                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                                </select>
                            </div>
                        )}

                        {newEvent.target === EventTarget.BATCH && (
                            <div>
                                <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Select Batch</label>
                                <div className="relative">
                                    <input 
                                        list="batch-options-event"
                                        value={newEvent.targetValue}
                                        onChange={(e) => setNewEvent({...newEvent, targetValue: e.target.value})}
                                        className="w-full mt-1 px-3 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm bg-slate-50 focus:bg-white"
                                        placeholder="Select or Type Batch..."
                                    />
                                    <datalist id="batch-options-event">
                                        {BATCHES.map(b => <option key={b} value={b} />)}
                                    </datalist>
                                </div>
                            </div>
                        )}

                        {/* Auto Cancellation Toggle */}
                        <div 
                            className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${newEvent.autoCancelSessions ? 'bg-red-50 border-red-200' : 'bg-slate-50 border-slate-200'}`}
                            onClick={() => setNewEvent({...newEvent, autoCancelSessions: !newEvent.autoCancelSessions})}
                        >
                            <div className={`text-xl ${newEvent.autoCancelSessions ? 'text-red-600' : 'text-slate-400'}`}>
                                {newEvent.autoCancelSessions ? <CheckSquare size={20} /> : <Square size={20} />}
                            </div>
                            <div className="flex-1">
                                <span className={`text-sm font-bold ${newEvent.autoCancelSessions ? 'text-red-700' : 'text-slate-600'}`}>Cancel Conflicting Sessions</span>
                                <p className="text-[10px] text-slate-500">Automatically mark timetable classes as cancelled during this event.</p>
                            </div>
                        </div>

                        <div>
                            <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Description</label>
                            <textarea 
                                rows={3}
                                value={newEvent.description}
                                onChange={(e) => setNewEvent({...newEvent, description: e.target.value})}
                                className="w-full mt-1 px-3 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm bg-slate-50 focus:bg-white resize-none"
                                placeholder="Event details..."
                            />
                        </div>

                        <button 
                            onClick={handlePreSubmit}
                            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-indigo-200 active:scale-95"
                        >
                            Publish Event
                        </button>
                    </div>
                </div>
            )}

            <div className={`${isFormOpen ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-4`}>
                {events.length === 0 && (
                    <div className="text-center py-20 bg-slate-50 rounded-[2rem] border border-dashed border-slate-200">
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                            <Megaphone size={24} />
                        </div>
                        <p className="text-slate-400 font-medium">No active events. The schedule is clear.</p>
                    </div>
                )}

                {events.map(event => (
                    <div key={event.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
                        <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${event.type === EventType.CAMPUS ? 'bg-indigo-500' : event.type === EventType.HOLIDAY ? 'bg-emerald-500' : 'bg-pink-500'}`}></div>
                        
                        <div className="flex justify-between items-start pl-4">
                            <div>
                                <div className="flex items-center gap-3 mb-2">
                                    <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border ${getTypeColor(event.type)}`}>
                                        {event.type}
                                    </span>
                                    <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
                                        <Calendar size={12} />
                                        {event.day}
                                    </span>
                                    <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
                                        <Clock size={12} />
                                        {event.startTime} - {event.endTime}
                                    </span>
                                </div>
                                <h3 className="text-xl font-display font-bold text-slate-800 mb-1">{event.title}</h3>
                                <p className="text-sm text-slate-500 max-w-2xl">{event.description}</p>
                                
                                <div className="flex flex-wrap gap-2 mt-4">
                                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500 bg-slate-50 w-fit px-3 py-1.5 rounded-full border border-slate-100">
                                        <Target size={14} className="text-slate-400" />
                                        <span>Affects: <strong className="text-slate-700">{event.target} {event.targetValue ? `- ${event.targetValue}` : ''}</strong></span>
                                    </div>
                                    {event.autoCancelSessions && (
                                        <div className="flex items-center gap-2 text-xs font-bold text-red-600 bg-red-50 w-fit px-3 py-1.5 rounded-full border border-red-100">
                                            <AlertTriangle size={14} />
                                            <span>Cancels Sessions</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                            
                            <button 
                                onClick={() => onDeleteEvent(event.id)}
                                className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                                title="Cancel Event"
                            >
                                <Trash2 size={18} />
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    </div>
  );
};