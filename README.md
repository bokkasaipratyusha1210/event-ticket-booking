# Eventify – Event Ticket Booking System

Eventify is a full-stack event ticket booking application developed as part of the Incubyte TDD Kata assessment. The application allows users to discover events, book tickets, manage bookings and cancel reservations. Administrators can create, update and delete events and manage seat availability.

## Technology Stack

**Frontend**
- React.js
- Vite
- Tailwind CSS
- React Router
- Lucide React

**Backend**
- Node.js
- Express.js
- JavaScript
- SQLite (better-sqlite3)
- JWT Authentication
- bcryptjs

**Testing**
- Jest
- Supertest
- Istanbul Coverage

## Features

### User Features

- User registration and login
- JWT-based authentication
- Browse upcoming events
- Search events by name, venue and category
- Filter events by date and ticket price
- Book multiple tickets
- Real-time seat availability updates after booking
- View personal booking history
- Cancel bookings before the event starts
- Automatic restoration of seats after cancellation

### Admin Features

- Create new events
- Update event details
- Delete events without booking history
- Add available seats
- Unique event code validation
- Role-based access control

## Project Structure

```text
event-ticket-booking/
├── backend/
│   ├── tests/
│   ├── utils/
│   │   └── validation.js
│   ├── app.js
│   ├── database.js
│   ├── middleware.js
│   ├── server.js
│   ├── createAdmin.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── api.js
│   │   └── App.jsx
│   └── package.json
├── docs/
├── prompts/
├── screenshots/
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js
- npm
- Git

### Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` as a reference.

```env
PORT=5000
JWT_SECRET=your_secret_key
```

Generate a secure JWT secret using:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the generated secret into the `.env` file.

Start the backend:

```bash
npm start
```

The backend runs at http://localhost:5000.

The SQLite database and required tables are automatically initialized.

### Create an Admin Account

From the backend directory, run:

```bash
node createAdmin.js admin@example.com YourStrongPassword123
```

Use these credentials to access the Admin Dashboard.

### Frontend Setup

Open a separate terminal.

```bash
cd frontend
npm install
```

Create a `.env` file:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open http://localhost:5173 in your browser.

## API Endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| GET | /api/events | Authenticated |
| GET | /api/events/search | Authenticated |
| POST | /api/events | Admin |
| PUT | /api/events/:id | Admin |
| DELETE | /api/events/:id | Admin |
| POST | /api/events/:id/add-seats | Admin |
| POST | /api/events/:id/book | Authenticated |
| GET | /api/bookings/me | Authenticated |
| POST | /api/bookings/:id/cancel | Booking owner |

## Database Design

The application uses three relational tables:

- **Users:** Stores user information, hashed passwords and roles.
- **Events:** Stores event details, unique event codes, ticket prices and available seats.
- **Bookings:** Stores user and event references, ticket quantities, total prices, booking timestamps and booking status.

One user can have multiple bookings, and one event can have multiple bookings.

Database transactions are used during booking and cancellation to maintain seat availability and data consistency.

## Test-Driven Development

The backend was developed using the Red-Green-Refactor approach.

- **Red:** Tests were written for the required functionality before implementation.
- **Green:** Functionality was implemented to satisfy the tests.
- **Refactor:** Repeated validation logic was extracted into reusable utility functions while maintaining existing behavior.

Separate test, implementation and refactoring commits are available in the Git history.

## Running Tests

```bash
cd backend
npm test
```

To generate a coverage report:

```bash
npm test -- --coverage
```

### Test Results

| Metric | Result |
|---|---:|
| Test Suites Passed | 5/5 |
| Tests Passed | 57/57 |
| Statement Coverage | 92.26% |
| Branch Coverage | 87.28% |
| Function Coverage | 100% |
| Line Coverage | 92.26% |

The detailed test execution results are available in `docs/test-results.txt`.

![Test Results](screenshots/11-test-results.png)

![Test Coverage](screenshots/12-test-coverage.png)

## Application Screenshots

### Login

![Login](screenshots/01-login.png)

### Registration

![Registration](screenshots/02-register.png)

### Events Dashboard

![Events Dashboard](screenshots/03-events-dashboard.png)

### Search and Filters

![Search Filters](screenshots/04-search-filters.png)

### Ticket Booking

![Ticket Booking](screenshots/05-successful-booking.png)

### My Bookings

![My Bookings](screenshots/06-my-bookings.png)

### Booking Cancellation

![Cancellation](screenshots/07-cancelled-booking.png)

### Admin Dashboard

![Admin Dashboard](screenshots/08-admin-dashboard.png)

### Edit Event

![Edit Event](screenshots/09-edit-event.png)

### Add Seats

![Add Seats](screenshots/10-add-seats.png)

## Security and Validation

- Password hashing using bcryptjs
- JWT-based authentication
- Role-based authorization
- Parameterized SQL queries
- Input validation
- Unique event codes
- Prevention of overbooking
- Booking ownership verification
- Prevention of repeated cancellation
- Transaction-based booking and cancellation
- Environment-based secret management

## My AI Usage

ChatGPT was used extensively during the development of this project for:

- Understanding and breaking down the assessment requirements
- Planning the application architecture
- Designing the relational database
- Generating automated tests
- Generating backend and frontend implementation code
- Debugging errors
- Improving test coverage
- Refactoring repeated validation logic
- Preparing project documentation

AI-assisted development was followed by local execution and testing. AI-assisted commits include co-author attribution in the Git history.

AI conversation records are documented in the `prompts/` directory.

## Future Improvements

- Email booking confirmations
- Payment gateway integration
- Event pagination
- Automated frontend testing
- Real-time notifications
- Deployment using a production database

## Conclusion

This project demonstrates full-stack development, REST API design, relational database management, authentication, authorization, automated testing and test-driven development practices. The application provides the core event booking workflow while maintaining booking consistency and seat availability.