## My system: GawainBoard: Group Project Kanban

**Developer:** Kenjie Donque (BSIT-3A)

### The problem in my own words
Student groups at LCC struggle to organize tasks through group chats, causing missed assignments and delays. GawainBoard helps them assign tasks, set deadlines, and track everyone's progress in one place.

### Roles
| Role | What they can do |
| --- | --- |
| Board owner | Creates and deletes the board, invites members, creates and assigns cards, and monitors progress. |
| Member | Sees only the boards they belong to, moves cards between To do, Doing and Done, and comments. |

A person is the owner of the boards they create and a member of the boards they are invited to.

### Resources (my database tables)
| Resource | Fields |
| --- | --- |
| Users | id, username, password_hash, full_name |
| Boards | id, title, owner_id |
| Board members | id, board_id, user_id |
| Cards | id, board_id, title, status (todo / doing / done), due_date, assigned_to |
| Comments | id, card_id, user_id, content |

### API files (the api/ folder)
| File | What it does |
| --- | --- |
| db.php | Helper: connects to the MySQL database |
| _auth.php | Helper: checks who is logged in |
| _rules.php | Helper: the rules of the system, checked in PHP |
| login.php | Login |
| boards.php | Boards: create, read, update, delete |
| members.php | Board members: invite members |
| cards.php | Cards: create, read, update, delete, move between To do, Doing and Done |
| comments.php | Comments: create, read, update, delete |
| dashboard.php | Key feature: open cards per member and overdue cards |

### Key feature
GawainBoard counts each member's open tasks and identifies overdue tasks based on their deadlines. These checks must be done in PHP to make sure the rules are enforced on the server, because React alone can be changed or bypassed by users.

### Rules (who can do what)
1. Only the board owner can edit or delete the board, invite members, and create, edit or delete cards.
2. Any member of a board can move a card between To do, Doing and Done.
3. A card can only be assigned to a member of that board.
4. A user can only see and comment on boards and cards they belong to.
5. A user can only edit or delete their own comments.

---

## New frontend (dark mode)

The `frontend/` folder is a newly created React + Vite interface. It does not reuse the previous frontend source or its build output. The interface uses the navy, blue, pale blue, white and charcoal colors from the supplied winter landscape reference.

### Included screens and actions
- Login page with email and password fields, sign-in button, demo access shortcuts, and the developer credit.
- Overview dashboard with task totals, To do / Doing / Done progress, overdue tasks, and open-task counts per member.
- Boards page with board create, read, update and delete actions for the board owner.
- Kanban tasks page with search, task create / read / update / delete for the owner, and status movement for members.
- Members page with member listing and owner-only add/remove controls.
- Comments on cards with create, read, update and delete actions (the API enforces ownership rules).
- Left-side navigation on desktop, responsive navigation on smaller screens, and logout at the top right.
- Role-aware controls. The PHP API remains responsible for enforcing permissions.

### Demo accounts
Import `database.sql` into MySQL to create the sample data, then use:
| Role | Email | Password |
| --- | --- | --- |
| Board owner | `demo.owner@gawainboard.test` | `owner123` |
| Member | `demo.member@gawainboard.test` | `member123` |

The sample passwords are hashed in the database. These are demonstration credentials only. Do not use real passwords for demo accounts.

### Run locally
1. Start Apache and MySQL in XAMPP.
2. Import `database.sql` in phpMyAdmin.
3. Copy `api/config.local.example.php` to `api/config.local.php` and enter your local database settings. Keep `config.local.php` private; it is excluded from this ZIP.
4. Put the project folder where your Apache/PHP setup can serve it (for example, `htdocs`).
5. In a terminal, open the `frontend` folder and run `npm install`.
6. Run `npm run dev` to work on the frontend. The Vite proxy forwards `/api` requests to `http://localhost`; adjust `frontend/vite.config.js` if your Apache uses a different host or port.
7. Run `npm run build` before staging. Vite writes the production frontend to `frontend/dist/`.

### Important API notes
The frontend uses the existing PHP API endpoints for boards, cards, members, comments and dashboard statistics. Two small session endpoints were added: `api/session.php` checks the current login session and `api/logout.php` ends it. The backend remains the source of truth for authorization and data validation.

The Vite development proxy detects the project folder name and forwards `/api/...` to `http://localhost/<project-folder>/api/...`, matching the XAMPP `htdocs` setup.
