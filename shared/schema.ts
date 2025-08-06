import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  email: text("email"),
  department: text("department"),
});

export const classes = pgTable("classes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  facultyId: varchar("faculty_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  courseCode: text("course_code").notNull(),
  section: text("section"),
  startTime: text("start_time"),
  endTime: text("end_time"),
  days: jsonb("days").$type<string[]>().default([]),
  location: text("location"),
  semester: text("semester").default("Fall 2024"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const students = pgTable("students", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: text("student_id").notNull().unique(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email"),
  photo: text("photo"), // base64 encoded photo
  faceData: text("face_data"), // mock face recognition data
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const classEnrollments = pgTable("class_enrollments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  classId: varchar("class_id").notNull().references(() => classes.id),
  studentId: varchar("student_id").notNull().references(() => students.id),
  enrolledAt: timestamp("enrolled_at").defaultNow(),
});

export const attendanceRecords = pgTable("attendance_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  classId: varchar("class_id").notNull().references(() => classes.id),
  facultyId: varchar("faculty_id").notNull().references(() => users.id),
  date: timestamp("date").defaultNow(),
  location: text("location"),
  totalStudents: integer("total_students").default(0),
  presentCount: integer("present_count").default(0),
  absentCount: integer("absent_count").default(0),
  recognitionData: jsonb("recognition_data").$type<any[]>().default([]),
});

export const attendanceEntries = pgTable("attendance_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  attendanceRecordId: varchar("attendance_record_id").notNull().references(() => attendanceRecords.id),
  studentId: varchar("student_id").notNull().references(() => students.id),
  status: text("status").notNull(), // present, absent, late
  confidence: integer("confidence"), // for face recognition confidence
  timestamp: timestamp("timestamp").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
});

export const insertClassSchema = createInsertSchema(classes).omit({
  id: true,
  createdAt: true,
}).extend({
  days: z.array(z.string()),
});

export const insertStudentSchema = createInsertSchema(students).omit({
  id: true,
  createdAt: true,
});

export const insertClassEnrollmentSchema = createInsertSchema(classEnrollments).omit({
  id: true,
  enrolledAt: true,
});

export const insertAttendanceRecordSchema = createInsertSchema(attendanceRecords).omit({
  id: true,
  date: true,
}).extend({
  recognitionData: z.array(z.any()).optional(),
});

export const insertAttendanceEntrySchema = createInsertSchema(attendanceEntries).omit({
  id: true,
  timestamp: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertClass = z.infer<typeof insertClassSchema>;
export type Class = typeof classes.$inferSelect;
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type Student = typeof students.$inferSelect;
export type InsertClassEnrollment = z.infer<typeof insertClassEnrollmentSchema>;
export type ClassEnrollment = typeof classEnrollments.$inferSelect;
export type InsertAttendanceRecord = z.infer<typeof insertAttendanceRecordSchema>;
export type AttendanceRecord = typeof attendanceRecords.$inferSelect;
export type InsertAttendanceEntry = z.infer<typeof insertAttendanceEntrySchema>;
export type AttendanceEntry = typeof attendanceEntries.$inferSelect;

// Extended types for frontend
export type ClassWithStats = Class & {
  enrollmentCount: number;
  averageAttendance: number;
};

export type StudentWithClasses = Student & {
  classes: Class[];
  attendancePercentage: number;
};

export type AttendanceRecordWithDetails = AttendanceRecord & {
  className: string;
  courseCode: string;
  entries: (AttendanceEntry & { student: Student })[];
};
