# SakayTime
### A Digital Public Transportation Departure Schedule and Waiting Time Information System for Commuters
## About the Project
SakayTime is a digital public transportation information and schedule management system designed to help commuters access routes, departure schedules, terminals, fare information, and transportation announcements across Iloilo City and Province.
The system supports buses and vans, with administrative tools for managing transportation records and staff tools for submitting trip updates.
## Technologies Used
- React, HTML, CSS, JavaScript, esbuild
- Node.js and Express.js
- SQLite3
- JSON Web Token (JWT)
- bcryptjs
## Project Structure
- `index.html` - Main HTML entry point
- `src/` - React frontend
- `server/` - Backend server, routes, controllers, and middleware
- `database/` - SQLite database and schema
- `docs/API.md` - API documentation
- `public/` - Static assets
## Installation and Setup
1. Install dependencies: `npm install`
2. Configure `.env`, including `JWT_SECRET`.
3. For a new database only, initialize tables: `npm run db:init`
4. Start the application: `npm start`
5. Open `http://localhost:5000`.
## API Documentation
See [docs/API.md](docs/API.md).
## Project Scope
- Public transportation information
- Route, terminal, vehicle, and schedule management
- Route options and fare information
- Commuter authentication and profile management
- Staff assignments and trip updates
- Administrator management tools
SakayTime does not include trip booking or online payment.
## Project Status
Under Development.
