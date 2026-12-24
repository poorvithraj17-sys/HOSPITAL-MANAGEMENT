package com.hospital.admin.config;

import com.hospital.admin.model.*;
import com.hospital.admin.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;

/**
 * Seeds initial administrative demo records only when the database is empty.
 */
@Component
@Profile("!test")
public class SampleDataInitializer implements CommandLineRunner {

    private final DepartmentRepository departmentRepository;
    private final DoctorRepository doctorRepository;
    private final PatientRepository patientRepository;
    private final AvailabilitySlotRepository slotRepository;
    private final AppointmentRepository appointmentRepository;

    public SampleDataInitializer(DepartmentRepository departmentRepository,
                                 DoctorRepository doctorRepository,
                                 PatientRepository patientRepository,
                                 AvailabilitySlotRepository slotRepository,
                                 AppointmentRepository appointmentRepository) {
        this.departmentRepository = departmentRepository;
        this.doctorRepository = doctorRepository;
        this.patientRepository = patientRepository;
        this.slotRepository = slotRepository;
        this.appointmentRepository = appointmentRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (departmentRepository.count() > 0) {
            return;
        }

        Department genMed = departmentRepository.save(new Department("General Medicine", "GEN-MED", "Block A, Ground Floor", true));
        Department ortho = departmentRepository.save(new Department("Orthopedics", "ORTHO", "Block B, 1st Floor", true));
        Department pediatrics = departmentRepository.save(new Department("Pediatrics", "PEDIA", "Block A, 2nd Floor", true));
        Department ent = departmentRepository.save(new Department("ENT Outpatient", "ENT", "Block C, 1st Floor", true));

        Doctor d1 = saveDoctor("DOC-101", "Dr. Ananya Rao", "MBBS, MD (General Medicine)", "+91-9845011223", "ananya.rao@clinicadmin.local", genMed);
        Doctor d2 = saveDoctor("DOC-102", "Dr. Rajesh Kulkarni", "MBBS, MS (Orthopedics)", "+91-9845022334", "rajesh.k@clinicadmin.local", ortho);
        Doctor d3 = saveDoctor("DOC-103", "Dr. Meera Iyer", "MBBS, DCH (Pediatrics)", "+91-9845033445", "meera.iyer@clinicadmin.local", pediatrics);
        Doctor d4 = saveDoctor("DOC-104", "Dr. Vikram Nair", "MBBS, MS (ENT)", "+91-9845044556", "vikram.nair@clinicadmin.local", ent);

        Patient p1 = savePatient("PAT-1001", "Aarav Sharma", LocalDate.of(1992, 5, 14), "Male", "+91-9900112201", "aarav.sharma@example.com", "12 MG Road, Indiranagar, Bengaluru");
        Patient p2 = savePatient("PAT-1002", "Priya Menon", LocalDate.of(1988, 11, 22), "Female", "+91-9900112202", "priya.menon@example.com", "45 Park Street, Koramangala, Bengaluru");
        Patient p3 = savePatient("PAT-1003", "Karthik Verma", LocalDate.of(2016, 3, 9), "Male", "+91-9900112203", "parent.verma@example.com", "88 Lake View Ave, HSR Layout, Bengaluru");
        Patient p4 = savePatient("PAT-1004", "Sneha Deshmukh", LocalDate.of(1979, 8, 30), "Female", "+91-9900112204", "sneha.d@example.com", "19 Residency Road, Bengaluru");

        LocalDate today = LocalDate.now();
        LocalDate tomorrow = today.plusDays(1);

        AvailabilitySlot s1 = saveSlot(d1, today, LocalTime.of(9, 0), LocalTime.of(9, 30), SlotStatus.BOOKED);
        saveSlot(d1, today, LocalTime.of(9, 30), LocalTime.of(10, 0), SlotStatus.AVAILABLE);
        saveSlot(d1, today, LocalTime.of(10, 0), LocalTime.of(10, 30), SlotStatus.AVAILABLE);
        saveSlot(d1, today, LocalTime.of(11, 0), LocalTime.of(11, 30), SlotStatus.AVAILABLE);
        AvailabilitySlot s2 = saveSlot(d2, today, LocalTime.of(10, 30), LocalTime.of(11, 0), SlotStatus.BOOKED);
        saveSlot(d2, today, LocalTime.of(11, 0), LocalTime.of(11, 30), SlotStatus.AVAILABLE);
        saveSlot(d2, today, LocalTime.of(11, 30), LocalTime.of(12, 0), SlotStatus.AVAILABLE);
        AvailabilitySlot s3 = saveSlot(d3, today, LocalTime.of(11, 30), LocalTime.of(12, 0), SlotStatus.BOOKED);
        saveSlot(d3, today, LocalTime.of(9, 30), LocalTime.of(10, 0), SlotStatus.AVAILABLE);
        saveSlot(d3, today, LocalTime.of(10, 0), LocalTime.of(10, 30), SlotStatus.AVAILABLE);
        saveSlot(d4, today, LocalTime.of(14, 0), LocalTime.of(14, 30), SlotStatus.BLOCKED);
        saveSlot(d4, today, LocalTime.of(10, 0), LocalTime.of(10, 30), SlotStatus.AVAILABLE);
        saveSlot(d4, tomorrow, LocalTime.of(9, 0), LocalTime.of(9, 30), SlotStatus.AVAILABLE);
        saveSlot(d1, tomorrow, LocalTime.of(9, 30), LocalTime.of(10, 0), SlotStatus.AVAILABLE);
        saveSlot(d2, tomorrow, LocalTime.of(9, 30), LocalTime.of(10, 0), SlotStatus.AVAILABLE);
        saveSlot(d3, tomorrow, LocalTime.of(10, 0), LocalTime.of(10, 30), SlotStatus.AVAILABLE);

        saveAppointment("APT-TODAY-1001", p1, d1, s1, "General outpatient check-in", AppointmentStatus.SCHEDULED);
        saveAppointment("APT-TODAY-1002", p2, d2, s2, "Follow-up visit scheduling", AppointmentStatus.SCHEDULED);
        saveAppointment("APT-TODAY-1003", p3, d3, s3, "Routine outpatient registration visit", AppointmentStatus.RESCHEDULED);
        p4.getFullName(); // keep p4 registered with 0 appointments for clean delete test if desired
    }

