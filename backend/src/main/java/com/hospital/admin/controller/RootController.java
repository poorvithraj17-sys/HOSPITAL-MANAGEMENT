package com.hospital.admin.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
public class RootController {

    @GetMapping("/")
    public ResponseEntity<Map<String, Object>> apiInfo() {
        Map<String, Object> info = new LinkedHashMap<>();
        info.put("application", "Hospital Appointment and Patient Administration System");
        info.put("status", "RUNNING");
        info.put("angularUiUrl", "http://localhost:4200");
        info.put("apiEndpoints", List.of(
                "/api/dashboard",
                "/api/departments",
                "/api/doctors",
                "/api/patients",
                "/api/availability-slots",
                "/api/appointments"
        ));
        return ResponseEntity.ok(info);
    }
}
