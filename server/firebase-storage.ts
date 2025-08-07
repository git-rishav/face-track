import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  Timestamp,
  writeBatch,
} from "firebase/firestore";
import { db } from "../firebase";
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
import { IStorage } from "./storage";

export class FirebaseStorage implements IStorage {
  constructor() {
    this.initializeDefaultData();
  }

  private async initializeDefaultData() {
    // Check if default user exists
    const usersRef = collection(db, "users");
    const userQuery = query(usersRef, where("username", "==", "faculty"));
    const userSnapshot = await getDocs(userQuery);
    
    if (userSnapshot.empty) {
      // Create default faculty user
      await addDoc(usersRef, {
        username: "faculty",
        password: "password123", // In production, this should be hashed
        name: "Dr. Sarah Johnson",
        email: "sarah.johnson@university.edu",
        department: "Computer Science",
      });
      console.log("Default faculty user created");
    }
  }

  async getUser(id: string): Promise<User | undefined> {
    try {
      const userDoc = await getDoc(doc(db, "users", id));
      if (userDoc.exists()) {
        return { id: userDoc.id, ...userDoc.data() } as User;
      }
      return undefined;
    } catch (error) {
      console.error("Error getting user:", error);
      return undefined;
    }
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    try {
      const usersRef = collection(db, "users");
      const q = query(usersRef, where("username", "==", username));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const userDoc = querySnapshot.docs[0];
        return { id: userDoc.id, ...userDoc.data() } as User;
      }
      return undefined;
    } catch (error) {
      console.error("Error getting user by username:", error);
      return undefined;
    }
  }

  async createUser(user: InsertUser): Promise<User> {
    try {
      const docRef = await addDoc(collection(db, "users"), user);
      return { id: docRef.id, ...user } as User;
    } catch (error) {
      console.error("Error creating user:", error);
      throw error;
    }
  }

  async updateUser(id: string, userData: Partial<InsertUser>): Promise<User | undefined> {
    try {
      const userRef = doc(db, "users", id);
      await updateDoc(userRef, userData);
      
      const updatedDoc = await getDoc(userRef);
      if (updatedDoc.exists()) {
        return { id: updatedDoc.id, ...updatedDoc.data() } as User;
      }
      return undefined;
    } catch (error) {
      console.error("Error updating user:", error);
      return undefined;
    }
  }

  async getClasses(facultyId: string): Promise<ClassWithStats[]> {
    try {
      const classesRef = collection(db, "classes");
      const q = query(classesRef, where("facultyId", "==", facultyId));
      const querySnapshot = await getDocs(q);
      
      const classes = await Promise.all(
        querySnapshot.docs.map(async (classDoc) => {
          const classData = { id: classDoc.id, ...classDoc.data() } as Class;
          
          // Get enrollment count
          const enrollmentsRef = collection(db, "enrollments");
          const enrollmentQuery = query(enrollmentsRef, where("classId", "==", classDoc.id));
          const enrollmentSnapshot = await getDocs(enrollmentQuery);
          const enrollmentCount = enrollmentSnapshot.size;
          
          // Calculate average attendance
          const attendanceRef = collection(db, "attendanceRecords");
          const attendanceQuery = query(attendanceRef, where("classId", "==", classDoc.id));
          const attendanceSnapshot = await getDocs(attendanceQuery);
          
          let averageAttendance = 0;
          if (!attendanceSnapshot.empty) {
            const attendanceRecords = attendanceSnapshot.docs.map(doc => doc.data());
            const totalAttendance = attendanceRecords.reduce((sum, record) => {
              const present = record.presentCount || 0;
              const total = record.totalStudents || 0;
              return sum + (total > 0 ? (present / total * 100) : 0);
            }, 0);
            averageAttendance = totalAttendance / attendanceRecords.length;
          }
          
          return {
            ...classData,
            enrollmentCount,
            averageAttendance: Math.round(averageAttendance * 100) / 100,
          } as ClassWithStats;
        })
      );
      
      return classes;
    } catch (error) {
      console.error("Error getting classes:", error);
      return [];
    }
  }

  async getClass(id: string): Promise<Class | undefined> {
    try {
      const classDoc = await getDoc(doc(db, "classes", id));
      if (classDoc.exists()) {
        return { id: classDoc.id, ...classDoc.data() } as Class;
      }
      return undefined;
    } catch (error) {
      console.error("Error getting class:", error);
      return undefined;
    }
  }

  async createClass(classData: InsertClass): Promise<Class> {
    try {
      const docRef = await addDoc(collection(db, "classes"), {
        ...classData,
        createdAt: Timestamp.now(),
        isActive: classData.isActive ?? true,
      });
      return { id: docRef.id, ...classData, createdAt: new Date() } as Class;
    } catch (error) {
      console.error("Error creating class:", error);
      throw error;
    }
  }

  async updateClass(id: string, classData: Partial<InsertClass>): Promise<Class | undefined> {
    try {
      const classRef = doc(db, "classes", id);
      await updateDoc(classRef, classData);
      
      const updatedDoc = await getDoc(classRef);
      if (updatedDoc.exists()) {
        return { id: updatedDoc.id, ...updatedDoc.data() } as Class;
      }
      return undefined;
    } catch (error) {
      console.error("Error updating class:", error);
      return undefined;
    }
  }

  async deleteClass(id: string): Promise<boolean> {
    try {
      await deleteDoc(doc(db, "classes", id));
      return true;
    } catch (error) {
      console.error("Error deleting class:", error);
      return false;
    }
  }

  async getStudents(facultyId?: string): Promise<StudentWithClasses[]> {
    try {
      const studentsRef = collection(db, "students");
      const q = query(studentsRef, where("isActive", "==", true));
      const querySnapshot = await getDocs(q);
      
      const students = await Promise.all(
        querySnapshot.docs.map(async (studentDoc) => {
          const studentData = { id: studentDoc.id, ...studentDoc.data() } as Student;
          
          // Get enrolled classes
          const enrollmentsRef = collection(db, "enrollments");
          const enrollmentQuery = query(enrollmentsRef, where("studentId", "==", studentDoc.id));
          const enrollmentSnapshot = await getDocs(enrollmentQuery);
          
          let classes: Class[] = [];
          if (!enrollmentSnapshot.empty) {
            const classIds = enrollmentSnapshot.docs.map(doc => doc.data().classId);
            classes = await Promise.all(
              classIds.map(async (classId) => {
                const classDoc = await getDoc(doc(db, "classes", classId));
                if (classDoc.exists()) {
                  const classData = { id: classDoc.id, ...classDoc.data() } as Class;
                  if (!facultyId || classData.facultyId === facultyId) {
                    return classData;
                  }
                }
                return null;
              })
            ).then(results => results.filter(Boolean) as Class[]);
          }
          
          // Calculate attendance percentage
          const attendanceEntriesRef = collection(db, "attendanceEntries");
          const attendanceQuery = query(attendanceEntriesRef, where("studentId", "==", studentDoc.id));
          const attendanceSnapshot = await getDocs(attendanceQuery);
          
          let attendancePercentage = 0;
          if (!attendanceSnapshot.empty) {
            const entries = attendanceSnapshot.docs.map(doc => doc.data());
            const presentCount = entries.filter(entry => entry.status === 'present').length;
            attendancePercentage = (presentCount / entries.length) * 100;
          }
          
          return {
            ...studentData,
            classes,
            attendancePercentage: Math.round(attendancePercentage * 100) / 100,
          } as StudentWithClasses;
        })
      );
      
      return students;
    } catch (error) {
      console.error("Error getting students:", error);
      return [];
    }
  }

  async getStudent(id: string): Promise<Student | undefined> {
    try {
      const studentDoc = await getDoc(doc(db, "students", id));
      if (studentDoc.exists()) {
        return { id: studentDoc.id, ...studentDoc.data() } as Student;
      }
      return undefined;
    } catch (error) {
      console.error("Error getting student:", error);
      return undefined;
    }
  }

  async getStudentByStudentId(studentId: string): Promise<Student | undefined> {
    try {
      const studentsRef = collection(db, "students");
      const q = query(studentsRef, where("studentId", "==", studentId));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const studentDoc = querySnapshot.docs[0];
        return { id: studentDoc.id, ...studentDoc.data() } as Student;
      }
      return undefined;
    } catch (error) {
      console.error("Error getting student by studentId:", error);
      return undefined;
    }
  }

  async createStudent(student: InsertStudent): Promise<Student> {
    try {
      const docRef = await addDoc(collection(db, "students"), {
        ...student,
        createdAt: Timestamp.now(),
        isActive: student.isActive ?? true,
      });
      return { id: docRef.id, ...student, createdAt: new Date() } as Student;
    } catch (error) {
      console.error("Error creating student:", error);
      throw error;
    }
  }

  async updateStudent(id: string, student: Partial<InsertStudent>): Promise<Student | undefined> {
    try {
      const studentRef = doc(db, "students", id);
      await updateDoc(studentRef, student);
      
      const updatedDoc = await getDoc(studentRef);
      if (updatedDoc.exists()) {
        return { id: updatedDoc.id, ...updatedDoc.data() } as Student;
      }
      return undefined;
    } catch (error) {
      console.error("Error updating student:", error);
      return undefined;
    }
  }

  async deleteStudent(id: string): Promise<boolean> {
    try {
      await deleteDoc(doc(db, "students", id));
      return true;
    } catch (error) {
      console.error("Error deleting student:", error);
      return false;
    }
  }

  async enrollStudent(enrollment: InsertClassEnrollment): Promise<ClassEnrollment> {
    try {
      const docRef = await addDoc(collection(db, "enrollments"), {
        ...enrollment,
        enrolledAt: Timestamp.now(),
      });
      return { id: docRef.id, ...enrollment, enrolledAt: new Date() } as ClassEnrollment;
    } catch (error) {
      console.error("Error enrolling student:", error);
      throw error;
    }
  }

  async unenrollStudent(classId: string, studentId: string): Promise<boolean> {
    try {
      const enrollmentsRef = collection(db, "enrollments");
      const q = query(
        enrollmentsRef,
        where("classId", "==", classId),
        where("studentId", "==", studentId)
      );
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        await deleteDoc(querySnapshot.docs[0].ref);
        return true;
      }
      return false;
    } catch (error) {
      console.error("Error unenrolling student:", error);
      return false;
    }
  }

  async getClassEnrollments(classId: string): Promise<(ClassEnrollment & { student: Student })[]> {
    try {
      const enrollmentsRef = collection(db, "enrollments");
      const q = query(enrollmentsRef, where("classId", "==", classId));
      const querySnapshot = await getDocs(q);
      
      const enrollments = await Promise.all(
        querySnapshot.docs.map(async (enrollmentDoc) => {
          const enrollmentData = { id: enrollmentDoc.id, ...enrollmentDoc.data() } as ClassEnrollment;
          const studentDoc = await getDoc(doc(db, "students", enrollmentData.studentId));
          
          if (studentDoc.exists()) {
            const studentData = { id: studentDoc.id, ...studentDoc.data() } as Student;
            return {
              ...enrollmentData,
              student: studentData,
            };
          }
          return null;
        })
      );
      
      return enrollments.filter(Boolean) as (ClassEnrollment & { student: Student })[];
    } catch (error) {
      console.error("Error getting class enrollments:", error);
      return [];
    }
  }

  async getStudentEnrollments(studentId: string): Promise<(ClassEnrollment & { class: Class })[]> {
    try {
      const enrollmentsRef = collection(db, "enrollments");
      const q = query(enrollmentsRef, where("studentId", "==", studentId));
      const querySnapshot = await getDocs(q);
      
      const enrollments = await Promise.all(
        querySnapshot.docs.map(async (enrollmentDoc) => {
          const enrollmentData = { id: enrollmentDoc.id, ...enrollmentDoc.data() } as ClassEnrollment;
          const classDoc = await getDoc(doc(db, "classes", enrollmentData.classId));
          
          if (classDoc.exists()) {
            const classData = { id: classDoc.id, ...classDoc.data() } as Class;
            return {
              ...enrollmentData,
              class: classData,
            };
          }
          return null;
        })
      );
      
      return enrollments.filter(Boolean) as (ClassEnrollment & { class: Class })[];
    } catch (error) {
      console.error("Error getting student enrollments:", error);
      return [];
    }
  }

  async getAttendanceRecords(
    facultyId: string,
    filters?: { classId?: string; fromDate?: Date; toDate?: Date }
  ): Promise<AttendanceRecordWithDetails[]> {
    try {
      const attendanceRef = collection(db, "attendanceRecords");
      // Use simple query to avoid composite index requirement
      let q = query(attendanceRef, where("facultyId", "==", facultyId));
      
      if (filters?.classId) {
        q = query(attendanceRef, where("facultyId", "==", facultyId), where("classId", "==", filters.classId));
      }
      
      const querySnapshot = await getDocs(q);
      
      const records = await Promise.all(
        querySnapshot.docs.map(async (recordDoc) => {
          const recordData = { id: recordDoc.id, ...recordDoc.data() } as AttendanceRecord;
          
          // Filter by date if specified
          if (filters?.fromDate && recordData.date) {
            const recordDate = recordData.date instanceof Date ? recordData.date : new Date((recordData.date as any).seconds * 1000);
            if (recordDate < filters.fromDate) {
              return null;
            }
          }
          if (filters?.toDate && recordData.date) {
            const recordDate = recordData.date instanceof Date ? recordData.date : new Date((recordData.date as any).seconds * 1000);
            if (recordDate > filters.toDate) {
              return null;
            }
          }
          
          // Get class details
          const classDoc = await getDoc(doc(db, "classes", recordData.classId));
          const classData = classDoc.exists() ? classDoc.data() : null;
          
          // Get attendance entries
          const entriesRef = collection(db, "attendanceEntries");
          const entriesQuery = query(entriesRef, where("attendanceRecordId", "==", recordDoc.id));
          const entriesSnapshot = await getDocs(entriesQuery);
          
          const entries = await Promise.all(
            entriesSnapshot.docs.map(async (entryDoc) => {
              const entryData = { id: entryDoc.id, ...entryDoc.data() } as AttendanceEntry;
              const studentDoc = await getDoc(doc(db, "students", entryData.studentId));
              
              if (studentDoc.exists()) {
                const studentData = { id: studentDoc.id, ...studentDoc.data() } as Student;
                return {
                  ...entryData,
                  student: studentData,
                };
              }
              return null;
            })
          );
          
          return {
            ...recordData,
            className: classData?.name || '',
            courseCode: classData?.courseCode || '',
            entries: entries.filter(Boolean) as (AttendanceEntry & { student: Student })[],
          } as AttendanceRecordWithDetails;
        })
      );
      
      return records.filter(Boolean) as AttendanceRecordWithDetails[];
    } catch (error) {
      console.error("Error getting attendance records:", error);
      return [];
    }
  }

  async getAttendanceRecord(id: string): Promise<AttendanceRecordWithDetails | undefined> {
    try {
      const recordDoc = await getDoc(doc(db, "attendanceRecords", id));
      if (!recordDoc.exists()) return undefined;
      
      const recordData = { id: recordDoc.id, ...recordDoc.data() } as AttendanceRecord;
      
      // Get class details
      const classDoc = await getDoc(doc(db, "classes", recordData.classId));
      const classData = classDoc.exists() ? classDoc.data() : null;
      
      // Get attendance entries
      const entriesRef = collection(db, "attendanceEntries");
      const entriesQuery = query(entriesRef, where("attendanceRecordId", "==", id));
      const entriesSnapshot = await getDocs(entriesQuery);
      
      const entries = await Promise.all(
        entriesSnapshot.docs.map(async (entryDoc) => {
          const entryData = { id: entryDoc.id, ...entryDoc.data() } as AttendanceEntry;
          const studentDoc = await getDoc(doc(db, "students", entryData.studentId));
          
          if (studentDoc.exists()) {
            const studentData = { id: studentDoc.id, ...studentDoc.data() } as Student;
            return {
              ...entryData,
              student: studentData,
            };
          }
          return null;
        })
      );
      
      return {
        ...recordData,
        className: classData?.name || '',
        courseCode: classData?.courseCode || '',
        entries: entries.filter(Boolean) as (AttendanceEntry & { student: Student })[],
      } as AttendanceRecordWithDetails;
    } catch (error) {
      console.error("Error getting attendance record:", error);
      return undefined;
    }
  }

  async createAttendanceRecord(record: InsertAttendanceRecord): Promise<AttendanceRecord> {
    try {
      const docRef = await addDoc(collection(db, "attendanceRecords"), {
        ...record,
        date: Timestamp.now(),
      });
      return { id: docRef.id, ...record, date: new Date() } as AttendanceRecord;
    } catch (error) {
      console.error("Error creating attendance record:", error);
      throw error;
    }
  }

  async createAttendanceEntry(entry: InsertAttendanceEntry): Promise<AttendanceEntry> {
    try {
      const docRef = await addDoc(collection(db, "attendanceEntries"), {
        ...entry,
        timestamp: Timestamp.now(),
      });
      return { id: docRef.id, ...entry, timestamp: new Date() } as AttendanceEntry;
    } catch (error) {
      console.error("Error creating attendance entry:", error);
      throw error;
    }
  }

  async getAttendanceStats(facultyId: string): Promise<{
    activeClasses: number;
    totalStudents: number;
    averageAttendance: number;
    classesToday: number;
  }> {
    try {
      // Get active classes
      const classesRef = collection(db, "classes");
      const classesQuery = query(classesRef, where("facultyId", "==", facultyId), where("isActive", "==", true));
      const classesSnapshot = await getDocs(classesQuery);
      const activeClasses = classesSnapshot.size;
      
      // Get total students enrolled in faculty classes
      const classIds = classesSnapshot.docs.map(doc => doc.id);
      let totalStudents = 0;
      
      if (classIds.length > 0) {
        const enrollmentsRef = collection(db, "enrollments");
        const studentIds = new Set<string>();
        
        for (const classId of classIds) {
          const enrollmentQuery = query(enrollmentsRef, where("classId", "==", classId));
          const enrollmentSnapshot = await getDocs(enrollmentQuery);
          enrollmentSnapshot.docs.forEach(doc => {
            studentIds.add(doc.data().studentId);
          });
        }
        
        totalStudents = studentIds.size;
      }
      
      // Calculate average attendance - Fix Firebase index issue by using simple query
      const attendanceRef = collection(db, "attendanceRecords");
      const attendanceQuery = query(attendanceRef, where("facultyId", "==", facultyId));
      const attendanceSnapshot = await getDocs(attendanceQuery);
      
      let averageAttendance = 0;
      if (!attendanceSnapshot.empty) {
        const records = attendanceSnapshot.docs.map(doc => doc.data());
        const totalAttendance = records.reduce((sum, record) => {
          const total = record.totalStudents || 0;
          const present = record.presentCount || 0;
          return sum + (total > 0 ? (present / total) * 100 : 0);
        }, 0);
        averageAttendance = totalAttendance / records.length;
      }
      
      // Calculate classes today - use simple query without composite index
      const today = new Date();
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
      
      // Use simple query without composite index to avoid Firebase index error
      const todayAttendanceQuery = query(attendanceRef, where("facultyId", "==", facultyId));
      const todayAttendanceSnapshot = await getDocs(todayAttendanceQuery);
      
      // Filter by date in memory to avoid composite index requirement
      const todayRecords = todayAttendanceSnapshot.docs.filter(doc => {
        const data = doc.data();
        if (data.date) {
          const recordDate = data.date instanceof Date ? data.date : new Date((data.date as any).seconds * 1000);
          return recordDate >= todayStart && recordDate < todayEnd;
        }
        return false;
      });
      
      const classesToday = todayRecords.length;
      
      return {
        activeClasses,
        totalStudents,
        averageAttendance: Math.round(averageAttendance * 100) / 100,
        classesToday,
      };
    } catch (error) {
      console.error("Error getting attendance stats:", error);
      return {
        activeClasses: 0,
        totalStudents: 0,
        averageAttendance: 0,
        classesToday: 0,
      };
    }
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
    try {
      const activities: Array<{
        id: string;
        type: 'class_created' | 'student_registered' | 'attendance_recorded';
        title: string;
        description: string;
        timestamp: Date;
        icon: string;
        data?: any;
      }> = [];

      // Get recent classes created by this faculty (avoid composite index)
      const classesRef = collection(db, "classes");
      const classesQuery = query(classesRef, where("facultyId", "==", facultyId));
      const classesSnapshot = await getDocs(classesQuery);
      
      // Sort by creation date in memory and take only recent ones
      const sortedClasses = classesSnapshot.docs
        .map(doc => ({ doc, data: doc.data() }))
        .sort((a, b) => {
          const aTime = a.data.createdAt?.seconds || 0;
          const bTime = b.data.createdAt?.seconds || 0;
          return bTime - aTime;
        })
        .slice(0, 5);
      
      sortedClasses.forEach(({ doc: classDoc, data }) => {
        const classData = { id: classDoc.id, ...data } as Class;
        const timestamp = classData.createdAt instanceof Date ? classData.createdAt : 
                         (classData.createdAt as any)?.seconds ? new Date((classData.createdAt as any).seconds * 1000) : new Date();
        
        activities.push({
          id: `class-${classDoc.id}`,
          type: 'class_created',
          title: 'New class created',
          description: `${classData.courseCode} - ${classData.name}`,
          timestamp,
          icon: 'GraduationCap',
          data: classData
        });
      });

      // Get recent students registered (avoid composite index)
      const studentsRef = collection(db, "students");
      const studentsQuery = query(studentsRef);
      const studentsSnapshot = await getDocs(studentsQuery);
      
      // Sort by creation date in memory and take only recent ones
      const sortedStudents = studentsSnapshot.docs
        .map(doc => ({ doc, data: doc.data() }))
        .sort((a, b) => {
          const aTime = a.data.createdAt?.seconds || 0;
          const bTime = b.data.createdAt?.seconds || 0;
          return bTime - aTime;
        })
        .slice(0, 5);
      
      sortedStudents.forEach(({ doc: studentDoc, data }) => {
        const studentData = { id: studentDoc.id, ...data } as Student;
        const timestamp = studentData.createdAt instanceof Date ? studentData.createdAt : 
                         (studentData.createdAt as any)?.seconds ? new Date((studentData.createdAt as any).seconds * 1000) : new Date();
        
        activities.push({
          id: `student-${studentDoc.id}`,
          type: 'student_registered',
          title: 'New student registered',
          description: `${studentData.firstName} ${studentData.lastName} (${studentData.studentId})`,
          timestamp,
          icon: 'UserPlus',
          data: studentData
        });
      });

      // Get recent attendance records (avoid composite index)
      const attendanceRef = collection(db, "attendanceRecords");
      const attendanceQuery = query(attendanceRef, where("facultyId", "==", facultyId));
      const attendanceSnapshot = await getDocs(attendanceQuery);
      
      // Sort by date in memory and take only recent ones
      const sortedAttendance = attendanceSnapshot.docs
        .map(doc => ({ doc, data: doc.data() }))
        .sort((a, b) => {
          const aTime = a.data.date?.seconds || 0;
          const bTime = b.data.date?.seconds || 0;
          return bTime - aTime;
        })
        .slice(0, 5);
      
      const attendanceActivities = await Promise.all(
        sortedAttendance.map(async ({ doc: recordDoc, data }) => {
          const recordData = { id: recordDoc.id, ...data } as AttendanceRecord;
          const timestamp = recordData.date instanceof Date ? recordData.date : 
                           (recordData.date as any)?.seconds ? new Date((recordData.date as any).seconds * 1000) : new Date();
          
          // Get class info for better description
          let classInfo = '';
          try {
            const classDoc = await getDoc(doc(db, "classes", recordData.classId));
            if (classDoc.exists()) {
              const classData = classDoc.data();
              classInfo = (classData as any).courseCode || 'Unknown';
            }
          } catch (error) {
            console.error("Error getting class info for attendance:", error);
          }
          
          return {
            id: `attendance-${recordDoc.id}`,
            type: 'attendance_recorded' as const,
            title: 'Attendance recorded',
            description: `${classInfo} - ${recordData.presentCount || 0} present out of ${recordData.totalStudents || 0}`,
            timestamp,
            icon: 'ClipboardCheck',
            data: recordData
          };
        })
      );

      activities.push(...attendanceActivities);

      // Sort all activities by timestamp (most recent first) and return top 10
      return activities
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, 10);
    } catch (error) {
      console.error("Error getting recent activities:", error);
      return [];
    }
  }
}