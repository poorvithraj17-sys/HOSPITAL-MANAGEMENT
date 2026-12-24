-- Hospital Appointment and Patient Administration System
-- MySQL 8 InnoDB Schema Script (5 persistent entities)

CREATE DATABASE IF NOT EXISTS hospital_admin_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE hospital_admin_db;

-- 1. Department
CREATE TABLE IF NOT EXISTS departments (
    department_id   BIGINT       NOT NULL AUTO_INCREMENT,
    department_name VARCHAR(100) NOT NULL,
    department_code VARCHAR(20)  NOT NULL,
    location        VARCHAR(120) NOT NULL,
    active          BOOLEAN      NOT NULL DEFAULT TRUE,
    PRIMARY KEY (department_id),
    CONSTRAINT uk_departments_code UNIQUE (department_code),
    CONSTRAINT uk_departments_name UNIQUE (department_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Doctor (Many Doctors -> One Department)
CREATE TABLE IF NOT EXISTS doctors (
    doctor_id     BIGINT       NOT NULL AUTO_INCREMENT,
    doctor_code   VARCHAR(20)  NOT NULL,
    full_name     VARCHAR(120) NOT NULL,
    qualification VARCHAR(120) NOT NULL,
    phone         VARCHAR(20)  NOT NULL,
    email         VARCHAR(120) NOT NULL,
    department_id BIGINT       NOT NULL,
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    PRIMARY KEY (doctor_id),
    CONSTRAINT uk_doctors_code  UNIQUE (doctor_code),
    CONSTRAINT uk_doctors_email UNIQUE (email),
    CONSTRAINT fk_doctors_department FOREIGN KEY (department_id)
        REFERENCES departments (department_id)
        ON UPDATE RESTRICT
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Patient
CREATE TABLE IF NOT EXISTS patients (
    patient_id    BIGINT       NOT NULL AUTO_INCREMENT,
    patient_code  VARCHAR(20)  NOT NULL,
    full_name     VARCHAR(120) NOT NULL,
    date_of_birth DATE         NOT NULL,
    gender        VARCHAR(20)  NOT NULL,
    phone         VARCHAR(20)  NOT NULL,
    email         VARCHAR(120) NULL,
    address       VARCHAR(255) NOT NULL,
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    PRIMARY KEY (patient_id),
    CONSTRAINT uk_patients_code  UNIQUE (patient_code),
    CONSTRAINT uk_patients_phone UNIQUE (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. AvailabilitySlot (Many Slots -> One Doctor)
CREATE TABLE IF NOT EXISTS availability_slots (
    slot_id     BIGINT      NOT NULL AUTO_INCREMENT,
    doctor_id   BIGINT      NOT NULL,
    slot_date   DATE        NOT NULL,
    start_time  TIME        NOT NULL,
    end_time    TIME        NOT NULL,
    slot_status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
    PRIMARY KEY (slot_id),
    CONSTRAINT uk_slot_doctor_date_time UNIQUE (doctor_id, slot_date, start_time, end_time),
    CONSTRAINT fk_slots_doctor FOREIGN KEY (doctor_id)
        REFERENCES doctors (doctor_id)
        ON UPDATE RESTRICT
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Appointment (Links Patient, Doctor, AvailabilitySlot)
CREATE TABLE IF NOT EXISTS appointments (
    appointment_id     BIGINT       NOT NULL AUTO_INCREMENT,
    appointment_number VARCHAR(30)  NOT NULL,
    patient_id         BIGINT       NOT NULL,
    doctor_id          BIGINT       NOT NULL,
    slot_id            BIGINT       NOT NULL,
    appointment_date   DATE         NOT NULL,
    reason_for_visit   VARCHAR(255) NOT NULL,
    status             VARCHAR(20)  NOT NULL DEFAULT 'SCHEDULED',
    PRIMARY KEY (appointment_id),
    CONSTRAINT uk_appointments_number UNIQUE (appointment_number),
    CONSTRAINT fk_appointments_patient FOREIGN KEY (patient_id)
        REFERENCES patients (patient_id)
        ON UPDATE RESTRICT
        ON DELETE RESTRICT,
    CONSTRAINT fk_appointments_doctor FOREIGN KEY (doctor_id)
        REFERENCES doctors (doctor_id)
        ON UPDATE RESTRICT
        ON DELETE RESTRICT,
    CONSTRAINT fk_appointments_slot FOREIGN KEY (slot_id)
        REFERENCES availability_slots (slot_id)
        ON UPDATE RESTRICT
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_appointments_date_doctor ON appointments (appointment_date, doctor_id);
CREATE INDEX idx_slots_doctor_date ON availability_slots (doctor_id, slot_date);
