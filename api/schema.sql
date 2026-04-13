-- ChessPractice Database Schema
-- Run this in phpMyAdmin or MySQL CLI

CREATE DATABASE IF NOT EXISTS chesspractice CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE chesspractice;

-- Users table (students + admins)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('student', 'admin') DEFAULT 'student',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Sessions table for JWT-like tokens
CREATE TABLE IF NOT EXISTS sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token VARCHAR(64) UNIQUE NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Puzzle banks (categories)
CREATE TABLE IF NOT EXISTS puzzle_banks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    difficulty ENUM('easy', 'medium', 'hard') DEFAULT 'medium',
    time_limit_seconds INT DEFAULT 0,
    created_by INT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Individual puzzles
CREATE TABLE IF NOT EXISTS puzzles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bank_id INT NOT NULL,
    fen VARCHAR(100) NOT NULL,
    correct_move VARCHAR(10) NOT NULL,
    hint TEXT,
    instruction TEXT,
    explanation TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (bank_id) REFERENCES puzzle_banks(id) ON DELETE CASCADE
);

-- Student progress per bank
CREATE TABLE IF NOT EXISTS student_progress (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    bank_id INT NOT NULL,
    total_attempted INT DEFAULT 0,
    total_correct INT DEFAULT 0,
    current_puzzle_index INT DEFAULT 0,
    started_at TIMESTAMP NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_user_bank (user_id, bank_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (bank_id) REFERENCES puzzle_banks(id) ON DELETE CASCADE
);

-- Puzzle attempt history
CREATE TABLE IF NOT EXISTS puzzle_attempts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    puzzle_id INT NOT NULL,
    student_move VARCHAR(10) NOT NULL,
    is_correct BOOLEAN NOT NULL,
    attempted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (puzzle_id) REFERENCES puzzles(id) ON DELETE CASCADE
);

-- Insert default admin user (password: admin123)
INSERT INTO users (name, email, username, password, role) VALUES 
('Admin', 'admin@chesspractice.com', 'admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin');

-- Insert sample puzzle banks
INSERT INTO puzzle_banks (name, description, difficulty, created_by) VALUES 
('Tactical Basics', 'Basic tactical puzzles for beginners', 'easy', 1),
('Checkmate Patterns', 'Common checkmate patterns to recognize', 'medium', 1),
('Endgame Essentials', 'Essential endgame techniques', 'hard', 1);

-- Insert sample puzzles
INSERT INTO puzzles (bank_id, fen, correct_move, hint) VALUES 
-- Tactical Basics
(1, 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', 'Qxf7#', 'Look for a checkmate on f7'),
(1, '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1', 'Re8#', 'Use the back rank!'),
(1, 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'Ng5', 'Target the weak f7 square'),
-- Checkmate Patterns  
(2, '6k1/5ppp/8/8/8/8/2R2PPP/6K1 w - - 0 1', 'Rc8#', 'Back rank mate'),
(2, 'r5k1/1b3ppp/p7/1p6/3n4/6Q1/PP3PPP/R5K1 w - - 0 1', 'Qg7#', 'Simple queen checkmate'),
-- Endgame Essentials
(3, '8/8/8/8/8/5K2/6R1/7k w - - 0 1', 'Rg1#', 'King and rook checkmate'),
(3, '8/8/8/8/8/3K4/Q7/k7 w - - 0 1', 'Qa2#', 'King and queen checkmate');
