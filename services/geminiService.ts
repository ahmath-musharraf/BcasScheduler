import { GoogleGenAI, Type } from "@google/genai";
import { Subject, Teacher, TimetableData } from "../types";

const getClient = () => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
        throw new Error("API Key not found in environment variables");
    }
    return new GoogleGenAI({ apiKey });
};

export const generateTimetableWithGemini = async (
    department: string,
    batch: string,
    programName: string,
    semester: string,
    preferredRoom: string,
    subjects: Subject[],
    teachers: Teacher[],
    constraints: string
): Promise<TimetableData> => {
    const ai = getClient();

    const prompt = `
    Create a realistic and optimized weekly class timetable for BCAS Campus.
    
    Context:
    - Department: ${department}
    - Batch: ${batch}
    - Program: ${programName}
    - Semester: ${semester}
    - Preferred Venue: ${preferredRoom}
    
    Resources:
    - Total Lecture Halls available: 12
    - Total Computer Labs available: 4
    
    Input Data:
    - Available Subjects: ${JSON.stringify(subjects.map(s => ({
        name: s.name,
        prereq: s.prerequisites || "None"
    })))}
    - Available Teachers: ${JSON.stringify(teachers.map(t => ({
        name: t.name,
        specialty: t.specialty,
        type: t.staffType,
        constraints: t.unavailable ? `Unavailable: ${t.unavailable}` : "None"
    })))}
    
    User Constraints:
    ${constraints}
    
    Rules:
    1. Assign rooms explicitly (e.g., "Hall 1" to "Hall 12", "Comp Lab 1" to "Comp Lab 4").
    2. STRICTLY do not exceed 4 Computer Lab sessions happening simultaneously across the campus (simulate this by not overbooking labs in this batch).
    3. Standard Slots: 08:30-10:30, 10:45-12:45, 13:30-15:30, 15:45-17:45.
    4. Ensure a mix of Lecture and Lab types where appropriate.
    5. Do not double book teachers.
    6. RESPECT TEACHER AVAILABILITY: If a teacher is marked unavailable on a specific day or time, DO NOT schedule them then.
    7. STAFF TYPE RULES: 
       - 'Visiting Staff' usually have very limited availability (often weekends or specific evenings), prioritize their slots if constraints are given. 
       - 'Coordinators' might have administrative duties, so avoid overloading them with back-to-back classes.
    
    Return a JSON object matching the provided schema.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        department: { type: Type.STRING },
                        batch: { type: Type.STRING },
                        programName: { type: Type.STRING },
                        semester: { type: Type.STRING },
                        schedule: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    day: { type: Type.STRING, enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] },
                                    sessions: {
                                        type: Type.ARRAY,
                                        items: {
                                            type: Type.OBJECT,
                                            properties: {
                                                id: { type: Type.STRING },
                                                subjectName: { type: Type.STRING },
                                                teacherName: { type: Type.STRING },
                                                room: { type: Type.STRING },
                                                startTime: { type: Type.STRING },
                                                endTime: { type: Type.STRING },
                                                type: { type: Type.STRING, enum: ["Lecture", "Lab", "Tutorial"] }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        });

        const resultText = response.text;
        if (!resultText) throw new Error("No data returned from AI");
        
        const parsedData = JSON.parse(resultText) as TimetableData;
        
        // Critical: Data sanitization to prevent "Cannot read properties of undefined (reading 'find')"
        // If AI returns null/undefined for schedule, default to empty array.
        if (!parsedData) {
             throw new Error("AI returned invalid JSON structure");
        }
        
        if (!Array.isArray(parsedData.schedule)) {
            console.warn("Schedule was not an array, resetting to empty.");
            parsedData.schedule = [];
        }
        
        // Ensure every day entry in schedule is an object
        parsedData.schedule = parsedData.schedule.filter(day => day && typeof day === 'object');

        return parsedData;

    } catch (error) {
        console.error("Error generating timetable:", error);
        throw error;
    }
};