export enum View {
  DASHBOARD = 'DASHBOARD',
  TIMETABLE = 'TIMETABLE',
  GENERATOR = 'GENERATOR',
  TEACHERS = 'TEACHERS',
  SUBJECTS = 'SUBJECTS',
  EVENTS = 'EVENTS'
}

export enum DayOfWeek {
  MONDAY = 'Monday',
  TUESDAY = 'Tuesday',
  WEDNESDAY = 'Wednesday',
  THURSDAY = 'Thursday',
  FRIDAY = 'Friday',
  SATURDAY = 'Saturday',
  SUNDAY = 'Sunday'
}

export enum StaffType {
  COORDINATOR = 'Coordinator',
  FULL_TIME = 'Full Time Staff',
  VISITING = 'Visiting Staff'
}

export enum EventTarget {
  ALL = 'All Campus',
  DEPARTMENT = 'Specific Department',
  BATCH = 'Specific Batch'
}

export enum EventType {
  CAMPUS = 'Campus Special',
  SOCIETY = 'Society Event',
  HOLIDAY = 'Public Holiday'
}

export interface CampusEvent {
  id: string;
  title: string;
  description: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  target: EventTarget;
  targetValue?: string; // Dept Name or Batch Name
  type: EventType;
  autoCancelSessions?: boolean; // Added for event cancellation logic
}

export interface Teacher {
  id: string;
  name: string;
  specialty: string;
  color: string; // Hex code for UI
  unavailable?: string; // New field for availability constraints
  staffType: StaffType; // New field for staff categorization
  notes?: string; // New field for additional details
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  credits: number;
  department?: string;
  batch?: string;
  prerequisites?: string; // Added prerequisites field
}

export interface ClassSession {
  id: string;
  subjectName: string;
  teacherName: string;
  room: string;
  startTime: string; // "09:00"
  endTime: string;   // "10:30"
  type: 'Lecture' | 'Lab' | 'Tutorial';
}

export interface DailySchedule {
  day: DayOfWeek;
  sessions: ClassSession[];
}

export interface TimetableData {
  programName: string;
  department: string;
  batch: string;
  semester: string;
  schedule: DailySchedule[];
}