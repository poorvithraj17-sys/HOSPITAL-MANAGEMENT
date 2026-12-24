package com.hospital.admin.repository;

import com.hospital.admin.model.Appointment;
import com.hospital.admin.model.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    boolean existsByAppointmentNumberIgnoreCase(String appointmentNumber);

    boolean existsBySlotSlotIdAndStatusIn(Long slotId, Collection<AppointmentStatus> statuses);

    boolean existsBySlotSlotId(Long slotId);

    long countByDoctorDoctorId(Long doctorId);

    long countByPatientPatientId(Long patientId);

    @Query("""
           SELECT a FROM Appointment a
           JOIN FETCH a.patient p
           JOIN FETCH a.doctor d
           JOIN FETCH d.department
           JOIN FETCH a.slot s
           WHERE a.appointmentId = :appointmentId
           """)
    Optional<Appointment> findDetailedById(@Param("appointmentId") Long appointmentId);

    @Query("""
           SELECT a FROM Appointment a
           JOIN FETCH a.patient p
           JOIN FETCH a.doctor d
           JOIN FETCH d.department
           JOIN FETCH a.slot s
           WHERE (:appointmentDate IS NULL OR a.appointmentDate = :appointmentDate)
             AND (:doctorId IS NULL OR d.doctorId = :doctorId)
             AND (:patientId IS NULL OR p.patientId = :patientId)
             AND (:status IS NULL OR a.status = :status)
             AND (:search IS NULL OR LOWER(a.appointmentNumber) LIKE LOWER(CONCAT('%', :search, '%'))
                  OR LOWER(p.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
                  OR LOWER(d.fullName) LIKE LOWER(CONCAT('%', :search, '%')))
           ORDER BY a.appointmentDate DESC, s.startTime ASC
           """)
    List<Appointment> searchAppointments(@Param("appointmentDate") LocalDate appointmentDate,
                                         @Param("doctorId") Long doctorId,
                                         @Param("patientId") Long patientId,
                                         @Param("status") AppointmentStatus status,
                                         @Param("search") String search);

    @Query("""
           SELECT a FROM Appointment a
           JOIN FETCH a.patient p
           JOIN FETCH a.doctor d
           JOIN FETCH d.department
           JOIN FETCH a.slot s
           WHERE a.appointmentDate = :date
           ORDER BY d.fullName ASC, s.startTime ASC
           """)
    List<Appointment> findDailySchedule(@Param("date") LocalDate date);
}
