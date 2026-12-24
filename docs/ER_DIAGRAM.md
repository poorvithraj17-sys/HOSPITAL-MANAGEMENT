# Entity-Relationship (ER) Diagram & Database Design

## Database Overview
- **Engine:** MySQL 8.0 (`InnoDB`)
- **Database Name:** `hospital_admin_db`
- **Character Set:** `utf8mb4` (`utf8mb4_unicode_ci`)
- **Scope:** Outpatient clinic administration only (departments, doctors, patients, availability slots, and appointments). No clinical diagnosis, prescriptions, or billing data is stored.

## Mermaid ER Diagram

```mermaid
erDiagram
    DEPARTMENT {
        BIGINT department_id PK "AUTO_INCREMENT"
        VARCHAR(100) department_name UK "NOT NULL"
        VARCHAR(20) department_code UK "NOT NULL"
        VARCHAR(120) location "NOT NULL"
        BOOLEAN active "NOT NULL, DEFAULT TRUE"
    }

    DOCTOR {
        BIGINT doctor_id PK "AUTO_INCREMENT"
        VARCHAR(20) doctor_code UK "NOT NULL"
        VARCHAR(120) full_name "NOT NULL"
        VARCHAR(120) qualification "NOT NULL"
        VARCHAR(20) phone "NOT NULL"
        VARCHAR(120) email UK "NOT NULL"
        BIGINT department_id FK "NOT NULL"
        BOOLEAN active "NOT NULL, DEFAULT TRUE"
    }

    PATIENT {
        BIGINT patient_id PK "AUTO_INCREMENT"
        VARCHAR(20) patient_code UK "NOT NULL"
        VARCHAR(120) full_name "NOT NULL"
        DATE date_of_birth "NOT NULL"
        VARCHAR(20) gender "NOT NULL"
        VARCHAR(20) phone UK "NOT NULL"
        VARCHAR(120) email "NULL (Optional)"
        VARCHAR(255) address "NOT NULL"
        BOOLEAN active "NOT NULL, DEFAULT TRUE"
    }

    AVAILABILITY_SLOT {
        BIGINT slot_id PK "AUTO_INCREMENT"
        BIGINT doctor_id FK "NOT NULL"
        DATE slot_date "NOT NULL"
        TIME start_time "NOT NULL"
        TIME end_time "NOT NULL"
        VARCHAR(20) slot_status "NOT NULL (AVAILABLE, BOOKED, BLOCKED)"
    }

    APPOINTMENT {
        BIGINT appointment_id PK "AUTO_INCREMENT"
        VARCHAR(30) appointment_number UK "NOT NULL"
        BIGINT patient_id FK "NOT NULL"
        BIGINT doctor_id FK "NOT NULL"
        BIGINT slot_id FK "NOT NULL"
        DATE appointment_date "NOT NULL"
        VARCHAR(255) reason_for_visit "NOT NULL"
        VARCHAR(20) status "NOT NULL (SCHEDULED, RESCHEDULED, COMPLETED, CANCELLED)"
    }

    DEPARTMENT ||--o{ DOCTOR : "has many (1 to 0..N)"
    DOCTOR ||--o{ AVAILABILITY_SLOT : "defines many (1 to 0..N)"
    PATIENT ||--o{ APPOINTMENT : "books many (1 to 0..N)"
    DOCTOR ||--o{ APPOINTMENT : "assigned to many (1 to 0..N)"
    AVAILABILITY_SLOT ||--o{ APPOINTMENT : "referenced by (1 to 0..N history, max 1 active)"
```

## Relationship Cardinality & Optionality Notes
1. **`DEPARTMENT` (1) → `DOCTOR` (0..N)** — Mandatory on the child side (`doctor.department_id NOT NULL`); optional on the parent side (a new department may initially have 0 doctors).
2. **`DOCTOR` (1) → `AVAILABILITY_SLOT` (0..N)** — Mandatory on the child side (`slot.doctor_id NOT NULL`); a doctor may have 0 or many time slots. Overlapping slots for the same doctor on the same date are rejected.
3. **`PATIENT` (1) → `APPOINTMENT` (0..N)** — Mandatory on the child side (`appointment.patient_id NOT NULL`); a newly registered patient may have 0 appointments (`email` on `PATIENT` is optional/nullable).
4. **`DOCTOR` (1) → `APPOINTMENT` (0..N)** — Mandatory on the child side (`appointment.doctor_id NOT NULL`).
5. **`AVAILABILITY_SLOT` (1) → `APPOINTMENT` (0..N historical, at most 1 active)** — Mandatory on `appointment.slot_id`. Only one active appointment (`SCHEDULED` or `RESCHEDULED`) can hold a slot at any time. Cancelled appointments remain for audit history while releasing the slot back to `AVAILABLE`.
