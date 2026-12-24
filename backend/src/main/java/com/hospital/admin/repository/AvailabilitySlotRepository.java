package com.hospital.admin.repository;

import com.hospital.admin.model.AvailabilitySlot;
import com.hospital.admin.model.SlotStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

public interface AvailabilitySlotRepository extends JpaRepository<AvailabilitySlot, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM AvailabilitySlot s JOIN FETCH s.doctor d JOIN FETCH d.department WHERE s.slotId = :slotId")
    Optional<AvailabilitySlot> findByIdForUpdate(@Param("slotId") Long slotId);

    @Query("""
           SELECT s FROM AvailabilitySlot s
           JOIN FETCH s.doctor d
           JOIN FETCH d.department
           WHERE (:doctorId IS NULL OR d.doctorId = :doctorId)
             AND (:slotDate IS NULL OR s.slotDate = :slotDate)
             AND (:slotStatus IS NULL OR s.slotStatus = :slotStatus)
           ORDER BY s.slotDate ASC, s.startTime ASC
           """)
    List<AvailabilitySlot> searchSlots(@Param("doctorId") Long doctorId,
                                       @Param("slotDate") LocalDate slotDate,
                                       @Param("slotStatus") SlotStatus slotStatus);

    @Query("""
           SELECT COUNT(s) > 0 FROM AvailabilitySlot s
           WHERE s.doctor.doctorId = :doctorId
             AND s.slotDate = :slotDate
             AND (:excludeSlotId IS NULL OR s.slotId <> :excludeSlotId)
             AND s.startTime < :endTime
             AND s.endTime > :startTime
           """)
    boolean existsOverlappingSlot(@Param("doctorId") Long doctorId,
                                  @Param("slotDate") LocalDate slotDate,
                                  @Param("startTime") LocalTime startTime,
                                  @Param("endTime") LocalTime endTime,
                                  @Param("excludeSlotId") Long excludeSlotId);

    long countByDoctorDoctorId(Long doctorId);

    long countBySlotDate(LocalDate slotDate);

    long countBySlotDateAndSlotStatus(LocalDate slotDate, SlotStatus slotStatus);
}
