# Hospital Appointment and Patient Administration System

**Domain:** Healthcare Administration  
**Stack:** Angular (TypeScript + Bootstrap 5) + Spring Boot 3 (Java 21 / Spring Data JPA) + MySQL 8 (InnoDB)

---

## 1. Student and Project Details

| Field | Details |
| :--- | :--- |
| **Group / Team / Batch Name** | `Section 3B` |
| **Student Name** | `PREETHAM B, POORVITHRAJ V, PRUTHVIRAJ SK, PRIYANSHU YADAV` |
| **Student ID / Register Number** | `1BF25AI115, 1BF25AI105, 1BF25AI118, 1BF25AI116` |
| **Project Title** | 6. Hospital Appointment and Patient Administration System |
| **Course / Lab / Batch** | `Skill Lab – Java Full Stack Development` |
| **Submission Date** | `20-12-2026` |

---

## 2. Scope & Architecture

This application digitizes **outpatient clinic administration** with conflict-free scheduling:
- Department & doctor directory (`Department`, `Doctor`)
- Patient registration & contact maintenance (`Patient`)
- Doctor availability slot management (`AvailabilitySlot`)
- Appointment booking, rescheduling, cancellation, and daily doctor-wise schedules (`Appointment`)

> **Scope Guardrail:** Designed strictly for administrative demonstration. Does **not** store clinical diagnosis, treatment advice, prescriptions, billing, or medical records.

### Key Business Rules Enforced
1. **No Double-Booking:** Pessimistic row locking + active appointment checks ensure two active appointments (`SCHEDULED` / `RESCHEDULED`) can never share the same doctor/slot.
2. **Atomic Rescheduling:** Rescheduling releases the previous `AvailabilitySlot` back to `AVAILABLE` and reserves the target slot as `BOOKED`.
3. **Cancellation Release:** Cancelling an appointment updates its status to `CANCELLED` (preserving history) and frees the slot back to `AVAILABLE`.
4. **Deactivation Over Hard Delete:** Doctors and patients with appointment history are deactivated (`active = false`) instead of hard deleted.
5. **Non-Overlapping Slots:** Availability slots require `endTime > startTime` and cannot overlap existing slots for the same doctor and date.

---

## 3. Database Setup (MySQL 8 InnoDB)

1. Ensure MySQL 8 Server is running on `localhost:3306`.
2. Either run [`backend/src/main/resources/db/schema.sql`](backend/src/main/resources/db/schema.sql) in MySQL Workbench or let Spring Boot auto-create `hospital_admin_db` on startup.
3. Configure credentials in [`backend/src/main/resources/application.properties`](backend/src/main/resources/application.properties) or set environment variables `DB_USERNAME` and `DB_PASSWORD` (default: `root` / `mysql`).
4. See [`docs/ER_DIAGRAM.md`](docs/ER_DIAGRAM.md) for the complete ER diagram and cardinality notes.

---

## 4. Running the Backend (Spring Boot)

```powershell
cd backend
mvn spring-boot:run
```
API Base URL: `http://localhost:8080/api`

---

## 5. Running the Frontend (Angular)

```powershell
cd frontend
npm install
npm start
```
Frontend URL: `http://localhost:4200`

---

## 6. Testing & Verification
- **Backend Integration Tests:** `mvn test` (runs end-to-end MockMvc tests for CRUD, double-booking rejection, rescheduling, cancellation, deactivation, and validation errors).
- **Postman Collection:** Import [`postman/Hospital_Admin_API.postman_collection.json`](postman/Hospital_Admin_API.postman_collection.json).
