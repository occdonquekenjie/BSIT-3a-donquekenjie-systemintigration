
-- =====================================================
-- GAWAINBOARD DATABASE
-- Activity #3 - IT304
-- Developer: Kenjie Donque (BSIT-3A)
-- Database: kenjie_gawainboard
-- =====================================================

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS comments;
DROP TABLE IF EXISTS cards;
DROP TABLE IF EXISTS board_members;
DROP TABLE IF EXISTS boards;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================
-- 1. USERS TABLE
-- Stores board owners and members
-- =====================================================

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('owner', 'member') NOT NULL DEFAULT 'member',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- 2. BOARDS TABLE
-- Stores project boards
-- =====================================================

CREATE TABLE boards (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    owner_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (owner_id)
        REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- 3. BOARD MEMBERS TABLE
-- Connects members to boards
-- =====================================================

CREATE TABLE board_members (
    id INT AUTO_INCREMENT PRIMARY KEY,
    board_id INT NOT NULL,
    user_id INT NOT NULL,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (board_id, user_id),

    FOREIGN KEY (board_id)
        REFERENCES boards(id)
        ON DELETE CASCADE,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- 4. CARDS TABLE
-- Stores tasks, assignees and deadlines
-- =====================================================

CREATE TABLE cards (
    id INT AUTO_INCREMENT PRIMARY KEY,
    board_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    status ENUM('To do', 'Doing', 'Done')
        NOT NULL DEFAULT 'To do',
    due_date DATE NOT NULL,
    assigned_to INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (board_id)
        REFERENCES boards(id)
        ON DELETE CASCADE,

    FOREIGN KEY (assigned_to)
        REFERENCES users(id)
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- 5. COMMENTS TABLE
-- Stores comments on task cards
-- =====================================================

CREATE TABLE comments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    card_id INT NOT NULL,
    user_id INT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (card_id)
        REFERENCES cards(id)
        ON DELETE CASCADE,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- SAMPLE DATA
-- Demo credentials (sample accounts only):
-- Board owner: demo.owner@gawainboard.test / owner123
-- Member:      demo.member@gawainboard.test / member123
-- John Reyes:  john.reyes@gawainboard.test / member123
-- Passwords are stored as PHP password_hash() values.
-- =====================================================

INSERT INTO users
(full_name, email, password_hash, role)
VALUES
('Kenjie Donque', 'kenjie.owner@gmail.com', '$2y$12$UHb0Mu9ulJKmbuYzl3gvj./qGAQbVAO3UPqGgIHRze/Dao39C.anC', 'owner'),
('Alex Santos', 'santos@gmail.com', '$2y$12$bOGBQl/HMkhLCZzzTMMSa.Pwr1EsCuXrv5SqOJZuM2ICvZAQezC9S', 'member'),
('John Reyes', 'reyes@gmail.com', '$2y$12$bOGBQl/HMkhLCZzzTMMSa.Pwr1EsCuXrv5SqOJZuM2ICvZAQezC9S', 'member');

-- Sample boards

INSERT INTO boards (title, description, owner_id)
VALUES
('IT304 Group Project',
 'Tasks and activities for the IT304 project.', 1);

-- Board membership

INSERT INTO board_members (board_id, user_id)
VALUES
(1, 2),
(1, 3);

-- Sample task cards

INSERT INTO cards
(board_id, title, description, status, due_date, assigned_to)
VALUES
(1, 'Create database structure',
 'Prepare the MySQL database tables.', 'Done', '2026-11-20', 2),

(1, 'Develop PHP API',
 'Create the backend endpoints.', 'Doing', '2026-11-28', 2),

(1, 'Design login page',
 'Create the login interface.', 'To do', '2026-12-02', 3),

(1, 'Prepare project documentation',
 'Complete the project documentation.', 'To do', '2026-11-20', 3);

-- Sample comments

INSERT INTO comments (card_id, user_id, content)
VALUES
(1, 2, 'The database structure is completed.'),
(2, 3, 'The API development is currently in progress.'),
(3, 2, 'We should finish the login page next.');
