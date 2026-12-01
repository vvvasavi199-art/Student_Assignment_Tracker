# StudyTrack – Student Assignment Tracker
A beginner-friendly MERN college project. Students register, sign in, add/edit/delete assignments, set deadlines, mark work completed, search, filter and view live dashboard counts. Each account sees only its own assignments. Passwords are hashed; API routes use JWT authentication.

## Requirements
Node.js 20.19+ (22 recommended), npm, internet for installing packages, and MongoDB Atlas or a running local MongoDB server.

## Run on Windows (PowerShell)
1. Extract the ZIP and open the `student-assignment-tracker` folder in VS Code.
2. Open a terminal in that folder and run:
```powershell
npm run setup
Copy-Item server/.env.example server/.env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
3. Open `server/.env`. Replace JWT_SECRET with the generated value. Set MONGODB_URI to your Atlas connection string (or keep the default if local MongoDB is running). For Atlas, create a database user and allow your IP under Network Access. Include the database name `assignment_tracker` in the URI. Never commit this file.
4. Run `npm run dev` and open http://localhost:5173. Register your own account. No sample data is seeded.
5. Stop both servers using Ctrl+C. Alternatively, run `npm run dev --prefix server` and `npm run dev --prefix client` in separate terminals.

On macOS/Linux use `cp server/.env.example server/.env` instead of Copy-Item.

## Test
`npm test` runs built-in Node validation tests. After configuring the database, manually verify registration, duplicate email rejection, login, adding an assignment, editing its deadline, marking it completed, undo, deletion, dashboard counts, search, persistence after reload and isolation between two student accounts. Check API health at http://localhost:5000/api/health. Build frontend with `npm run build --prefix client`.

## API
| Method | Route | Purpose |
|---|---|---|
| POST | /api/register | Create student |
| POST | /api/login | Authenticate |
| GET | /api/assignments | List own assignments |
| POST | /api/assignments | Add assignment |
| PUT | /api/assignments/:id | Edit or toggle assignment (send all fields) |
| DELETE | /api/assignments/:id | Delete assignment |

## Deployment (optional)
Push the source to GitHub (exclude .env and node_modules). On Render create a Node web service with root directory `server`, build command `npm install`, start command `npm start`. Set MONGODB_URI, JWT_SECRET and CLIENT_ORIGIN (your Vercel frontend origin, without trailing slash). Configure Atlas network access for the backend. On Vercel import the repository, select `client` as root directory, Vite framework, build `npm run build`, output `dist`, and set VITE_API_URL to your Render HTTPS URL followed by `/api`. Redeploy when changing environment values. Hosting and database account setup are not included.

## Architecture
React + HTML/CSS/JavaScript → Express REST API → Mongoose → MongoDB. Database collections: users and assignments. Assignment fields: owner, title, subject, deadline, description, completed, createdAt, updatedAt. Overdue means an incomplete assignment whose date is before the student's local date. Pending includes overdue work.

This is a college demonstration, not a hardened production service. For public deployment add rate limiting, email verification, password reset and further security testing. The session token is stored in browser sessionStorage and expires after one day.
