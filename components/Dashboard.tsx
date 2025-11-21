import React, { useEffect, useState } from 'react';
import { TimetableData, Teacher } from '../types';
import { StatCard } from './StatCard';
import { BATCHES } from '../constants';
import { Book, Users, Clock, CalendarCheck, GraduationCap, MapPin, Sun, Moon, CloudSun, Layers, Building2, UserCheck } from 'lucide-react';

interface DashboardProps {
  data: TimetableData;
  teachers: Teacher[];
  subjectCount: number;
}

export const Dashboard: React.FC<DashboardProps> = ({ data, teachers, subjectCount }) => {
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const [timeOfDay, setTimeOfDay] = useState<'Morning' | 'Afternoon' | 'Evening'>('Morning');

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setTimeOfDay('Morning');
    else if (hour < 17) setTimeOfDay('Afternoon');
    else setTimeOfDay('Evening');
  }, []);

  const GreetingIcon = {
    Morning: Sun,
    Afternoon: CloudSun,
    Evening: Moon
  }[timeOfDay];
  
  const teacherCount = teachers.length;
  // Calculate availability stats
  const fullyAvailableCount = teachers.filter(t => !t.unavailable || t.unavailable.trim() === '').length;
  const availabilityPercentage = teacherCount > 0 ? Math.round((fullyAvailableCount / teacherCount) * 100) : 0;

  // Robust access with safe fallbacks
  const schedule = Array.isArray(data?.schedule) ? data.schedule : [];
  const todaySchedule = schedule.find(d => d && d.day === today) || { sessions: [] };
  
  const totalClasses = schedule.reduce((acc, day) => {
    return acc + (Array.isArray(day?.sessions) ? day.sessions.length : 0);
  }, 0);

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      {/* Greeting Widget */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
             <div className="flex items-center gap-2 text-slate-500 font-medium mb-1">
                <GreetingIcon size={18} className={timeOfDay === 'Morning' ? 'text-orange-400' : 'text-indigo-400'} />
                <span>Good {timeOfDay}, Admin</span>
             </div>
             <h2 className="text-3xl font-display font-bold text-slate-900">
                Welcome to <span className="text-indigo-600">BCAS Campus</span>
             </h2>
        </div>
        <div className="flex items-center gap-3 bg-white px-5 py-2.5 rounded-full shadow-sm border border-slate-200/60 backdrop-blur-sm">
            <div className="relative">
                <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping absolute"></div>
                <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full relative"></div>
            </div>
            <span className="text-sm font-bold text-slate-600">System Online</span>
        </div>
      </div>

      {/* Hero Section */}
      <div className="relative rounded-[2.5rem] overflow-hidden bg-[#1e1b4b] text-white shadow-2xl transform transition-all hover:scale-[1.005] duration-500 group">
        {/* Abstract shapes */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-500/30 rounded-full filter blur-[100px] mix-blend-screen group-hover:bg-indigo-500/40 transition-colors duration-700"></div>
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-purple-500/20 rounded-full filter blur-[80px] mix-blend-screen"></div>
        
        <div className="relative p-8 md:p-12 flex flex-col md:flex-row justify-between items-end gap-6">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-bold uppercase tracking-widest text-indigo-200 mb-4 shadow-lg">
              Academic Year 2025
            </div>
            <h1 className="text-4xl md:text-6xl font-display font-bold mb-2 tracking-tight leading-tight">
              {data?.department || 'School of Computing'}
            </h1>
            <div className="text-indigo-100 text-lg flex flex-wrap items-center gap-3 mt-4">
              <span className="flex items-center gap-2 bg-indigo-900/50 px-3 py-1.5 rounded-xl border border-indigo-500/30 backdrop-blur-sm">
                  <GraduationCap size={18} className="text-indigo-300" />
                  {data?.programName || 'Select Program'} 
              </span>
              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full hidden sm:block"></span> 
              <span className="font-medium">{data?.batch || 'General'}</span>
            </div>
          </div>
          
          <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-6 border border-white/10 min-w-[180px] shadow-xl relative overflow-hidden group/card">
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover/card:opacity-100 transition-opacity"></div>
            <p className="text-indigo-200 text-[10px] uppercase tracking-widest font-bold mb-1">Current Semester</p>
            <p className="text-3xl font-display font-bold">{data?.semester || 'N/A'}</p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6">
        <StatCard 
          title="Weekly Sessions" 
          value={totalClasses} 
          icon={CalendarCheck} 
          color="indigo" 
          trend="+2 New"
        />
        <StatCard 
          title="Active Modules" 
          value={subjectCount} 
          icon={Book} 
          color="emerald" 
        />
        <StatCard 
          title="Lecturers" 
          value={teacherCount} 
          icon={Users} 
          color="orange" 
        />
        <StatCard 
          title="Staff Availability" 
          value={`${availabilityPercentage}%`} 
          icon={UserCheck} 
          color="emerald" 
          trend={`${fullyAvailableCount}/${teacherCount} Open`}
        />
        <StatCard 
          title="Total Batches" 
          value={BATCHES.length} 
          icon={Layers} 
          color="purple" 
        />
        <StatCard 
          title="Campus Rooms" 
          value="16" 
          icon={Building2} 
          color="blue" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Today's Schedule */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
             <h2 className="text-2xl font-display font-bold text-slate-800 flex items-center gap-3">
               <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center shadow-sm">
                 <Clock size={20} />
               </div>
               Today's Agenda <span className="text-slate-400 font-normal text-base font-sans ml-2 border-l border-slate-300 pl-3">{today}</span>
             </h2>
          </div>

          <div className="bg-white/80 backdrop-blur-md rounded-[2rem] shadow-xl shadow-slate-200/50 border border-white p-2 overflow-hidden">
            {(!todaySchedule?.sessions || todaySchedule.sessions.length === 0) ? (
              <div className="text-center py-20 bg-slate-50/50 rounded-[1.5rem] border border-dashed border-slate-200">
                <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mx-auto mb-4 text-indigo-200 shadow-sm animate-pulse">
                  <CalendarCheck size={40} />
                </div>
                <h3 className="text-slate-800 font-display font-bold text-xl">No Classes Today</h3>
                <p className="text-slate-500 max-w-xs mx-auto mt-2">The schedule is clear. Enjoy your free time or catch up on studies.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {todaySchedule.sessions.map((session, idx) => (
                  <div key={idx} className="p-5 bg-white hover:bg-indigo-50/50 transition-all duration-300 rounded-[1.5rem] group border border-slate-100 hover:border-indigo-100 shadow-sm hover:shadow-md relative overflow-hidden">
                    {/* Decorative accent */}
                    <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-indigo-400 to-purple-500"></div>
                    
                    <div className="flex flex-col sm:flex-row sm:items-center gap-5 pl-3">
                      <div className="min-w-[100px] text-center sm:text-left">
                         <div className="text-xl font-display font-bold text-slate-800">{session.startTime}</div>
                         <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">{session.endTime}</div>
                      </div>
                      
                      <div className="hidden sm:block w-px h-12 bg-slate-200 group-hover:bg-indigo-200 transition-colors"></div>
                      
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1.5">
                          <h3 className="font-bold font-display text-lg text-slate-800 group-hover:text-indigo-700 transition-colors">{session.subjectName}</h3>
                          <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm
                            ${session.type === 'Lab' ? 'bg-purple-100 text-purple-700' : 
                              session.type === 'Tutorial' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                            {session.type}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
                          <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
                            <Users size={14} className="text-indigo-500" />
                            <span className="font-medium">{session.teacherName}</span>
                          </div>
                          <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
                            <MapPin size={14} className="text-orange-500" />
                            <span className="font-medium">{session.room}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="sm:ml-auto">
                         <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center opacity-0 group-hover:opacity-100 transform translate-x-4 group-hover:translate-x-0 transition-all duration-300">
                            <Clock size={20} />
                         </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Notice Board */}
        <div className="bg-[#0f172a] rounded-[2.5rem] p-8 text-white relative overflow-hidden h-fit shadow-2xl">
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600 rounded-full mix-blend-overlay filter blur-3xl opacity-20 -mr-16 -mt-16 animate-pulse"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-600 rounded-full mix-blend-overlay filter blur-3xl opacity-20 -ml-16 -mb-16"></div>
            
            <h3 className="text-xl font-display font-bold mb-8 relative z-10 flex items-center gap-3">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
              </span>
              Campus Updates
            </h3>
            
            <div className="space-y-4 relative z-10">
              <div className="bg-white/5 backdrop-blur-sm p-5 rounded-3xl border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all cursor-pointer hover:translate-x-1 group">
                <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider bg-indigo-500/20 px-2 py-1 rounded-md">Computing</span>
                    <span className="text-[10px] text-slate-400">2h ago</span>
                </div>
                <h4 className="font-bold text-sm mb-2 group-hover:text-indigo-300 transition-colors">Hackathon 2025 Registration</h4>
                <p className="text-xs text-slate-400 leading-relaxed">Registration for the annual BCAS Hackathon is now open. Form your teams!</p>
              </div>

              <div className="bg-white/5 backdrop-blur-sm p-5 rounded-3xl border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all cursor-pointer hover:translate-x-1 group">
                <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider bg-emerald-500/20 px-2 py-1 rounded-md">Exam Unit</span>
                    <span className="text-[10px] text-slate-400">5h ago</span>
                </div>
                <h4 className="font-bold text-sm mb-2 group-hover:text-emerald-300 transition-colors">Semester 1 Final Exams</h4>
                <p className="text-xs text-slate-400 leading-relaxed">Draft timetable has been published on the student LMS.</p>
              </div>
            </div>
            
            <button className="w-full mt-6 py-3 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-medium transition-colors border border-white/5">
                View All Notices
            </button>
        </div>
      </div>
    </div>
  );
};