    private Doctor saveDoctor(String code, String name, String qualification, String phone, String email, Department dept) {
        Doctor doctor = new Doctor();
        doctor.setDoctorCode(code);
        doctor.setFullName(name);
        doctor.setQualification(qualification);
        doctor.setPhone(phone);
        doctor.setEmail(email);
        doctor.setDepartment(dept);
        doctor.setActive(true);
        return doctorRepository.save(doctor);
    }

    private Patient savePatient(String code, String name, LocalDate dob, String gender, String phone, String email, String address) {
        Patient patient = new Patient();
        patient.setPatientCode(code);
        patient.setFullName(name);
        patient.setDateOfBirth(dob);
        patient.setGender(gender);
        patient.setPhone(phone);
        patient.setEmail(email);
        patient.setAddress(address);
        patient.setActive(true);
        return patientRepository.save(patient);
    }

    private AvailabilitySlot saveSlot(Doctor doctor, LocalDate date, LocalTime start, LocalTime end, SlotStatus status) {
        AvailabilitySlot slot = new AvailabilitySlot();
        slot.setDoctor(doctor);
        slot.setSlotDate(date);
        slot.setStartTime(start);
        slot.setEndTime(end);
        slot.setSlotStatus(status);
        return slotRepository.save(slot);
    }

    private void saveAppointment(String number, Patient patient, Doctor doctor, AvailabilitySlot slot, String reason, AppointmentStatus status) {
        Appointment appt = new Appointment();
        appt.setAppointmentNumber(number);
        appt.setPatient(patient);
        appt.setDoctor(doctor);
        appt.setSlot(slot);
        appt.setAppointmentDate(slot.getSlotDate());
        appt.setReasonForVisit(reason);
        appt.setStatus(status);
        appointmentRepository.save(appt);
    }
}
