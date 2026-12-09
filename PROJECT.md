# GawainBoard: Group Project Kanban

**Developer:** Kenjie Donque (BSIT-3A) · **Users:** Board owner, Member  
**Final pull request deadline:** Friday, December 4

---

## Problem statement

Student groups at LCC divide project tasks in group chats and lose track of who is doing what. Leaders only learn a
task was never started on the day it's due.

## General objective

To develop a Kanban board where each task card has an owner, a status and a due date.

## Core modules (deliver all of them)

- Login for each role (Board owner, Member), with pages and API checks per role
- Boards: full CRUD
- Cards (with assignee and due date): full CRUD
- Comments: full CRUD
- Key feature: cards move between To do, Doing and Done, with overdue cards flagged and a count of open cards per member
- Search or filter on the main list, with pagination once records pass 20

**Main CRUD resources (minimum):** Boards, Cards, Comments  
**Key feature beyond CRUD:** Cards move between To do, Doing and Done, with overdue cards flagged and a count of open cards per member

## Who can do what

The board owner invites members and can delete the board. Members see only boards they belong to and can move and
comment on any card in those boards.

---

## Requirements for every IT304 system

| Area | Requirement |
| --- | --- |
| Stack | React (Vite) frontend + PHP API in `api/` + MySQL in `database.sql`, on the IT304 template |
| Login and roles | Login with hashed passwords; every PHP endpoint checks the user's role on the server |
| CRUD | Full create, read, update, delete on at least 3 resources |
| Key feature | The feature above works and is enforced in PHP, not only in React |
| Security | Prepared statements only (`?` placeholders), no passwords in the code |
| Data | `database.sql` creates all tables and sample data, and can be imported twice. Your live site is public: sample data only |
| Design | Works on a phone and a laptop |
| Workflow | Work on `dev`; every release goes through a pull request to `main` |

## How to build it: **P**roblems **R**equire **D**ata, **A**PIs, **F**rontends, **T**ests

| Step | Do this | By |
| --- | --- | --- |
| 1. Problem | List the pain points above and what your system must guarantee | Nov 11 |
| 2. Requirements | Write your roles, resources and rules (who can do what) in your README | Nov 11 |
| 3. Database | `database.sql`: one table per resource, foreign keys, sample data | Nov 18 |
| 4. API | `api/*.php`: login, roles, CRUD, the key feature | Nov 25 |
| 5. Frontend | React pages, one per task, phone-friendly | Nov 25 |
| 6. Test and deploy | Try to break each rule, build, push to `dev`, open a pull request | Dec 4 |

## How you'll be graded (100 points)

Graded on your **live site**, released from `main`, against this file. Full rubric: ask your instructor for the IT304 Final Project Rubric.

| Criterion | Points |
| --- | --- |
| Core modules: every module above works | 25 |
| Key feature: works and is enforced in PHP | 20 |
| Login and roles: hashed passwords, roles checked in PHP | 15 |
| Database: `database.sql` with tables, foreign keys, sample data | 10 |
| Security: prepared statements, no secrets in the code | 10 |
| Design: usable on a phone and a laptop | 10 |
| Workflow: steady commits, pull request by Dec 4 | 10 |

AI tools are allowed, but you must be able to explain any part of your code during the demo.
