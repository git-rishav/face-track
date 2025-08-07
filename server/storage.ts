import {
  type User,
  type InsertUser,
  type Class,
  type InsertClass,
  type Student,
  type InsertStudent,
  type ClassEnrollment,
  type InsertClassEnrollment,
  type AttendanceRecord,
  type InsertAttendanceRecord,
  type AttendanceEntry,
  type InsertAttendanceEntry,
  type ClassWithStats,
  type StudentWithClasses,
  type AttendanceRecordWithDetails,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<InsertUser>): Promise<User | undefined>;

  // Class methods
  getClasses(facultyId: string): Promise<ClassWithStats[]>;
  getClass(id: string): Promise<Class | undefined>;
  createClass(classData: InsertClass): Promise<Class>;
  updateClass(id: string, classData: Partial<InsertClass>): Promise<Class | undefined>;
  deleteClass(id: string): Promise<boolean>;

  // Student methods
  getStudents(facultyId?: string): Promise<StudentWithClasses[]>;
  getStudent(id: string): Promise<Student | undefined>;
  getStudentByStudentId(studentId: string): Promise<Student | undefined>;
  createStudent(student: InsertStudent): Promise<Student>;
  updateStudent(id: string, student: Partial<InsertStudent>): Promise<Student | undefined>;
  deleteStudent(id: string): Promise<boolean>;

  // Enrollment methods
  enrollStudent(enrollment: InsertClassEnrollment): Promise<ClassEnrollment>;
  unenrollStudent(classId: string, studentId: string): Promise<boolean>;
  getClassEnrollments(classId: string): Promise<(ClassEnrollment & { student: Student })[]>;
  getStudentEnrollments(studentId: string): Promise<(ClassEnrollment & { class: Class })[]>;

  // Attendance methods
  getAttendanceRecords(facultyId: string, filters?: { classId?: string; fromDate?: Date; toDate?: Date }): Promise<AttendanceRecordWithDetails[]>;
  getAttendanceRecord(id: string): Promise<AttendanceRecordWithDetails | undefined>;
  createAttendanceRecord(record: InsertAttendanceRecord): Promise<AttendanceRecord>;
  createAttendanceEntry(entry: InsertAttendanceEntry): Promise<AttendanceEntry>;
  getAttendanceStats(facultyId: string): Promise<{
    activeClasses: number;
    totalStudents: number;
    averageAttendance: number;
    classesToday: number;
  }>;
  
  // Recent activities
  getRecentActivities(facultyId: string): Promise<Array<{
    id: string;
    type: 'class_created' | 'student_registered' | 'attendance_recorded';
    title: string;
    description: string;
    timestamp: Date;
    icon: string;
    data?: any;
  }>>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private classes: Map<string, Class> = new Map();
  private students: Map<string, Student> = new Map();
  private enrollments: Map<string, ClassEnrollment> = new Map();
  private attendanceRecords: Map<string, AttendanceRecord> = new Map();
  private attendanceEntries: Map<string, AttendanceEntry> = new Map();

  constructor() {
    this.initializeDefaultData();
  }

  private initializeDefaultData() {
    // Create default faculty user
    const defaultUser: User = {
      id: "faculty-1",
      username: "faculty",
      password: "password123", // In production, this should be hashed
      name: "Dr. Sarah Johnson",
      email: "sarah.johnson@university.edu",
      department: "Computer Science",
    };
    this.users.set(defaultUser.id, defaultUser);

    // Create some default classes
    const classes = [
      {
        id: "class-1",
        facultyId: "faculty-1",
        name: "Introduction to Programming",
        courseCode: "CS101",
        section: "Section A",
        startTime: "09:00",
        endTime: "10:30",
        days: ["Monday", "Wednesday", "Friday"],
        location: "Room 201, Science Building",
        semester: "Fall 2024",
        isActive: true,
        createdAt: new Date(),
      },
      {
        id: "class-2",
        facultyId: "faculty-1",
        name: "Data Structures",
        courseCode: "CS205",
        section: "Section B",
        startTime: "14:00",
        endTime: "15:30",
        days: ["Tuesday", "Thursday"],
        location: "Room 105, Computer Lab",
        semester: "Fall 2024",
        isActive: true,
        createdAt: new Date(),
      },
      {
        id: "class-3",
        facultyId: "faculty-1",
        name: "Algorithms",
        courseCode: "CS302",
        section: "Section A",
        startTime: "16:00",
        endTime: "17:30",
        days: ["Tuesday", "Thursday"],
        location: "Room 301, Science Building",
        semester: "Fall 2024",
        isActive: true,
        createdAt: new Date(),
      },
    ];

    classes.forEach(cls => this.classes.set(cls.id, cls));

    // Create some default students
    const students = [
      {
        id: "student-1",
        studentId: "S2024001",
        firstName: "Emily",
        lastName: "Rodriguez",
        email: "emily.rodriguez@university.edu",
        photo: null,
        faceData: null,
        isActive: true,
        createdAt: new Date(),
      },
      {
        id: "student-2",
        studentId: "S2024002",
        firstName: "Michael",
        lastName: "Chen",
        email: "michael.chen@university.edu",
        photo: null,
        faceData: null,
        isActive: true,
        createdAt: new Date(),
      },
      {
        id: "student-3",
        studentId: "S2024003",
        firstName: "Sarah",
        lastName: "Thompson",
        email: "sarah.thompson@university.edu",
        photo: null,
        faceData: null,
        isActive: true,
        createdAt: new Date(),
      },
    ];

    students.forEach(student => this.students.set(student.id, student));

    // Create some enrollments
    const enrollments = [
      { id: "enroll-1", classId: "class-1", studentId: "student-1", enrolledAt: new Date() },
      { id: "enroll-2", classId: "class-1", studentId: "student-2", enrolledAt: new Date() },
      { id: "enroll-3", classId: "class-2", studentId: "student-1", enrolledAt: new Date() },
      { id: "enroll-4", classId: "class-2", studentId: "student-3", enrolledAt: new Date() },
      { id: "enroll-5", classId: "class-3", studentId: "student-2", enrolledAt: new Date() },
    ];

    enrollments.forEach(enrollment => this.enrollments.set(enrollment.id, enrollment));
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      email: insertUser.email || null,
      department: insertUser.department || null
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: string, userData: Partial<InsertUser>): Promise<User | undefined> {
    const existingUser = this.users.get(id);
    if (!existingUser) return undefined;

    const updatedUser = { ...existingUser, ...userData };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async getClasses(facultyId: string): Promise<ClassWithStats[]> {
    const facultyClasses = Array.from(this.classes.values()).filter(cls => cls.facultyId === facultyId);
    
    return facultyClasses.map(cls => {
      const enrollments = Array.from(this.enrollments.values()).filter(e => e.classId === cls.id);
      const enrollmentCount = enrollments.length;
      
      // Calculate average attendance
      const attendanceRecords = Array.from(this.attendanceRecords.values()).filter(r => r.classId === cls.id);
      const averageAttendance = attendanceRecords.length > 0 
        ? attendanceRecords.reduce((sum, record) => {
            const present = record.presentCount || 0;
            const total = record.totalStudents || 0;
            return sum + (total > 0 ? (present / total * 100) : 0);
          }, 0) / attendanceRecords.length
        : 0;

      return {
        ...cls,
        enrollmentCount,
        averageAttendance: Math.round(averageAttendance * 100) / 100,
      };
    });
  }

  async getClass(id: string): Promise<Class | undefined> {
    return this.classes.get(id);
  }

  async createClass(classData: InsertClass): Promise<Class> {
    const id = randomUUID();
    const newClass: Class = {
      ...classData,
      id,
      createdAt: new Date(),
      section: classData.section || null,
      startTime: classData.startTime || null,
      endTime: classData.endTime || null,
      location: classData.location || null,
      semester: classData.semester || null,
      isActive: classData.isActive ?? true,
      days: classData.days || null
    };
    this.classes.set(id, newClass);
    return newClass;
  }

  async updateClass(id: string, classData: Partial<InsertClass>): Promise<Class | undefined> {
    const existingClass = this.classes.get(id);
    if (!existingClass) return undefined;

    const updatedClass = { ...existingClass, ...classData };
    this.classes.set(id, updatedClass);
    return updatedClass;
  }

  async deleteClass(id: string): Promise<boolean> {
    return this.classes.delete(id);
  }

  async getStudents(facultyId?: string): Promise<StudentWithClasses[]> {
    const students = Array.from(this.students.values()).filter(s => s.isActive);
    
    return students.map(student => {
      const enrollments = Array.from(this.enrollments.values()).filter(e => e.studentId === student.id);
      let classes = enrollments.map(e => this.classes.get(e.classId)).filter(Boolean) as Class[];
      
      if (facultyId) {
        classes = classes.filter(cls => cls.facultyId === facultyId);
      }

      // Calculate attendance percentage
      const attendanceEntries = Array.from(this.attendanceEntries.values()).filter(e => e.studentId === student.id);
      const presentCount = attendanceEntries.filter(e => e.status === 'present').length;
      const attendancePercentage = attendanceEntries.length > 0 ? (presentCount / attendanceEntries.length) * 100 : 0;

      return {
        ...student,
        classes,
        attendancePercentage: Math.round(attendancePercentage * 100) / 100,
      };
    });
  }

  async getStudent(id: string): Promise<Student | undefined> {
    return this.students.get(id);
  }

  async getStudentByStudentId(studentId: string): Promise<Student | undefined> {
    return Array.from(this.students.values()).find(s => s.studentId === studentId);
  }

  async createStudent(student: InsertStudent): Promise<Student> {
    const id = randomUUID();
    const newStudent: Student = {
      ...student,
      id,
      createdAt: new Date(),
      email: student.email || null,
      photo: student.photo || null,
      faceData: student.faceData || null,
      isActive: student.isActive ?? true
    };
    this.students.set(id, newStudent);
    return newStudent;
  }

  async updateStudent(id: string, student: Partial<InsertStudent>): Promise<Student | undefined> {
    const existingStudent = this.students.get(id);
    if (!existingStudent) return undefined;

    const updatedStudent = { ...existingStudent, ...student };
    this.students.set(id, updatedStudent);
    return updatedStudent;
  }

  async deleteStudent(id: string): Promise<boolean> {
    return this.students.delete(id);
  }

  async enrollStudent(enrollment: InsertClassEnrollment): Promise<ClassEnrollment> {
    const id = randomUUID();
    const newEnrollment: ClassEnrollment = {
      ...enrollment,
      id,
      enrolledAt: new Date(),
    };
    this.enrollments.set(id, newEnrollment);
    return newEnrollment;
  }

  async unenrollStudent(classId: string, studentId: string): Promise<boolean> {
    const enrollment = Array.from(this.enrollments.values()).find(
      e => e.classId === classId && e.studentId === studentId
    );
    if (!enrollment) return false;
    return this.enrollments.delete(enrollment.id);
  }

  async getClassEnrollments(classId: string): Promise<(ClassEnrollment & { student: Student })[]> {
    const enrollments = Array.from(this.enrollments.values()).filter(e => e.classId === classId);
    
    return enrollments.map(enrollment => {
      const student = this.students.get(enrollment.studentId);
      return {
        ...enrollment,
        student: student!,
      };
    }).filter(e => e.student);
  }

  async getStudentEnrollments(studentId: string): Promise<(ClassEnrollment & { class: Class })[]> {
    const enrollments = Array.from(this.enrollments.values()).filter(e => e.studentId === studentId);
    
    return enrollments.map(enrollment => {
      const cls = this.classes.get(enrollment.classId);
      return {
        ...enrollment,
        class: cls!,
      };
    }).filter(e => e.class);
  }

  async getAttendanceRecords(
    facultyId: string,
    filters?: { classId?: string; fromDate?: Date; toDate?: Date }
  ): Promise<AttendanceRecordWithDetails[]> {
    let records = Array.from(this.attendanceRecords.values()).filter(r => r.facultyId === facultyId);

    if (filters?.classId) {
      records = records.filter(r => r.classId === filters.classId);
    }
    if (filters?.fromDate) {
      records = records.filter(r => r.date && new Date(r.date) >= filters.fromDate!);
    }
    if (filters?.toDate) {
      records = records.filter(r => r.date && new Date(r.date) <= filters.toDate!);
    }

    return records.map(record => {
      const cls = this.classes.get(record.classId);
      const entries = Array.from(this.attendanceEntries.values())
        .filter(e => e.attendanceRecordId === record.id)
        .map(entry => {
          const student = this.students.get(entry.studentId);
          return {
            ...entry,
            student: student!,
          };
        })
        .filter(e => e.student);

      return {
        ...record,
        className: cls?.name || '',
        courseCode: cls?.courseCode || '',
        entries,
      };
    });
  }

  async getAttendanceRecord(id: string): Promise<AttendanceRecordWithDetails | undefined> {
    const record = this.attendanceRecords.get(id);
    if (!record) return undefined;

    const cls = this.classes.get(record.classId);
    const entries = Array.from(this.attendanceEntries.values())
      .filter(e => e.attendanceRecordId === record.id)
      .map(entry => {
        const student = this.students.get(entry.studentId);
        return {
          ...entry,
          student: student!,
        };
      })
      .filter(e => e.student);

    return {
      ...record,
      className: cls?.name || '',
      courseCode: cls?.courseCode || '',
      entries,
    };
  }

  async createAttendanceRecord(record: InsertAttendanceRecord): Promise<AttendanceRecord> {
    const id = randomUUID();
    const newRecord: AttendanceRecord = {
      ...record,
      id,
      date: new Date(),
      location: record.location || null,
      totalStudents: record.totalStudents || null,
      presentCount: record.presentCount || null,
      absentCount: record.absentCount || null,
      recognitionData: record.recognitionData || null
    };
    this.attendanceRecords.set(id, newRecord);
    return newRecord;
  }

  async createAttendanceEntry(entry: InsertAttendanceEntry): Promise<AttendanceEntry> {
    const id = randomUUID();
    const newEntry: AttendanceEntry = {
      ...entry,
      id,
      timestamp: new Date(),
      confidence: entry.confidence || null
    };
    this.attendanceEntries.set(id, newEntry);
    return newEntry;
  }

  async getAttendanceStats(facultyId: string): Promise<{
    activeClasses: number;
    totalStudents: number;
    averageAttendance: number;
    classesToday: number;
  }> {
    const facultyClasses = Array.from(this.classes.values()).filter(
      cls => cls.facultyId === facultyId && cls.isActive
    );
    
    const allEnrollments = Array.from(this.enrollments.values());
    const totalStudents = new Set(
      allEnrollments
        .filter(e => facultyClasses.some(cls => cls.id === e.classId))
        .map(e => e.studentId)
    ).size;

    const attendanceRecords = Array.from(this.attendanceRecords.values()).filter(
      r => r.facultyId === facultyId
    );
    
    const averageAttendance = attendanceRecords.length > 0
      ? attendanceRecords.reduce((sum, record) => {
          const total = record.totalStudents || 0;
          const present = record.presentCount || 0;
          return sum + (total > 0 ? (present / total) * 100 : 0);
        }, 0) / attendanceRecords.length
      : 0;

    // For demo, assume 3 classes today
    const classesToday = Math.min(facultyClasses.length, 3);

    return {
      activeClasses: facultyClasses.length,
      totalStudents,
      averageAttendance: Math.round(averageAttendance * 10) / 10,
      classesToday,
    };
  }

  async getRecentActivities(facultyId: string): Promise<Array<{
    id: string;
    type: 'class_created' | 'student_registered' | 'attendance_recorded';
    title: string;
    description: string;
    timestamp: Date;
    icon: string;
    data?: any;
  }>> {
    const activities: Array<{
      id: string;
      type: 'class_created' | 'student_registered' | 'attendance_recorded';
      title: string;
      description: string;
      timestamp: Date;
      icon: string;
      data?: any;
    }> = [];

    // Get recent classes created by this faculty
    const recentClasses = Array.from(this.classes.values())
      .filter(cls => cls.facultyId === facultyId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);

    recentClasses.forEach(cls => {
      activities.push({
        id: `class-${cls.id}`,
        type: 'class_created',
        title: 'New class created',
        description: `${cls.courseCode} - ${cls.name}`,
        timestamp: cls.createdAt,
        icon: 'GraduationCap',
        data: cls
      });
    });

    // Get recent students registered
    const recentStudents = Array.from(this.students.values())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);

    recentStudents.forEach(student => {
      activities.push({
        id: `student-${student.id}`,
        type: 'student_registered',
        title: 'New student registered',
        description: `${student.firstName} ${student.lastName} (${student.studentId})`,
        timestamp: student.createdAt,
        icon: 'UserPlus',
        data: student
      });
    });

    // Get recent attendance records
    const recentAttendance = Array.from(this.attendanceRecords.values())
      .filter(record => record.facultyId === facultyId)
      .sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime())
      .slice(0, 5);

    recentAttendance.forEach(record => {
      const cls = this.classes.get(record.classId);
      activities.push({
        id: `attendance-${record.id}`,
        type: 'attendance_recorded',
        title: 'Attendance recorded',
        description: `${cls?.courseCode || 'Unknown'} - ${record.presentCount || 0} present out of ${record.totalStudents || 0}`,
        timestamp: record.date || new Date(),
        icon: 'ClipboardCheck',
        data: record
      });
    });

    // Sort all activities by timestamp (most recent first) and return top 10
    return activities
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, 10);
  }
}

import { FirebaseStorage } from "./firebase-storage";

export const storage = new FirebaseStorage();
