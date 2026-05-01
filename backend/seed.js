/**
 * Trackly Database Seed Script
 * Run: node seed.js
 * 
 * Creates:
 *  - 1 Teacher account
 *  - 3 Student accounts
 *  - 3 Projects (assigned to students, with deadlines)
 *  - Tasks under each project (assigned to specific students)
 *  - 4 Assignments with due dates
 *  - 2 Announcements (one exam, one general)
 *  - Sample progress logs
 */

const mongoose = require('mongoose');
const bcrypt   = require('bcrypt');
require('dotenv').config();

const User        = require('./models/User');
const Project     = require('./models/Project');
const Task        = require('./models/Task');
const Assignment  = require('./models/Assignment');
const Announcement= require('./models/Announcement');
const ProgressLog = require('./models/ProgressLog');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/trackly';

// ─── Helpers ───────────────────────────────────────────────────────────────
const daysFromNow = (n) => new Date(Date.now() + n * 86400000);
const hash = (pw) => bcrypt.hash(pw, 10);

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('✅  Connected to MongoDB');

  // Wipe existing data
  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
    Assignment.deleteMany({}),
    Announcement.deleteMany({}),
    ProgressLog.deleteMany({}),
  ]);
  console.log('🗑️   Cleared existing data');

  // ── 1. Users ──────────────────────────────────────────────────────────────
  const teacherPw  = await hash('teacher123');
  const studentPw  = await hash('student123');

  const teacher = await User.create({
    name: 'Dr. Priya Sharma',
    email: 'priya.sharma@grietcollege.com',
    password: teacherPw,
    role: 'Teacher',
  });

  const [alice, bob, carol] = await User.insertMany([
    { name: 'Alice Johnson',  email: 'alice.johnson@grietcollege.com',  password: studentPw, role: 'Student' },
    { name: 'Bob Mehta',      email: 'bob.mehta@grietcollege.com',      password: studentPw, role: 'Student' },
    { name: 'Carol Williams', email: 'carol.williams@grietcollege.com', password: studentPw, role: 'Student' },
  ]);
  console.log('👤  Users created');

  // ── 2. Projects ───────────────────────────────────────────────────────────
  const [proj1, proj2, proj3] = await Project.insertMany([
    {
      title: 'Smart Attendance System',
      description: 'Build a face-recognition based automated attendance system using Python and OpenCV. Integrate with college database for real-time updates.',
      teacher: teacher._id,
      assigned_students: [alice._id, bob._id],
      deadline: daysFromNow(18),
      overall_progress: 50,   // 2 of 4 tasks complete
      status: 'In Progress',
    },
    {
      title: 'College Event Management Portal',
      description: 'A full-stack web application for managing college events, registrations, and notifications. Use React, Node.js, and MongoDB.',
      teacher: teacher._id,
      assigned_students: [carol._id, alice._id],
      deadline: daysFromNow(30),
      overall_progress: 25,   // 1 of 4 tasks complete
      status: 'In Progress',
    },
    {
      title: 'IoT-Based Smart Classroom',
      description: 'Design and implement IoT sensors for classroom environment monitoring — temperature, occupancy, and power usage. Dashboard included.',
      teacher: teacher._id,
      assigned_students: [bob._id, carol._id],
      deadline: daysFromNow(-3),
      overall_progress: 50,   // 2 of 4 tasks complete
      status: 'Overdue',
    },
  ]);
  console.log('📁  Projects created');

  // ── 3. Tasks (4 per project) ─────────────────────────────────────────────
  const tasks = await Task.insertMany([
    // ── Project 1: Smart Attendance System (Alice + Bob) ──
    {
      project_id: proj1._id, assigned_to: alice._id,
      title: 'Set up OpenCV environment and test camera feed',
      description: 'Install dependencies, configure webcam, verify real-time frame capture.',
      deadline: daysFromNow(-10), status: 'Completed', progress_percentage: 100,
    },
    {
      project_id: proj1._id, assigned_to: alice._id,
      title: 'Implement face detection with haar cascades',
      description: 'Integrate pre-trained Haar cascade XML files and draw bounding boxes on detected faces.',
      deadline: daysFromNow(-4), status: 'Completed', progress_percentage: 100,
    },
    {
      project_id: proj1._id, assigned_to: bob._id,
      title: 'Build attendance database schema and CRUD API',
      description: 'Design MongoDB schema for students and sessions; implement REST endpoints.',
      deadline: daysFromNow(5), status: 'In Progress', progress_percentage: 0,
    },
    {
      project_id: proj1._id, assigned_to: bob._id,
      title: 'Create React admin dashboard with attendance stats',
      description: 'Build chart components showing daily/weekly attendance trends using Chart.js.',
      deadline: daysFromNow(14), status: 'Pending', progress_percentage: 0,
    },

    // ── Project 2: College Event Management Portal (Carol + Alice) ──
    {
      project_id: proj2._id, assigned_to: carol._id,
      title: 'Design ER diagram and finalize database schema',
      description: 'Create entity-relationship diagram for events, users, registrations, and payments.',
      deadline: daysFromNow(-5), status: 'Completed', progress_percentage: 100,
    },
    {
      project_id: proj2._id, assigned_to: carol._id,
      title: 'Develop RESTful backend APIs with Express',
      description: 'Implement CRUD routes for events, user registration, and admin controls.',
      deadline: daysFromNow(5), status: 'In Progress', progress_percentage: 0,
    },
    {
      project_id: proj2._id, assigned_to: alice._id,
      title: 'Build event listing and detail pages in React',
      description: 'Design and implement responsive event cards, detail modals, and search/filter.',
      deadline: daysFromNow(15), status: 'Pending', progress_percentage: 0,
    },
    {
      project_id: proj2._id, assigned_to: alice._id,
      title: 'Integrate payment gateway and send confirmation emails',
      description: 'Connect Razorpay API for event registration payments; trigger NodeMailer confirmations.',
      deadline: daysFromNow(25), status: 'Pending', progress_percentage: 0,
    },

    // ── Project 3: IoT-Based Smart Classroom (Bob + Carol) ──
    {
      project_id: proj3._id, assigned_to: bob._id,
      title: 'Configure Raspberry Pi with DHT22 and PIR sensors',
      description: 'Install Raspberry Pi OS, wire DHT22 temperature/humidity and PIR motion sensors.',
      deadline: daysFromNow(-10), status: 'Completed', progress_percentage: 100,
    },
    {
      project_id: proj3._id, assigned_to: bob._id,
      title: 'Set up MQTT broker and publish sensor telemetry',
      description: 'Install Mosquitto broker, write Python publisher scripts for live sensor readings.',
      deadline: daysFromNow(-5), status: 'Completed', progress_percentage: 100,
    },
    {
      project_id: proj3._id, assigned_to: carol._id,
      title: 'Configure Node-RED flows and InfluxDB storage',
      description: 'Build Node-RED flows to subscribe MQTT, parse JSON payloads, and write to InfluxDB.',
      deadline: daysFromNow(-2), status: 'In Progress', progress_percentage: 0,
    },
    {
      project_id: proj3._id, assigned_to: carol._id,
      title: 'Create Grafana dashboard for live classroom monitoring',
      description: 'Design panels for temperature trends, occupancy heatmaps, and energy usage alerts.',
      deadline: daysFromNow(2), status: 'Pending', progress_percentage: 0,
    },
  ]);
  console.log('✅  Tasks created (4 per project)');

  // ── 4. Assignments ────────────────────────────────────────────────────────
  await Assignment.insertMany([
    {
      title: 'Lab Report – Image Processing Basics',
      description: 'Write a detailed lab report on convolution filters, edge detection (Sobel, Canny), and histogram equalization. Include code and output screenshots.',
      teacher_id: teacher._id,
      project_id: proj1._id,
      assigned_students: [alice._id, bob._id],
      due_date: daysFromNow(5),
      max_marks: 20,
    },
    {
      title: 'Database Design Assignment',
      description: 'Design an ER diagram and normalized schema (up to 3NF) for the Event Management Portal. Submit as PDF with explanation.',
      teacher_id: teacher._id,
      project_id: proj2._id,
      assigned_students: [carol._id, alice._id],
      due_date: daysFromNow(8),
      max_marks: 30,
    },
    {
      title: 'IoT Protocol Comparison Essay',
      description: 'Write a 1500-word essay comparing MQTT, CoAP, and HTTP for IoT applications. Include real-world use-cases and benchmark data.',
      teacher_id: teacher._id,
      project_id: proj3._id,
      assigned_students: [bob._id, carol._id],
      due_date: daysFromNow(-2),   // overdue
      max_marks: 25,
    },
    {
      title: 'Mid-Semester Viva Preparation',
      description: 'Prepare a 10-minute project demonstration for mid-semester viva. Bring a working prototype or simulation. Evaluation covers design, implementation, and Q&A.',
      teacher_id: teacher._id,
      project_id: null,
      assigned_students: [alice._id, bob._id, carol._id],
      due_date: daysFromNow(14),
      max_marks: 50,
    },
  ]);
  console.log('📋  Assignments created');

  // ── 5. Announcements ──────────────────────────────────────────────────────
  await Announcement.insertMany([
    {
      teacher_id: teacher._id,
      title: 'Mid-Semester Examinations – Schedule Released',
      content: 'Mid-semester exams for all B.Tech branches are scheduled from 16th to 22nd May 2025. Timetable available on the college portal. Attendance above 75% is mandatory to appear.',
      category: 'Exam',
    },
    {
      teacher_id: teacher._id,
      title: 'Project Submission Guidelines Updated',
      content: 'All project groups must submit a progress report by 10th May 2025 via Trackly. Reports must include current completion %, challenges faced, and next milestones. Failure to submit will result in grade deduction.',
      category: 'Assignment',
    },
    {
      teacher_id: teacher._id,
      title: 'Tech Fest 2025 – Registration Open',
      content: 'Annual Tech Fest registrations are now open. Teams of 2–4 students can register for Hackathon, Paper Presentation, and Project Expo. Last date: 8th May 2025.',
      category: 'Event',
    },
    {
      teacher_id: teacher._id,
      title: 'Holiday Notice – Eid Al-Adha',
      content: 'The college will remain closed on 7th June 2025 on account of Eid Al-Adha. Classes will resume on 9th June 2025.',
      category: 'Holiday',
    },
  ]);
  console.log('📢  Announcements created');

  // ── 6. Progress Logs (history) ────────────────────────────────────────────
  const t = tasks; // shorthand
  const msAgo = (h) => new Date(Date.now() - h * 3600000);

  await ProgressLog.insertMany([
    // Alice – Face Detection (now 100%)
    { project_id: proj1._id, task_id: t[0]._id, student_id: alice._id, previous_percentage: 0,  progress_percentage: 30, note: 'Set up project structure and basic haar cascade.', createdAt: msAgo(72) },
    { project_id: proj1._id, task_id: t[0]._id, student_id: alice._id, previous_percentage: 30, progress_percentage: 70, note: 'Real-time detection working in test video.', createdAt: msAgo(48) },
    { project_id: proj1._id, task_id: t[0]._id, student_id: alice._id, previous_percentage: 70, progress_percentage: 100, note: 'All edge cases handled, accuracy at 94%. Complete!', createdAt: msAgo(24) },

    // Bob – Database Integration (60%)
    { project_id: proj1._id, task_id: t[1]._id, student_id: bob._id, previous_percentage: 0,  progress_percentage: 25, note: 'Schema designed and MongoDB connected.', createdAt: msAgo(60) },
    { project_id: proj1._id, task_id: t[1]._id, student_id: bob._id, previous_percentage: 25, progress_percentage: 60, note: 'CRUD operations done. Working on session management.', createdAt: msAgo(12) },

    // Carol – MQTT Pipeline (70%)
    { project_id: proj3._id, task_id: t[6]._id, student_id: carol._id, previous_percentage: 0,  progress_percentage: 40, note: 'MQTT broker set up on Raspberry Pi.', createdAt: msAgo(55) },
    { project_id: proj3._id, task_id: t[6]._id, student_id: carol._id, previous_percentage: 40, progress_percentage: 70, note: 'Node-RED flows transmitting sensor data successfully.', createdAt: msAgo(10) },
  ]);
  console.log('📈  Progress logs created');

  console.log('\n──────────────────────────────────────────');
  console.log('🎉  Database seeded successfully!');
  console.log('\n📧  Login credentials:');
  console.log('  Teacher  →  priya.sharma@grietcollege.com  /  teacher123');
  console.log('  Student  →  alice.johnson@grietcollege.com  /  student123');
  console.log('  Student  →  bob.mehta@grietcollege.com      /  student123');
  console.log('  Student  →  carol.williams@grietcollege.com /  student123');
  console.log('──────────────────────────────────────────\n');

  await mongoose.disconnect();
}

seed().catch(err => {
  console.error('❌ Seed failed:', err);
  mongoose.disconnect();
  process.exit(1);
});
