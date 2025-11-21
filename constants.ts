import { Teacher, Subject, DayOfWeek, TimetableData, StaffType, CampusEvent, EventType, EventTarget } from './types';

export const APP_NAME = "BCAS Scheduler";
export const CAMPUS_NAME = "BCAS Campus";

export const DEPARTMENTS = [
  "School of Computing",
  "Access Program",
  "CCDT",
  "School of Quantity Surveying (QS)",
  "School of Civil Engineering",
  "School of Business Management",
  "Diploma in English"
];

export const BATCHES = [
  "Batch 1", "Batch 2", "Batch 3", "Batch 4", "Batch 5", "Batch 6", "Batch 7", "Batch 8"
];

export const STAFF_TYPES = [
  StaffType.COORDINATOR,
  StaffType.FULL_TIME,
  StaffType.VISITING
];

export const WORKLOAD_LIMITS: Record<StaffType, number> = {
  [StaffType.COORDINATOR]: 16,
  [StaffType.FULL_TIME]: 24,
  [StaffType.VISITING]: 8
};

export const COLORS = [
  "#F87171", // Red
  "#FB923C", // Orange
  "#FACC15", // Yellow
  "#4ADE80", // Green
  "#2DD4BF", // Teal
  "#60A5FA", // Blue
  "#818CF8", // Indigo
  "#A78BFA", // Purple
  "#F472B6", // Pink
];

export const MOCK_EVENTS: CampusEvent[] = [
  {
    id: 'e1',
    title: 'IT Society Hackathon Launch',
    description: 'All Computing students must attend the launch event at the main auditorium.',
    day: DayOfWeek.FRIDAY,
    startTime: '08:30',
    endTime: '12:30',
    target: EventTarget.DEPARTMENT,
    targetValue: 'School of Computing',
    type: EventType.SOCIETY
  },
  {
    id: 'e2',
    title: 'Campus Cleaning Day',
    description: 'Voluntary program for all staff and students.',
    day: DayOfWeek.SATURDAY,
    startTime: '08:00',
    endTime: '12:00',
    target: EventTarget.ALL,
    type: EventType.CAMPUS
  }
];

// Total 24 Staff configured as requested with Staff Types
export const MOCK_TEACHERS: Teacher[] = [
  // IT (Computing) - 10 Staff
  { id: 't1', name: "Dr. Alan Turing", specialty: "Computing", color: "#60A5FA", unavailable: "Mondays", staffType: StaffType.COORDINATOR, notes: "Expert in AI" },
  { id: 't2', name: "Prof. Grace Hopper", specialty: "Computing", color: "#3B82F6", staffType: StaffType.FULL_TIME },
  { id: 't3', name: "Dr. Ada Lovelace", specialty: "Computing", color: "#2563EB", unavailable: "Friday afternoons", staffType: StaffType.FULL_TIME },
  { id: 't4', name: "Mr. Linus Torvalds", specialty: "Computing", color: "#1D4ED8", staffType: StaffType.VISITING },
  { id: 't5', name: "Ms. Margaret Hamilton", specialty: "Computing", color: "#60A5FA", staffType: StaffType.FULL_TIME },
  { id: 't6', name: "Mr. Tim Berners-Lee", specialty: "Computing", color: "#3B82F6", unavailable: "Tue, Thu", staffType: StaffType.VISITING },
  { id: 't7', name: "Dr. Dennis Ritchie", specialty: "Computing", color: "#2563EB", staffType: StaffType.FULL_TIME },
  { id: 't8', name: "Ms. Radia Perlman", specialty: "Computing", color: "#1D4ED8", staffType: StaffType.COORDINATOR },
  { id: 't9', name: "Mr. Ken Thompson", specialty: "Computing", color: "#93C5FD", staffType: StaffType.FULL_TIME },
  { id: 't10', name: "Dr. Barbara Liskov", specialty: "Computing", color: "#BFDBFE", staffType: StaffType.VISITING },

  // Business Management - 4 Staff
  { id: 't11', name: "Mr. Bill Gates", specialty: "Business", color: "#4ADE80", unavailable: "Wed", staffType: StaffType.VISITING },
  { id: 't12', name: "Ms. Indra Nooyi", specialty: "Business", color: "#22C55E", staffType: StaffType.COORDINATOR },
  { id: 't13', name: "Mr. Warren Buffett", specialty: "Business", color: "#16A34A", staffType: StaffType.FULL_TIME },
  { id: 't14', name: "Dr. Peter Drucker", specialty: "Business", color: "#15803D", staffType: StaffType.FULL_TIME },

  // QS (Quantity Surveying) - 5 Staff
  { id: 't15', name: "Eng. Isambard Brunel", specialty: "QS", color: "#A78BFA", staffType: StaffType.COORDINATOR },
  { id: 't16', name: "Ms. Zaha Hadid", specialty: "QS", color: "#8B5CF6", unavailable: "Mon", staffType: StaffType.VISITING },
  { id: 't17', name: "Mr. Frank Lloyd Wright", specialty: "QS", color: "#7C3AED", staffType: StaffType.FULL_TIME },
  { id: 't18', name: "Mr. Le Corbusier", specialty: "QS", color: "#6D28D9", staffType: StaffType.FULL_TIME },
  { id: 't19', name: "Ms. Julia Morgan", specialty: "QS", color: "#C4B5FD", staffType: StaffType.VISITING },

  // Civil Engineering - 2 Staff
  { id: 't20', name: "Dr. Karl Terzaghi", specialty: "Civil", color: "#F472B6", staffType: StaffType.FULL_TIME },
  { id: 't21', name: "Eng. Emily Roebling", specialty: "Civil", color: "#EC4899", staffType: StaffType.COORDINATOR },

  // Diploma in English - 3 Staff
  { id: 't22', name: "Mr. William Shakespeare", specialty: "English", color: "#FB923C", staffType: StaffType.VISITING },
  { id: 't23', name: "Ms. Jane Austen", specialty: "English", color: "#F97316", staffType: StaffType.FULL_TIME },
  { id: 't24', name: "Mr. Charles Dickens", specialty: "English", color: "#EA580C", staffType: StaffType.FULL_TIME },
];

