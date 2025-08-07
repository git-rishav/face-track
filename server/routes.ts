import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import {
  insertUserSchema,
  insertClassSchema,
  insertStudentSchema,
  insertClassEnrollmentSchema,
  insertAttendanceRecordSchema,
  insertAttendanceEntrySchema,
} from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      const user = await storage.getUserByUsername(username);
      if (!user || user.password !== password) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const { password: _, ...userWithoutPassword } = user;
      res.json({ user: userWithoutPassword });
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // User routes
  app.get("/api/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const user = await storage.getUser(id);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.put("/api/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const userData = insertUserSchema.partial().parse(req.body);
      
      const updatedUser = await storage.updateUser(id, userData);
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid user data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  app.post("/api/auth/logout", async (req, res) => {
    res.json({ message: "Logged out successfully" });
  });

  // Dashboard stats
  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      const facultyId = req.query.facultyId as string;
      if (!facultyId) {
        return res.status(400).json({ message: "Faculty ID is required" });
      }

      const stats = await storage.getAttendanceStats(facultyId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Recent activities
  app.get("/api/dashboard/recent-activities", async (req, res) => {
    try {
      const facultyId = req.query.facultyId as string;
      if (!facultyId) {
        return res.status(400).json({ message: "Faculty ID is required" });
      }

      const activities = await storage.getRecentActivities(facultyId);
      res.json(activities);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch recent activities" });
    }
  });

  // Classes routes
  app.get("/api/classes", async (req, res) => {
    try {
      const facultyId = req.query.facultyId as string;
      if (!facultyId) {
        return res.status(400).json({ message: "Faculty ID is required" });
      }

      const classes = await storage.getClasses(facultyId);
      res.json(classes);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch classes" });
    }
  });

  app.get("/api/classes/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const classData = await storage.getClass(id);
      
      if (!classData) {
        return res.status(404).json({ message: "Class not found" });
      }

      res.json(classData);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch class" });
    }
  });

  app.post("/api/classes", async (req, res) => {
    try {
      const classData = insertClassSchema.parse(req.body);
      const newClass = await storage.createClass(classData);
      res.status(201).json(newClass);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid class data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create class" });
    }
  });

  app.put("/api/classes/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const classData = insertClassSchema.partial().parse(req.body);
      
      const updatedClass = await storage.updateClass(id, classData);
      if (!updatedClass) {
        return res.status(404).json({ message: "Class not found" });
      }

      res.json(updatedClass);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid class data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update class" });
    }
  });

  app.delete("/api/classes/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteClass(id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Class not found" });
      }

      res.json({ message: "Class deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete class" });
    }
  });

  // Students routes
  app.get("/api/students", async (req, res) => {
    try {
      const facultyId = req.query.facultyId as string;
      const students = await storage.getStudents(facultyId);
      res.json(students);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch students" });
    }
  });

  app.get("/api/students/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const student = await storage.getStudent(id);
      
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      res.json(student);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch student" });
    }
  });

  app.post("/api/students", async (req, res) => {
    try {
      const studentData = insertStudentSchema.parse(req.body);
      
      // Check if student ID already exists
      const existingStudent = await storage.getStudentByStudentId(studentData.studentId);
      if (existingStudent) {
        return res.status(400).json({ message: "Student ID already exists" });
      }

      const newStudent = await storage.createStudent(studentData);
      res.status(201).json(newStudent);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid student data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create student" });
    }
  });

  app.put("/api/students/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const studentData = insertStudentSchema.partial().parse(req.body);
      
      const updatedStudent = await storage.updateStudent(id, studentData);
      if (!updatedStudent) {
        return res.status(404).json({ message: "Student not found" });
      }

      res.json(updatedStudent);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid student data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update student" });
    }
  });

  app.delete("/api/students/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteStudent(id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Student not found" });
      }

      res.json({ message: "Student deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete student" });
    }
  });

  // Enrollment routes
  app.post("/api/enrollments", async (req, res) => {
    try {
      const enrollmentData = insertClassEnrollmentSchema.parse(req.body);
      const enrollment = await storage.enrollStudent(enrollmentData);
      res.status(201).json(enrollment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid enrollment data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to enroll student" });
    }
  });

  app.delete("/api/enrollments/:classId/:studentId", async (req, res) => {
    try {
      const { classId, studentId } = req.params;
      const deleted = await storage.unenrollStudent(classId, studentId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Enrollment not found" });
      }

      res.json({ message: "Student unenrolled successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to unenroll student" });
    }
  });

  app.get("/api/classes/:classId/enrollments", async (req, res) => {
    try {
      const { classId } = req.params;
      const enrollments = await storage.getClassEnrollments(classId);
      res.json(enrollments);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch enrollments" });
    }
  });

  // Attendance routes
  app.get("/api/attendance", async (req, res) => {
    try {
      const facultyId = req.query.facultyId as string;
      const classId = req.query.classId as string;
      const fromDate = req.query.fromDate ? new Date(req.query.fromDate as string) : undefined;
      const toDate = req.query.toDate ? new Date(req.query.toDate as string) : undefined;

      if (!facultyId) {
        return res.status(400).json({ message: "Faculty ID is required" });
      }

      const filters = { classId, fromDate, toDate };
      const records = await storage.getAttendanceRecords(facultyId, filters);
      res.json(records);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch attendance records" });
    }
  });

  app.get("/api/attendance/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const record = await storage.getAttendanceRecord(id);
      
      if (!record) {
        return res.status(404).json({ message: "Attendance record not found" });
      }

      res.json(record);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch attendance record" });
    }
  });

  app.post("/api/attendance", async (req, res) => {
    try {
      const recordData = insertAttendanceRecordSchema.parse(req.body);
      const newRecord = await storage.createAttendanceRecord(recordData);
      res.status(201).json(newRecord);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid attendance record data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create attendance record" });
    }
  });

  app.post("/api/attendance/:recordId/entries", async (req, res) => {
    try {
      const { recordId } = req.params;
      const entries = z.array(insertAttendanceEntrySchema).parse(req.body);
      
      const createdEntries = [];
      for (const entryData of entries) {
        const entry = await storage.createAttendanceEntry({
          ...entryData,
          attendanceRecordId: recordId,
        });
        createdEntries.push(entry);
      }

      res.status(201).json(createdEntries);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid attendance entry data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create attendance entries" });
    }
  });

  // CSV export route
  app.get("/api/attendance/export/csv", async (req, res) => {
    try {
      const facultyId = req.query.facultyId as string;
      const classId = req.query.classId as string;
      const fromDate = req.query.fromDate ? new Date(req.query.fromDate as string) : undefined;
      const toDate = req.query.toDate ? new Date(req.query.toDate as string) : undefined;

      if (!facultyId) {
        return res.status(400).json({ message: "Faculty ID is required" });
      }

      const filters = { classId, fromDate, toDate };
      const records = await storage.getAttendanceRecords(facultyId, filters);

      // Generate CSV content
      let csvContent = "Date,Class,Course Code,Student ID,Student Name,Status,Confidence\n";
      
      records.forEach(record => {
        record.entries.forEach(entry => {
          const date = record.date ? new Date(record.date).toLocaleDateString() : '';
          const studentName = `${entry.student.firstName} ${entry.student.lastName}`;
          csvContent += `${date},${record.className},${record.courseCode},${entry.student.studentId},${studentName},${entry.status},${entry.confidence || ''}\n`;
        });
      });

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=attendance-export.csv');
      res.send(csvContent);
    } catch (error) {
      res.status(500).json({ message: "Failed to export attendance data" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
