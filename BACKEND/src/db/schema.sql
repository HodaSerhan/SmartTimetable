-- ============================================
-- SmartTimetable DB Schema
-- Project by Omri Sarhan
-- Run this script once to set up the database
-- ============================================

CREATE DATABASE IF NOT EXISTS smarttimetabledb
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE smarttimetabledb;

-- -----------------------------------------------
-- Teachers
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS teachers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150),
  max_hours_per_day INT DEFAULT 6,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------
-- Subjects
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS subjects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL
);

-- -----------------------------------------------
-- Teacher <-> Subject mapping
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS teacher_subjects (
  teacher_id INT NOT NULL,
  subject_id INT NOT NULL,
  PRIMARY KEY (teacher_id, subject_id),
  FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
);

-- -----------------------------------------------
-- Teacher availability (per day + period)
-- day_of_week: 0=Sunday, 1=Monday ... 5=Friday
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS teacher_availability (
  teacher_id INT NOT NULL,
  day_of_week TINYINT NOT NULL,
  period TINYINT NOT NULL,
  available BOOLEAN DEFAULT TRUE,
  PRIMARY KEY (teacher_id, day_of_week, period),
  FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE
);

-- -----------------------------------------------
-- Classes (e.g. A1, A2, B1, B2...)
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS classes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(20) NOT NULL
);

-- -----------------------------------------------
-- Rooms
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL
);

-- -----------------------------------------------
-- Base weekly timetable (template)
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS timetable_slots (
  id INT AUTO_INCREMENT PRIMARY KEY,
  class_id INT NOT NULL,
  subject_id INT NOT NULL,
  teacher_id INT NOT NULL,
  room_id INT,
  day_of_week TINYINT NOT NULL,
  period TINYINT NOT NULL,
  FOREIGN KEY (class_id) REFERENCES classes(id),
  FOREIGN KEY (subject_id) REFERENCES subjects(id),
  FOREIGN KEY (teacher_id) REFERENCES teachers(id),
  FOREIGN KEY (room_id) REFERENCES rooms(id)
);

-- -----------------------------------------------
-- Absences (per date)
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS absences (
  id INT AUTO_INCREMENT PRIMARY KEY,
  teacher_id INT NOT NULL,
  date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_absence (teacher_id, date),
  FOREIGN KEY (teacher_id) REFERENCES teachers(id)
);

-- -----------------------------------------------
-- Generated daily schedule (algorithm output)
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS generated_schedule (
  id INT AUTO_INCREMENT PRIMARY KEY,
  date DATE NOT NULL,
  class_id INT NOT NULL,
  period TINYINT NOT NULL,
  subject_id INT NOT NULL,
  teacher_id INT,
  original_teacher_id INT,
  is_substitution BOOLEAN DEFAULT FALSE,
  is_cancelled BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (class_id) REFERENCES classes(id),
  FOREIGN KEY (subject_id) REFERENCES subjects(id),
  FOREIGN KEY (teacher_id) REFERENCES teachers(id)
);

-- -----------------------------------------------
-- Admin users
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(80) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','viewer') DEFAULT 'admin'
);

-- -----------------------------------------------
-- Seed data
-- -----------------------------------------------
INSERT IGNORE INTO subjects (name) VALUES
  ('Mathematics'),('English'),('Arabic'),('Science'),
  ('History'),('Geography'),('Physical Education'),('Art'),
  ('Computer Science'),('Religion');

INSERT IGNORE INTO classes (name) VALUES
  ('A1'),('A2'),('A3'),('A4'),
  ('B1'),('B2'),('B3'),('B4');

INSERT IGNORE INTO rooms (name) VALUES
  ('Room 101'),('Room 102'),('Room 103'),('Room 104'),
  ('Room 105'),('Lab 1'),('Gym');

INSERT IGNORE INTO teachers (name, email, max_hours_per_day) VALUES
  ('Ahmad Karimi',     'ahmad@school.edu',   6),
  ('Sara Cohen',       'sara@school.edu',    5),
  ('Yusuf Mansour',   'yusuf@school.edu',   6),
  ('Lina Haddad',     'lina@school.edu',    4),
  ('David Levi',       'david@school.edu',   6),
  ('Nadia Suleiman',  'nadia@school.edu',   5),
  ('Karim Bashir',    'karim@school.edu',   6),
  ('Rania Fares',     'rania@school.edu',   4);

-- teacher_subjects: Ahmad->Math, Sara->English, Yusuf->Arabic,
--   Lina->Art, David->CS, Nadia->Science, Karim->PE, Rania->History
INSERT IGNORE INTO teacher_subjects VALUES
  (1,1),(2,2),(3,3),(4,8),(5,9),(6,4),(7,7),(8,5),
  (1,9),(2,4),(3,5),(6,6);

-- All teachers available Sun-Thu periods 1-8
INSERT IGNORE INTO teacher_availability (teacher_id, day_of_week, period, available)
SELECT t.id, d.day, p.period, TRUE
FROM teachers t
CROSS JOIN (SELECT 0 day UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4) d
CROSS JOIN (SELECT 1 period UNION SELECT 2 UNION SELECT 3 UNION SELECT 4
            UNION SELECT 5 UNION SELECT 6 UNION SELECT 7 UNION SELECT 8) p;

-- Sample base timetable slots (Sunday, periods 1-4, classes A1-A4)
INSERT IGNORE INTO timetable_slots (class_id, subject_id, teacher_id, room_id, day_of_week, period) VALUES
  (1,1,1,1,0,1),(2,2,2,2,0,1),(3,3,3,3,0,1),(4,4,6,4,0,1),
  (1,2,2,2,0,2),(2,1,1,1,0,2),(3,9,5,6,0,2),(4,3,3,3,0,2),
  (1,3,3,3,0,3),(2,4,6,4,0,3),(3,1,1,1,0,3),(4,2,2,2,0,3),
  (1,9,5,6,0,4),(2,3,3,3,0,4),(3,2,2,2,0,4),(4,1,1,1,0,4),
  (1,1,1,1,1,1),(2,9,5,6,1,1),(3,4,6,4,1,1),(4,8,4,5,1,1),
  (1,7,7,7,1,2),(2,1,1,1,1,2),(3,3,3,3,1,2),(4,9,5,6,1,2),
  (1,4,6,4,1,3),(2,7,7,7,1,3),(3,8,4,5,1,3),(4,1,1,1,1,3),
  (1,9,5,6,1,4),(2,4,6,4,1,4),(3,1,1,1,1,4),(4,3,3,3,1,4);

-- Default admin user (password: admin123)
INSERT IGNORE INTO users (username, password_hash, role) VALUES
  ('admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin');
