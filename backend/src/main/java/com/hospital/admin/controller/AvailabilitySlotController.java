package com.hospital.admin.controller;

import com.hospital.admin.dto.AvailabilitySlotRequest;
import com.hospital.admin.dto.AvailabilitySlotResponse;
import com.hospital.admin.model.SlotStatus;
import com.hospital.admin.service.AvailabilitySlotService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/availability-slots")
public class AvailabilitySlotController {

    private final AvailabilitySlotService slotService;

    public AvailabilitySlotController(AvailabilitySlotService slotService) {
        this.slotService = slotService;
    }

    @GetMapping
    public ResponseEntity<List<AvailabilitySlotResponse>> getAll(
            @RequestParam(required = false) Long doctorId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate slotDate,
            @RequestParam(required = false) SlotStatus slotStatus) {
        return ResponseEntity.ok(slotService.getAll(doctorId, slotDate, slotStatus));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AvailabilitySlotResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(slotService.getById(id));
    }

    @PostMapping
    public ResponseEntity<AvailabilitySlotResponse> create(@Valid @RequestBody AvailabilitySlotRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(slotService.create(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<AvailabilitySlotResponse> update(@PathVariable Long id,
                                                             @Valid @RequestBody AvailabilitySlotRequest request) {
        return ResponseEntity.ok(slotService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        slotService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
