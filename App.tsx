import React, { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { TimetableView } from './components/TimetableView';
import { AIGenerator } from './components/AIGenerator';
import { ResourceManager } from './components/ResourceManager';
import { EventManager } from './components/EventManager';
import { View, TimetableData, Teacher, Subject, CampusEvent } from './types';
import { INITIAL_TIMETABLE, MOCK_TEACHERS, MOCK_SUBJECTS, MOCK_EVENTS } from './constants';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.DASHBOARD);
  const [timetableData, setTimetableData] = useState<TimetableData>(INITIAL_TIMETABLE);
  const [teachers, setTeachers] = useState<Teacher[]>(MOCK_TEACHERS);
  const [subjects, setSubjects] = useState<Subject[]>(MOCK_SUBJECTS);
  const [events, setEvents] = useState<CampusEvent[]>(MOCK_EVENTS);

  const handleAddTeacher = (t: Teacher) => setTeachers([...teachers, t]);
  const handleDeleteTeacher = (id: string) => setTeachers(teachers.filter(t => t.id !== id));
  const handleUpdateTeacher = (updated: Teacher) => {
    setTeachers(teachers.map(t => t.id === updated.id ? updated : t));
  };
  
  const handleAddSubject = (s: Subject) => setSubjects([...subjects, s]);
  const handleDeleteSubject = (id: string) => setSubjects(subjects.filter(s => s.id !== id));
  const handleUpdateSubject = (updated: Subject) => {
    setSubjects(subjects.map(s => s.id === updated.id ? updated : s));
  };

  const handleAddEvent = (e: CampusEvent) => setEvents([...events, e]);
  const handleDeleteEvent = (id: string) => setEvents(events.filter(e => e.id !== id));

  const handleTimetableGenerated = (data: TimetableData) => {
    setTimetableData(data);
    setCurrentView(View.TIMETABLE);
  };

  const handleTimetableUpdate = (updatedData: TimetableData) => {
    setTimetableData(updatedData);
  };

  const renderContent = () => {
    switch (currentView) {
      case View.DASHBOARD:
        return <Dashboard data={timetableData} teachers={teachers} subjectCount={subjects.length} />;
      case View.TIMETABLE:
        return <TimetableView data={timetableData} onUpdate={handleTimetableUpdate} teachers={teachers} events={events} />;
      case View.GENERATOR:
        return <AIGenerator subjects={subjects} teachers={teachers} onTimetableGenerated={handleTimetableGenerated} />;
      case View.TEACHERS:
        return <ResourceManager 
          type="TEACHER" 
          items={teachers} 
          onAdd={handleAddTeacher} 
          onDelete={handleDeleteTeacher} 
          onUpdate={handleUpdateTeacher}
          subjectsForLookup={subjects}
        />;
      case View.SUBJECTS:
        return <ResourceManager 
          type="SUBJECT" 
          items={subjects} 
          onAdd={handleAddSubject} 
          onDelete={handleDeleteSubject} 
          onUpdate={handleUpdateSubject}
        />;
      case View.EVENTS:
        return <EventManager 
          events={events}
          onAddEvent={handleAddEvent}
          onDeleteEvent={handleDeleteEvent}
        />;
      default:
        return <Dashboard data={timetableData} teachers={teachers} subjectCount={subjects.length} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-900 font-sans selection:bg-indigo-500 selection:text-white relative">
      <Sidebar currentView={currentView} onChangeView={setCurrentView} />
      
      {/* Adjusted margin-left to accommodate floating sidebar width (72 + margin) */}
      <main className="flex-1 md:pl-80 p-6 md:p-8 min-h-screen">
        <div className="max-w-[1600px] mx-auto h-full">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default App;