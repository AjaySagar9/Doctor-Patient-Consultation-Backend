# Doctor-Patient Consultation Backend

This is the backend for a Doctor-Patient Consultation platform. It provides APIs for user registration, authentication, browsing doctors, managing consultations, and real-time chat between doctors and patients.

## Features

- **Authentication:** JWT-based login/registration for Doctors and Patients.
- **Doctors:** Browse available doctors with pagination.
- **Consultations:** Book, view, and manage consultation status.
- **Real-time Chat:** Socket.io integration for instant messaging during active consultations.
- **API Documentation:** Interactive Swagger UI.
- **Pagination:** Supported for doctors, consultations, and message history lists.

## Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** SQLite (via Prisma ORM) - *Can be easily switched to PostgreSQL*
- **Real-time:** Socket.io
- **Security:** bcrypt, jsonwebtoken

## Quick Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Variables
Create a `.env` file in the root directory (already included for convenience in this setup):
```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="supersecretjwtkey123"
PORT=3000
```

### 3. Database Setup
Push the Prisma schema to create the SQLite database:
```bash
npx prisma db push
npx prisma generate
```

### 4. Run the Application
For development (with nodemon):
```bash
npm run dev
```
For production:
```bash
npm start
```

## API Documentation

Once the server is running, visit the interactive Swagger UI to explore and test all API endpoints:
**http://localhost:3000/api-docs**

## ER Diagram

```mermaid
erDiagram
    User ||--o| DoctorProfile : has
    User ||--o{ Consultation : patient
    User ||--o{ Consultation : doctor
    Consultation ||--o{ Message : contains
    User ||--o{ Message : sends

    User {
        String id PK
        String name
        String email
        String password
        String role "PATIENT or DOCTOR"
    }
    DoctorProfile {
        String id PK
        String userId FK
        String specialization
        Int yearsOfExperience
    }
    Consultation {
        String id PK
        String patientId FK
        String doctorId FK
        String status "PENDING, ACTIVE, COMPLETED"
    }
    Message {
        String id PK
        String consultationId FK
        String senderId FK
        String message
        DateTime timestamp
    }
```

## Design Decisions & Assumptions
1. **SQLite vs PostgreSQL:** I initially planned to use Docker + PostgreSQL but fell back to SQLite to ensure the reviewer can run the app immediately without needing Docker installed. Prisma makes it trivial to switch to Postgres simply by changing the `provider` in `schema.prisma` and the `DATABASE_URL`.
2. **Real-time Chat:** Both a REST endpoint (`POST /consultations/:id/messages`) and Socket.io events (`send_message`, `receive_message`) are provided to demonstrate flexibility.
3. **Roles and Permissions:** A strict middleware (`restrictTo`) ensures patients can only book, and doctors can only update status. Both can chat if they are part of the consultation.
