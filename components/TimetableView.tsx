import React, { useState, useEffect, useMemo } from 'react';
import { TimetableData, DayOfWeek, ClassSession, Teacher, CampusEvent, EventTarget, EventType } from '../types';
import { WORKLOAD_LIMITS } from '../constants';
import { Clock, MapPin, User, Layers, Calendar, ArrowRight, LayoutGrid, List, Minimize2, Maximize2, ChevronRight, Printer, Pencil, Check, X, AlertCircle, Save, Filter, AlertTriangle, ImageIcon, Loader2, TimerReset, BookOpen, Monitor, Users, Coffee, Hourglass, Grid3X3, Megaphone, Ban, CalendarOff, Link as LinkIcon } from 'lucide-react';

interface TimetableViewProps {
  data: TimetableData;
  teachers?: Teacher[];
  events?: CampusEvent[];
  onUpdate?: (updatedData: TimetableData) => void;
}

// Standard Time Slots for the Timeline View
const STANDARD_TIME_SLOTS = [
    { id: 'slot-1', startTime: '08:30', endTime: '10:30', label: 'Morning Session 1' },
    { id: 'slot-2', startTime: '10:30', endTime: '12:30', label: 'Morning Session 2' },
    { id: 'slot-3', startTime: '13:30', endTime: '16:00', label: 'Afternoon Session' }
];

// Helper to parse various time formats to minutes
const parseTime = (timeStr: string) => {
    if (!timeStr) return 0;
    const normalized = timeStr.replace('.', ':').toLowerCase().trim();
    let [hStr, mStr] = normalized.split(':');
    if (!mStr) {
        if (hStr.includes('pm') || hStr.includes('am')) { mStr = "00"; } 
        else { return 0; }
    }
    let h = parseInt(hStr.replace(/[^0-9]/g, ''));
    let m = parseInt(mStr.replace(/[^0-9]/g, ''));
    if (isNaN(h)) h = 0;
    if (isNaN(m)) m = 0;
    if (normalized.includes('pm') && h < 12) h += 12;
    if (normalized.includes('am') && h === 12) h = 0;
    return h * 60 + m;
};

// Helper to format time specifically for input[type="time"] (HH:mm 24h)
const formatTimeForInput = (timeStr: string) => {
    if (!timeStr) return '';
    const mins = parseTime(timeStr);
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
};