export const MOCK_SUBJECTS: Subject[] = [
  { id: '101', name: "Software Engineering", code: "SE101", credits: 3, department: "School of Computing", batch: "Batch 4" },
  { id: '102', name: "Web Development", code: "SE102", credits: 3, department: "School of Computing", batch: "Batch 4", prerequisites: "SE101" },
  { id: '103', name: "Database Design", code: "SE103", credits: 3, department: "School of Computing", batch: "Batch 4", prerequisites: "SE101" },
  { id: '104', name: "Project Management", code: "BM101", credits: 2, department: "School of Business Management", batch: "Batch 5" },
  { id: '105', name: "Networking", code: "NW101", credits: 3, department: "School of Computing", batch: "Batch 3" },
  { id: '106', name: "Construction Tech", code: "QS201", credits: 4, department: "School of Quantity Surveying (QS)", batch: "Batch 2" },
  { id: '107', name: "Business Ethics", code: "BM103", credits: 2, department: "School of Business Management", batch: "Batch 5" },
  { id: '108', name: "Advanced Grammar", code: "ENG104", credits: 2, department: "Diploma in English", batch: "Batch 1" },
  { id: '109', name: "Structural Analysis", code: "CIV101", credits: 4, department: "School of Civil Engineering", batch: "Batch 6", prerequisites: "CIV100" },
];

export const INITIAL_TIMETABLE: TimetableData = {
  programName: "HND in Computing",
  department: "School of Computing",
  batch: "Batch 4",
  semester: "Semester 2",
  schedule: [
    {
      day: DayOfWeek.MONDAY,
      sessions: [
        { id: 's1', subjectName: "Software Engineering", teacherName: "Dr. Alan Turing", room: "Lab A", startTime: "08:30", endTime: "10:30", type: 'Lecture' },
        { id: 's2', subjectName: "Web Development", teacherName: "Dr. Alan Turing", room: "Lab A", startTime: "10:30", endTime: "12:30", type: 'Lab' },
      ]
    },
    {
      day: DayOfWeek.TUESDAY,
      sessions: [
        { id: 's3', subjectName: "Database Design", teacherName: "Prof. Grace Hopper", room: "Lecture Hall 1", startTime: "08:30", endTime: "10:30", type: 'Lecture' },
      ]
    },
    {
      day: DayOfWeek.WEDNESDAY,
      sessions: [
        { id: 's4', subjectName: "Project Management", teacherName: "Mr. Bill Gates", room: "Room 304", startTime: "13:30", endTime: "15:30", type: 'Lecture' },
      ]
    },
    {
      day: DayOfWeek.THURSDAY,
      sessions: [],
    },
    {
      day: DayOfWeek.FRIDAY,
      sessions: [
        { id: 's5', subjectName: "Networking", teacherName: "Mr. Linus Torvalds", room: "Network Lab", startTime: "08:30", endTime: "10:30", type: 'Lab' },
      ]
    },
    {
      day: DayOfWeek.SATURDAY,
      sessions: [],
    },
    {
      day: DayOfWeek.SUNDAY,
      sessions: [],
    },
  ]
};