export const TimetableView: React.FC<TimetableViewProps> = ({ data, teachers = [], events = [], onUpdate }) => {
  const [viewMode, setViewMode] = useState<'WEEK' | 'DAY' | 'WEEK_FULL'>('WEEK');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(DayOfWeek.MONDAY);
  const [isCompact, setIsCompact] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState('ALL');
  const [isExporting, setIsExporting] = useState(false);
  
  const [editingHeaderField, setEditingHeaderField] = useState<'batch' | 'program' | null>(null);
  const [tempHeaderValue, setTempHeaderValue] = useState('');

  // State for tracking interactions
  const [hoveredEventId, setHoveredEventId] = useState<string | null>(null);

  useEffect(() => {
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }) as DayOfWeek;
    if (Object.values(DayOfWeek).includes(today)) {
      setSelectedDay(today);
    }
  }, []);

  useEffect(() => {
    setSelectedTeacher('ALL');
  }, [data.programName, data.batch]);

  const days = Object.values(DayOfWeek);

  const uniqueTeachers = useMemo(() => {
      if (!data?.schedule) return [];
      const teachersSet = new Set<string>();
      data.schedule.forEach(day => {
          if (day?.sessions) {
            day.sessions.forEach(session => {
                if (session.teacherName) teachersSet.add(session.teacherName);
            });
          }
      });
      return Array.from(teachersSet).sort();
  }, [data]);

  const teacherWorkloads = useMemo(() => {
    const workloads: Record<string, number> = {};
    if (!data?.schedule) return workloads;
    data.schedule.forEach(day => {
      if (day?.sessions) {
        day.sessions.forEach(session => {
          if (session.teacherName) {
            const start = parseTime(session.startTime);
            const end = parseTime(session.endTime);
            const duration = (end - start) / 60;
            if (duration > 0) {
                workloads[session.teacherName] = (workloads[session.teacherName] || 0) + duration;
            }
          }
        });
      }
    });
    return workloads;
  }, [data]);

  // Calculate Overlapping Sessions (Conflicts)
  const sessionConflicts = useMemo(() => {
    const conflicts = new Set<string>();
    if (!data?.schedule) return conflicts;
    
    data.schedule.forEach(day => {
        if (!day?.sessions) return;
        
        const sessionsByTeacher: Record<string, ClassSession[]> = {};
        
        day.sessions.forEach(s => {
            if (!s.teacherName || s.teacherName === 'TBA') return;
            
            if (!Array.isArray(sessionsByTeacher[s.teacherName])) {
                sessionsByTeacher[s.teacherName] = [];
            }
            
            sessionsByTeacher[s.teacherName].push(s);
        });

        Object.entries(sessionsByTeacher).forEach(([teacher, sessions]) => {
            for (let i = 0; i < sessions.length; i++) {
                for (let j = i + 1; j < sessions.length; j++) {
                    const s1 = sessions[i];
                    const s2 = sessions[j];
                    const start1 = parseTime(s1.startTime);
                    const end1 = parseTime(s1.endTime);
                    const start2 = parseTime(s2.startTime);
                    const end2 = parseTime(s2.endTime);
                    
                    // Overlap condition
                    if (start1 < end2 && end1 > start2) {
                        conflicts.add(s1.id);
                        conflicts.add(s2.id);
                    }
                }
            }
        });
    });
    return conflicts;
  }, [data]);

  const getWorkloadStatus = (teacherName: string) => {
      const teacher = teachers.find(t => t.name === teacherName);
      if (!teacher) return null;
      const currentHours = teacherWorkloads[teacherName] || 0;
      const limit = WORKLOAD_LIMITS[teacher.staffType];
      if (currentHours > limit) {
          return {
              isOverloaded: true,
              message: `Overload: ${currentHours.toFixed(1)}/${limit}h`
          };
      }
      return null;
  };
  
  // Generate Timeline Items (Sessions + Events + Free Slots)
  const getTimelineItemsForDay = (day: DayOfWeek) => {
    const dayData = data?.schedule?.find(d => d && d.day === day);
    let sessions = dayData?.sessions || [];

    if (selectedTeacher !== 'ALL') {
        sessions = sessions.filter(s => s.teacherName === selectedTeacher);
    }

    // Type definition for items in the timeline
    type SessionWithStatus = ClassSession & { 
        isCancelled?: boolean; 
        cancellationReason?: string; 
        relatedEventId?: string;
        eventOverlap?: boolean;
        eventOverlapTitle?: string;
    };
    
    const timelineItems: Array<{ type: 'session', data: SessionWithStatus } | { type: 'free', data: typeof STANDARD_TIME_SLOTS[0] } | { type: 'event', data: CampusEvent }> = [];

    // 1. Add Special Events
    const relevantEvents = events.filter(e => {
        if (e.day !== day) return false;
        if (e.target === EventTarget.ALL) return true;
        if (e.target === EventTarget.DEPARTMENT && e.targetValue === data.department) return true;
        if (e.target === EventTarget.BATCH && e.targetValue === data.batch) return true;
        return false;
    });

    relevantEvents.forEach(event => {
        timelineItems.push({ type: 'event', data: event });
    });

    // 2. Add Actual Sessions
    sessions.forEach(session => {
        const sStart = parseTime(session.startTime);
        const sEnd = parseTime(session.endTime);
        
        // Find ANY event that overlaps
        const overlappingEvent = relevantEvents.find(e => {
            const eStart = parseTime(e.startTime);
            const eEnd = parseTime(e.endTime);
            return (sStart < eEnd) && (sEnd > eStart); // Overlap
        });

        const sessionWithStatus: SessionWithStatus = {
            ...session,
            isCancelled: !!(overlappingEvent && overlappingEvent.autoCancelSessions),
            cancellationReason: overlappingEvent?.title,
            relatedEventId: overlappingEvent?.id,
            eventOverlap: !!overlappingEvent,
            eventOverlapTitle: overlappingEvent?.title
        };

        timelineItems.push({ type: 'session', data: sessionWithStatus });
    });

    // 3. Add Free Slots
    if (selectedTeacher === 'ALL') { 
        STANDARD_TIME_SLOTS.forEach(slot => {
            const slotStart = parseTime(slot.startTime);
            const slotEnd = parseTime(slot.endTime);
            
            const hasSessionOverlap = sessions.some(session => {
                const sStart = parseTime(session.startTime);
                const sEnd = parseTime(session.endTime);
                return (sStart < slotEnd) && (sEnd > slotStart);
            });

            const hasEventOverlap = relevantEvents.some(event => {
                const eStart = parseTime(event.startTime);
                const eEnd = parseTime(event.endTime);
                return (eStart < slotEnd) && (eEnd > slotStart);
            });

            if (!hasSessionOverlap && !hasEventOverlap) {
                timelineItems.push({ type: 'free', data: slot });
            }
        });
    }

    return timelineItems.sort((a, b) => {
        const timeA = parseTime((a.data as any).startTime);
        const timeB = parseTime((b.data as any).startTime);
        return timeA - timeB;
    });
  };

  const handleSessionUpdate = (day: DayOfWeek, updatedSession: ClassSession) => {
    if (!onUpdate || !data.schedule) return;
    const newSchedule = data.schedule.map(d => {
      if (d.day === day) {
        return { ...d, sessions: d.sessions.map(s => s.id === updatedSession.id ? updatedSession : s) };
      }
      return d;
    });
    onUpdate({ ...data, schedule: newSchedule });
  };

  const startHeaderEdit = (field: 'batch' | 'program', value: string) => {
      setEditingHeaderField(field);
      setTempHeaderValue(value);
  };

  const saveHeaderEdit = () => {
      if (onUpdate && editingHeaderField) {
          const newData = { ...data };
          if (editingHeaderField === 'batch') newData.batch = tempHeaderValue;
          if (editingHeaderField === 'program') newData.programName = tempHeaderValue;
          onUpdate(newData);
      }
      setEditingHeaderField(null);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadImage = async () => {
    const element = document.getElementById('timetable-capture-area');
    if (element && (window as any).html2canvas) {
        setIsExporting(true);
        try {
            const canvas = await (window as any).html2canvas(element, {
                scale: 2,
                backgroundColor: '#ffffff', // Pure white background
                logging: false,
                useCORS: true,
                windowWidth: element.scrollWidth,
                width: element.scrollWidth
            });
            
            const link = document.createElement('a');
            link.download = `BCAS_Timetable_${data.batch.replace(/\s+/g, '_')}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
        } catch (err) {
            console.error("Export failed", err);
            alert("Could not generate image. Please try Printing to PDF instead.");
        } finally {
            setIsExporting(false);
        }
    } else {
        alert("Image generation library not loaded. Please reload the page.");
    }
  };

  if (!data || !data.schedule) {
    return (
        <div className="flex flex-col items-center justify-center h-full p-20 text-slate-400">
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-6 animate-pulse">
                <Calendar size={40} className="opacity-50" />
            </div>
            <p className="text-lg font-medium">No timetable data available.</p>
            <p className="text-sm">Please use the AI Generator to create one.</p>
        </div>
    );
  }

  const getViewTitle = () => {
    if (viewMode === 'WEEK' || viewMode === 'WEEK_FULL') return "Weekly Master Schedule";
    return `${selectedDay}'s Schedule`;
  };

  return (
    <div className="space-y-6 h-full flex flex-col pb-6 animate-fade-in">
      <header className="glass-panel p-6 lg:p-8 rounded-[2rem] shadow-xl shadow-slate-200/40 flex flex-col xl:flex-row xl:items-start justify-between gap-6 relative overflow-hidden shrink-0">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-50/50 to-white/0 pointer-events-none"></div>
        <div className="relative z-10 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="flex items-center gap-1.5 text-indigo-600 text-[10px] font-bold uppercase tracking-wider bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-lg">
                <Layers size={12} />
                {data.department}
            </span>
            {editingHeaderField === 'batch' ? (
                <input autoFocus value={tempHeaderValue} onChange={(e) => setTempHeaderValue(e.target.value)} onBlur={saveHeaderEdit} onKeyDown={(e) => e.key === 'Enter' && saveHeaderEdit()} className="text-[10px] font-bold uppercase tracking-wider bg-white border border-indigo-300 px-2 py-0.5 rounded-lg outline-none focus:ring-2 focus:ring-indigo-200 w-32 text-slate-700" />
            ) : (
                <span onClick={() => startHeaderEdit('batch', data.batch)} className="flex items-center gap-1.5 text-slate-500 text-[10px] font-bold uppercase tracking-wider bg-white border border-slate-200 px-2.5 py-1 rounded-lg cursor-pointer hover:border-indigo-300 hover:text-indigo-600 transition-colors" title="Click to edit Batch Name">
                    <User size={12} />
                    {data.batch}
                </span>
            )}
          </div>
          <h1 className="text-3xl md:text-4xl font-display font-bold text-slate-900 mb-2 leading-tight">{getViewTitle()}</h1>
          <div className="flex flex-wrap items-center gap-2 text-slate-500 font-medium text-sm">
            {editingHeaderField === 'program' ? (
                <input autoFocus value={tempHeaderValue} onChange={(e) => setTempHeaderValue(e.target.value)} onBlur={saveHeaderEdit} onKeyDown={(e) => e.key === 'Enter' && saveHeaderEdit()} className="font-bold text-slate-700 bg-transparent border-b-2 border-indigo-300 outline-none w-64" />
            ) : (
                <span onClick={() => startHeaderEdit('program', data.programName)} className="text-slate-700 font-bold cursor-pointer hover:text-indigo-600 border-b-2 border-transparent hover:border-indigo-200 transition-all" title="Click to edit Program Name">{data.programName}</span>
            )}
            <ChevronRight size={14} className="text-slate-300" />
            <span className="text-indigo-500">{data.semester}</span>
            {selectedTeacher !== 'ALL' && (<><ChevronRight size={14} className="text-slate-300" /><span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-md text-xs font-bold border border-indigo-200">Filtered: {selectedTeacher}</span></>)}
          </div>
        </div>
        
        <div className="relative z-10 flex flex-col sm:items-end gap-3 shrink-0">
            <div className="flex items-center gap-3 self-start sm:self-end flex-wrap">
                <div className="flex items-center gap-2 bg-white/50 p-1 pr-3 rounded-xl border border-slate-200/50 hover:bg-white transition-all">
                    <div className="p-1.5 bg-white rounded-lg shadow-sm text-slate-400"><Filter size={14} /></div>
                    <select value={selectedTeacher} onChange={(e) => setSelectedTeacher(e.target.value)} className="bg-transparent text-xs font-bold text-slate-600 outline-none cursor-pointer min-w-[120px] max-w-[200px]" title="Filter by Lecturer">
                        <option value="ALL">All Lecturers</option>
                        {uniqueTeachers.map(t => (<option key={t} value={t}>{t}</option>))}
                    </select>
                </div>
                <div className="flex gap-1 bg-white/50 rounded-xl border border-slate-200/50 p-1">
                    <button onClick={handleDownloadImage} className="p-2 rounded-lg text-slate-500 hover:bg-white hover:text-indigo-600 transition-all" title="Save as Image" disabled={isExporting}>{isExporting ? <Loader2 size={18} className="animate-spin" /> : <ImageIcon size={18} />}</button>
                    <button onClick={handlePrint} className="p-2 rounded-lg text-slate-500 hover:bg-white hover:text-indigo-600 transition-all" title="Print / Save as PDF"><Printer size={18} /></button>
                </div>
                {(viewMode === 'WEEK' || viewMode === 'WEEK_FULL') && (
                    <button onClick={() => setIsCompact(!isCompact)} className={`p-2.5 rounded-xl transition-all border ${isCompact ? 'bg-indigo-50 text-indigo-600 border-indigo-200' : 'bg-white/50 text-slate-500 border-slate-200/50 hover:bg-white hover:text-indigo-600'}`} title={isCompact ? "Show Details" : "Compact View"}>
                        {isCompact ? <Maximize2 size={18} /> : <Minimize2 size={18} />}
                    </button>
                )}
                <div className="flex bg-slate-100/80 p-1 rounded-xl backdrop-blur-md border border-slate-200/50 w-fit">
                    <button onClick={() => setViewMode('WEEK')} className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${viewMode === 'WEEK' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}><LayoutGrid size={14} /> Week</button>
                    <button onClick={() => setViewMode('WEEK_FULL')} className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${viewMode === 'WEEK_FULL' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}><Grid3X3 size={14} /> Master</button>
                    <button onClick={() => setViewMode('DAY')} className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${viewMode === 'DAY' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}><List size={14} /> Day</button>
                </div>
            </div>
            <div className={`transition-all duration-300 origin-top ease-out w-full sm:w-auto ${viewMode === 'DAY' ? 'opacity-100 scale-100 max-h-20' : 'opacity-0 scale-95 max-h-0 overflow-hidden pointer-events-none'}`}>
                <div className="flex bg-slate-100/80 p-1 rounded-xl overflow-x-auto scrollbar-none backdrop-blur-md border border-slate-200/50 max-w-[calc(100vw-60px)] sm:max-w-none">
                    {days.map(day => (
                        <button key={day} onClick={() => setSelectedDay(day)} className={`px-4 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex-1 sm:flex-none text-center ${selectedDay === day ? 'bg-white text-indigo-600 shadow-sm ring-1 ring-black/5' : 'text-slate-500 hover:text-slate-700 hover:bg-white/50'}`}>{day.slice(0, 3)}</button>
                    ))}
                </div>
            </div>
        </div>
      </header>

      <div id="timetable-capture-area" className="flex-1 rounded-[2.5rem] border-0 relative min-h-[400px] flex flex-col bg-white shadow-sm">
        {viewMode === 'WEEK' ? (
          <div className="h-full overflow-x-auto pb-8 cursor-grab active:cursor-grabbing">
             <div className="flex gap-5 min-w-[1200px] px-2">
                {days.map(day => (
                  <div key={day} className="flex-1 min-w-[220px] flex flex-col gap-4 group">
                    <div className="sticky top-0 z-10">
                        <h3 className="font-display font-bold text-slate-600 text-center uppercase tracking-widest text-[10px] py-3 bg-white/80 backdrop-blur-md rounded-xl border border-slate-100 shadow-sm group-hover:border-indigo-200 group-hover:text-indigo-600 transition-colors">{day}</h3>
                    </div>
                    <div className="space-y-4">
                      {getTimelineItemsForDay(day).map((item, idx) => {
                          if (item.type === 'event') {
                              const event = item.data as CampusEvent;
                              return (
                                  <div 
                                    key={`event-${idx}`} 
                                    className="bg-gradient-to-br from-indigo-600 to-violet-700 rounded-2xl p-4 text-white shadow-lg shadow-indigo-200 border border-white/20 relative overflow-hidden group/event cursor-help"
                                    onMouseEnter={() => setHoveredEventId(event.id)}
                                    onMouseLeave={() => setHoveredEventId(null)}
                                  >
                                      <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10 blur-xl"></div>
                                      <div className="flex justify-between items-start mb-2 relative z-10">
                                          <span className="bg-white/20 px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider backdrop-blur-sm">{event.type}</span>
                                          <Megaphone size={16} className="text-indigo-200 animate-pulse" />
                                      </div>
                                      <h4 className="font-bold text-sm mb-1 relative z-10">{event.title}</h4>
                                      <div className="mt-3 flex items-center gap-1 text-[10px] font-mono text-indigo-200 relative z-10">
                                          <Clock size={10} />
                                          {event.startTime} - {event.endTime}
                                      </div>
                                  </div>
                              );
                          } else if (item.type === 'session') {
                              const sessionData = item.data as ClassSession & { isCancelled?: boolean; cancellationReason?: string; relatedEventId?: string; eventOverlap?: boolean; eventOverlapTitle?: string };
                              return (
                                <ClassCard 
                                    key={`session-${idx}`} 
                                    session={sessionData} 
                                    compact 
                                    minimal={isCompact} 
                                    onSave={(updated) => handleSessionUpdate(day, updated)} 
                                    workloadStatus={getWorkloadStatus((item.data as ClassSession).teacherName)} 
                                    overlapWarning={sessionConflicts.has((item.data as ClassSession).id)} 
                                    isAffectedByHoveredEvent={hoveredEventId === sessionData.relatedEventId}
                                />
                              );
                          } else {
                              const slot = item.data as typeof STANDARD_TIME_SLOTS[0];
                              return (<div key={`free-${idx}`} className="rounded-xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center p-4 text-slate-300 gap-1 hover:bg-slate-50 hover:border-slate-300 transition-all cursor-default"><div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider"><Clock size={12} /><span>{slot.startTime} - {slot.endTime}</span></div><span className="text-xs font-medium">Free</span></div>);
                          }
                      })}
                      {getTimelineItemsForDay(day).length === 0 && (
                        <div className="h-32 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-300 gap-2 bg-slate-50/30 group-hover:bg-indigo-50/20 group-hover:border-indigo-100 transition-colors"><Coffee size={16} /><span className="text-[10px] font-bold uppercase tracking-wider">{selectedTeacher !== 'ALL' ? 'Off Duty' : 'No Classes'}</span></div>
                      )}
                    </div>
                  </div>
                ))}
             </div>
          </div>
        ) : viewMode === 'WEEK_FULL' ? (
          /* Master View - Grid Layout (All Days Visible) */
          <div className="p-6">
             <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7 gap-4">
                {days.map(day => (
                  <div key={day} className="flex flex-col gap-3 group min-h-[300px]">
                    <div className="sticky top-0 z-10">
                        <h3 className="font-display font-bold text-slate-600 text-center uppercase tracking-widest text-[10px] py-2 bg-white/90 backdrop-blur-md rounded-lg border border-slate-200 shadow-sm group-hover:border-indigo-300 group-hover:text-indigo-600 transition-colors">{day.slice(0,3)}</h3>
                    </div>
                    <div className="space-y-3 flex-1">
                      {getTimelineItemsForDay(day).map((item, idx) => {
                          if (item.type === 'event') {
                              const event = item.data as CampusEvent;
                              return (
                                  <div 
                                    key={`event-${idx}`} 
                                    className="bg-indigo-600 rounded-lg p-2 text-white text-center shadow-sm cursor-help"
                                    onMouseEnter={() => setHoveredEventId(event.id)}
                                    onMouseLeave={() => setHoveredEventId(null)}
                                  >
                                      <p className="text-[9px] font-bold truncate">{(item.data as CampusEvent).title}</p>
                                  </div>
                              );
                          } else if (item.type === 'session') {
                              const sessionData = item.data as ClassSession & { isCancelled?: boolean; cancellationReason?: string; relatedEventId?: string; eventOverlap?: boolean; eventOverlapTitle?: string };
                              return (<ClassCard key={`session-${idx}`} session={sessionData} compact minimal={true} onSave={(updated) => handleSessionUpdate(day, updated)} workloadStatus={getWorkloadStatus((item.data as ClassSession).teacherName)} overlapWarning={sessionConflicts.has((item.data as ClassSession).id)} isAffectedByHoveredEvent={hoveredEventId === sessionData.relatedEventId} />);
                          } else {
                              const slot = item.data as typeof STANDARD_TIME_SLOTS[0];
                              return (<div key={`free-${idx}`} className="rounded-lg border border-dashed border-slate-200 flex flex-col items-center justify-center p-2 text-slate-300 hover:bg-slate-50 transition-all cursor-default"><span className="text-[8px] font-bold uppercase">{slot.startTime}</span></div>);
                          }
                      })}
                      {getTimelineItemsForDay(day).length === 0 && (
                        <div className="h-full min-h-[150px] rounded-lg border border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-300 bg-slate-50/30"><span className="text-[9px] font-bold uppercase tracking-wider opacity-50">Empty</span></div>
                      )}
                    </div>
                  </div>
                ))}
             </div>
          </div>
        ) : (
          /* Day View */
          <div className="p-8 max-w-4xl mx-auto animate-fade-in w-full">
            <div className="space-y-8 relative">
               <div className="absolute left-8 top-4 bottom-4 w-0.5 bg-indigo-100 hidden md:block"></div>
               {getTimelineItemsForDay(selectedDay).map((item, idx) => (
                 <div key={idx} className="relative pl-0 md:pl-24 group">
                   <div className={`absolute left-[25px] top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-4 shadow-lg z-10 hidden md:block transition-all ${item.type === 'session' ? 'bg-white border-indigo-500 group-hover:scale-125 group-hover:border-indigo-400' : item.type === 'event' ? 'bg-indigo-600 border-indigo-300 group-hover:scale-125' : 'bg-slate-100 border-slate-300'}`}></div>
                   {item.type === 'session' ? (
                       <ClassCard 
                            session={item.data as ClassSession & { isCancelled?: boolean; cancellationReason?: string; relatedEventId?: string; eventOverlap?: boolean; eventOverlapTitle?: string }} 
                            onSave={(updated) => handleSessionUpdate(selectedDay, updated)} 
                            workloadStatus={getWorkloadStatus((item.data as ClassSession).teacherName)} 
                            overlapWarning={sessionConflicts.has((item.data as ClassSession).id)} 
                            isAffectedByHoveredEvent={hoveredEventId === (item.data as any).relatedEventId}
                        />
                   ) : item.type === 'event' ? (
                       <div 
                            className="bg-gradient-to-r from-indigo-600 to-violet-700 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden cursor-help"
                            onMouseEnter={() => setHoveredEventId((item.data as CampusEvent).id)}
                            onMouseLeave={() => setHoveredEventId(null)}
                        >
                           <div className="flex justify-between items-start">
                               <div>
                                   <div className="flex items-center gap-2 mb-2"><span className="bg-white/20 px-3 py-1 rounded-full text-xs font-bold uppercase">Campus Update</span></div>
                                   <h3 className="text-2xl font-bold mb-2">{(item.data as CampusEvent).title}</h3>
                                   <p className="text-indigo-100">{(item.data as CampusEvent).description}</p>
                               </div>
                               <Megaphone size={32} className="text-white/20" />
                           </div>
                       </div>
                   ) : (
                       <div className="rounded-3xl border-2 border-dashed border-slate-200 p-6 flex items-center justify-between text-slate-300 hover:bg-slate-50 hover:border-slate-300 transition-all">
                           <div className="flex items-center gap-3"><Clock size={20} /><div><div className="text-lg font-display font-bold text-slate-400">{(item.data as any).startTime} - {(item.data as any).endTime}</div><div className="text-xs font-bold uppercase tracking-wider">Standard Slot Available</div></div></div><div className="px-3 py-1 rounded-full bg-slate-100 text-slate-400 text-xs font-bold">Free</div>
                       </div>
                   )}
                 </div>
               ))}
               {getTimelineItemsForDay(selectedDay).length === 0 && (
                 <div className="text-center py-32 bg-white/50 rounded-[3rem] border border-dashed border-slate-200"><div className="w-24 h-24 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full flex items-center justify-center mx-auto mb-6 text-indigo-300 shadow-sm"><Clock size={40} /></div><h3 className="text-2xl font-display font-bold text-slate-700">No Classes Scheduled</h3><p className="text-slate-400 mt-2">{selectedTeacher !== 'ALL' ? `${selectedTeacher} is not teaching on this day.` : `Enjoy your ${selectedDay} off!`}</p></div>
               )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface ClassCardProps {
    session: ClassSession & { isCancelled?: boolean; cancellationReason?: string; relatedEventId?: string; eventOverlap?: boolean; eventOverlapTitle?: string };
    compact?: boolean;
    minimal?: boolean;
    onSave?: (updatedSession: ClassSession) => void;
    workloadStatus?: { isOverloaded: boolean; message: string } | null;
    overlapWarning?: boolean;
    isAffectedByHoveredEvent?: boolean;
}

const ClassCard: React.FC<ClassCardProps> = ({ session, compact, minimal, onSave, workloadStatus, overlapWarning, isAffectedByHoveredEvent }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedSession, setEditedSession] = useState<ClassSession>(session);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => { setEditedSession(session); }, [session]);

  const durationDisplay = useMemo(() => {
      const start = parseTime(editedSession.startTime);
      const end = parseTime(editedSession.endTime);
      if (end <= start) return null;
      const diff = end - start;
      const h = Math.floor(diff / 60);
      const m = diff % 60;
      return `${h}h ${m}m`;
  }, [editedSession.startTime, editedSession.endTime]);

  const typeStyles = {
    Lecture: { border: 'border-blue-200', bg: 'bg-blue-50', text: 'text-blue-700', badge: 'bg-blue-600 text-white', gradient: 'from-blue-500 to-cyan-500', icon: BookOpen },
    Lab: { border: 'border-purple-200', bg: 'bg-purple-50', text: 'text-purple-700', badge: 'bg-purple-600 text-white', gradient: 'from-purple-500 to-pink-500', icon: Monitor },
    Tutorial: { border: 'border-emerald-200', bg: 'bg-emerald-50', text: 'text-emerald-700', badge: 'bg-emerald-600 text-white', gradient: 'from-emerald-500 to-teal-500', icon: Users },
  };

  const style = typeStyles[editedSession.type] || typeStyles.Lecture;

  const handleSaveClick = () => { setShowConfirm(true); };
  const confirmSave = () => { if (onSave) onSave(editedSession); setShowConfirm(false); setIsEditing(false); };
  const cancelEdit = () => { setEditedSession(session); setShowConfirm(false); setIsEditing(false); };

  const getCardBorder = () => {
      if (isAffectedByHoveredEvent) return 'ring-4 ring-pink-400 border-pink-500';
      if (session.isCancelled) return 'border-slate-300 bg-slate-100';
      if (isEditing) return 'ring-2 ring-indigo-400 scale-[1.02]';
      if (overlapWarning) return 'border-amber-400 ring-2 ring-amber-100 shadow-md';
      if (workloadStatus?.isOverloaded) return 'border-red-400 ring-2 ring-red-100 shadow-md';
      return style.border;
  };

  const getCardBg = () => {
      if (isAffectedByHoveredEvent) return 'bg-pink-50';
      if (session.isCancelled) return 'bg-slate-100 opacity-80 grayscale';
      if (overlapWarning) return 'bg-amber-50';
      if (workloadStatus?.isOverloaded) return 'bg-red-50';
      return 'bg-white'; // Removed opacity to fix "not showing full white" issue
  };

  const contentOpacity = session.isCancelled && !isAffectedByHoveredEvent ? 'opacity-50' : 'opacity-100';

  if (minimal) {
    return (
        <div className={`relative rounded-xl shadow-sm hover:shadow-md transition-all duration-300 border ${getCardBorder()} ${getCardBg()} p-4 group`}>
            <div className={`absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b ${session.isCancelled ? 'from-slate-400 to-slate-500' : style.gradient}`}></div>
            {session.isCancelled && (<div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none"><span className="bg-slate-800/80 text-white text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-full transform -rotate-12 border border-white/20 shadow-lg">Cancelled</span></div>)}
            {isAffectedByHoveredEvent && (<div className="absolute -top-2 -left-2 bg-pink-600 text-white p-1 rounded-full shadow-lg z-30 animate-bounce"><LinkIcon size={12} /></div>)}
            <div className="absolute -top-1 -right-1 flex gap-1">
                {workloadStatus?.isOverloaded && !session.isCancelled && (<div className="bg-red-500 rounded-full p-0.5 border-2 border-white z-10 shadow-sm animate-pulse" title={workloadStatus.message}><AlertTriangle size={10} className="text-white" /></div>)}
                {overlapWarning && !session.isCancelled && (<div className="bg-amber-500 rounded-full p-0.5 border-2 border-white z-10 shadow-sm animate-pulse" title="Schedule Conflict: Time Overlap"><TimerReset size={10} className="text-white" /></div>)}
                {session.eventOverlap && !session.isCancelled && (<div className="bg-purple-500 rounded-full p-0.5 border-2 border-white z-10 shadow-sm animate-pulse" title={`Event Overlap: ${session.eventOverlapTitle}`}><CalendarOff size={10} className="text-white" /></div>)}
            </div>
            <div className={`pl-2 ${contentOpacity}`}>
                <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center gap-1.5"><span className={`font-mono text-xs font-bold ${session.isCancelled ? 'text-slate-500 line-through' : 'text-slate-500'}`}>{session.startTime}</span>{durationDisplay && !session.isCancelled && (<span className="text-[9px] text-slate-400 bg-slate-100/50 px-1.5 py-0.5 rounded-md font-medium border border-slate-100 flex items-center gap-0.5"><Hourglass size={8} />{durationDisplay}</span>)}</div>
                    <span className={`text-[8px] font-bold uppercase px-1.5 py-0.5 rounded ${style.badge} flex items-center gap-1`}><style.icon size={10} className="shrink-0" />{session.type.slice(0,3)}</span>
                </div>
                <h4 className={`font-bold text-slate-800 text-sm leading-tight mb-2 truncate ${session.isCancelled ? 'line-through' : ''}`} title={session.subjectName}>{session.subjectName}</h4>
                <div className="flex items-center gap-1 text-[10px] text-slate-400"><MapPin size={10} className="text-slate-300" /><span className="truncate">{session.room}</span></div>
            </div>
        </div>
    );
  }

  return (
    <div className={`relative rounded-3xl shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group overflow-hidden ${compact ? 'p-0' : 'p-0'} border ${getCardBorder()} ${getCardBg()}`}>
      <div className={`h-2 w-full bg-gradient-to-r ${session.isCancelled ? 'from-slate-400 to-slate-500' : style.gradient}`}></div>
      {session.isCancelled && (<div className="absolute top-4 right-12 z-20 pointer-events-none"><span className="flex items-center gap-1 bg-red-50 text-red-600 text-[10px] font-extrabold uppercase tracking-widest px-3 py-1.5 rounded-full border border-red-100 shadow-sm"><Ban size={12} /> Cancelled</span></div>)}
      {isAffectedByHoveredEvent && (<div className="absolute top-4 left-4 bg-pink-600 text-white px-2 py-1 rounded-lg shadow-lg z-30 flex items-center gap-1 animate-pulse"><LinkIcon size={12} /> <span className="text-[10px] font-bold">Affected by Event</span></div>)}
      {showConfirm && (
          <div className="absolute inset-0 bg-white backdrop-blur-sm z-30 flex flex-col items-center justify-center p-4 text-center animate-fade-in">
              <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mb-2"><Save size={20} /></div>
              <h4 className="font-bold text-slate-800 mb-1">Save Changes?</h4>
              <div className="flex gap-2 w-full"><button onClick={cancelEdit} className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-bold">Cancel</button><button onClick={confirmSave} className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold">Confirm</button></div>
          </div>
      )}
      <div className={`${compact ? 'p-5' : 'p-8 flex items-center gap-8'} ${contentOpacity}`}>
        <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-20">
            {!isEditing && !session.isCancelled ? (<button onClick={() => setIsEditing(true)} className="p-2 bg-white shadow-sm border border-slate-100 rounded-full text-slate-400 hover:text-indigo-600 hover:border-indigo-200 transition-all" title="Edit Session"><Pencil size={14} /></button>) : null}
            {isEditing ? (<><button onClick={cancelEdit} className="p-2 bg-red-50 shadow-sm border border-red-100 rounded-full text-red-500 hover:bg-red-100 transition-all" title="Cancel"><X size={14} /></button><button onClick={handleSaveClick} className="p-2 bg-emerald-50 shadow-sm border border-emerald-100 rounded-full text-emerald-500 hover:bg-emerald-100 transition-all" title="Save"><Check size={14} /></button></>) : null}
        </div>
        {!isEditing && !session.isCancelled && (
            <div className="absolute top-4 right-12 flex flex-col items-end gap-1 z-10 pointer-events-none">
                {workloadStatus?.isOverloaded && (<div className="flex items-center gap-1.5 px-2.5 py-1 bg-red-100 text-red-700 rounded-full border border-red-200 shadow-sm animate-pulse" title={workloadStatus.message}><AlertTriangle size={14} /><span className="text-[10px] font-extrabold hidden sm:inline uppercase tracking-wider">Overload</span></div>)}
                {overlapWarning && (<div className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-100 text-amber-700 rounded-full border border-amber-200 shadow-sm animate-pulse" title="Lecturer Conflict: Double Booked"><TimerReset size={14} /><span className="text-[10px] font-extrabold hidden sm:inline uppercase tracking-wider">Conflict</span></div>)}
                {session.eventOverlap && (<div className="flex items-center gap-1.5 px-2.5 py-1 bg-purple-100 text-purple-700 rounded-full border border-purple-200 shadow-sm animate-pulse" title={`Event Overlap: ${session.eventOverlapTitle}`}><CalendarOff size={14} /><span className="text-[10px] font-extrabold hidden sm:inline uppercase tracking-wider">Event</span></div>)}
            </div>
        )}
        <div className={`${compact ? 'mb-3' : 'min-w-[140px] text-center border-r border-dashed border-slate-200 pr-8'}`}>
             <div className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">Start</div>
             {isEditing ? (
                 <div className="flex flex-col items-center gap-1">
                     <div className="relative w-full"><label className="text-[8px] font-bold text-slate-400 uppercase absolute left-1 -top-2 bg-white px-1">Start</label><input type="time" value={formatTimeForInput(editedSession.startTime)} onChange={(e) => setEditedSession({...editedSession, startTime: e.target.value})} className="w-full text-xs font-bold text-slate-800 bg-slate-50 border border-slate-200 rounded-md px-1 py-1 focus:ring-2 focus:ring-indigo-200 outline-none h-8" /></div>
                     <div className="h-4 w-0.5 bg-indigo-100 my-0.5 relative flex items-center justify-center"><div className="absolute bg-white border border-indigo-100 text-[9px] font-bold text-indigo-500 px-1.5 rounded-full whitespace-nowrap z-10">{durationDisplay || '-'}</div></div>
                     <div className="relative w-full"><label className="text-[8px] font-bold text-slate-400 uppercase absolute left-1 -top-2 bg-white px-1">End</label><input type="time" value={formatTimeForInput(editedSession.endTime)} onChange={(e) => setEditedSession({...editedSession, endTime: e.target.value})} className="w-full text-xs font-bold text-slate-500 bg-slate-50 border border-slate-200 rounded-md px-1 py-1 focus:ring-2 focus:ring-indigo-200 outline-none h-8" /></div>
                 </div>
             ) : (<><div className={`font-display font-bold text-slate-900 ${compact ? 'text-xl' : 'text-3xl'} ${session.isCancelled ? 'line-through decoration-red-400 decoration-2' : ''}`}>{session.startTime}</div><div className="flex flex-col items-center gap-0.5 mt-1"><div className="text-[10px] font-bold text-slate-400">{session.endTime}</div>{durationDisplay && !session.isCancelled && (<div className="text-[10px] font-bold text-indigo-400 bg-indigo-50/50 px-2 py-0.5 rounded-full border border-indigo-50 mt-0.5 flex items-center gap-1"><Clock size={10} />{durationDisplay}</div>)}</div></>)}
        </div>
        <div className="flex-1 min-w-0">
             <div className="flex justify-between items-start mb-2"><span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider shadow-sm ${style.badge} flex items-center gap-2`}><style.icon size={14} className="shrink-0" />{session.type}</span>{!compact && <ArrowRight size={20} className="text-slate-200 -rotate-45" />}</div>
             <h4 className={`font-display font-bold text-slate-800 mb-3 group-hover:text-indigo-700 transition-colors truncate ${compact ? 'text-base leading-tight' : 'text-2xl'} ${session.isCancelled ? 'line-through decoration-slate-300' : ''}`}>{session.subjectName}</h4>
             <div className={`flex flex-wrap gap-3 ${compact ? 'text-xs' : 'text-sm'}`}>
                <div className={`flex items-center gap-2 text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-lg max-w-full border ${isEditing ? 'border-indigo-200 bg-white' : 'border-transparent'}`}><User size={14} className={`shrink-0 ${workloadStatus?.isOverloaded || overlapWarning ? 'text-red-500' : 'text-indigo-400'}`} />{isEditing ? (<input type="text" value={editedSession.teacherName} onChange={(e) => setEditedSession({...editedSession, teacherName: e.target.value})} className="bg-transparent outline-none w-full font-medium placeholder:text-slate-300" placeholder="Lecturer Name" />) : (<span className={`font-medium truncate ${workloadStatus?.isOverloaded || overlapWarning ? 'text-red-600 font-bold' : ''}`}>{session.teacherName}</span>)}</div>
                <div className={`flex items-center gap-2 text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-lg border ${isEditing ? 'border-orange-200 bg-white' : 'border-transparent'}`}><MapPin size={14} className="text-orange-400 shrink-0" />{isEditing ? (<input type="text" value={editedSession.room} onChange={(e) => setEditedSession({...editedSession, room: e.target.value})} className="bg-transparent outline-none w-24 font-medium placeholder:text-slate-300" placeholder="Room" />) : (<span className="font-medium truncate">{session.room}</span>)}</div>
             </div>
        </div>
      </div>
      {!minimal && (<><div className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-slate-50 rounded-full border border-slate-100"></div><div className="absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-slate-50 rounded-full border border-slate-100"></div></>)}
    </div>
  );
};