package com.hospital.admin;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class HospitalAdminIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void endToEndBookingRescheduleCancelDoubleBookingAndDeactivationRules() throws Exception {
        // 1. Create Department
        String deptJson = """
                {
                  "departmentName": "Cardiology Admin",
                  "departmentCode": "CARD-01",
                  "location": "Block D, Floor 3",
                  "active": true
                }
                """;
        MvcResult deptRes = mockMvc.perform(post("/api/departments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(deptJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.departmentCode").value("CARD-01"))
                .andReturn();
        long deptId = objectMapper.readTree(deptRes.getResponse().getContentAsString()).get("departmentId").asLong();

        // 2. Create Doctor
        String doctorJson = """
                {
                  "doctorCode": "DOC-901",
                  "fullName": "Dr. Suresh Menon",
                  "qualification": "MBBS, DM",
                  "phone": "+91-9876500001",
                  "email": "suresh.menon@test.local",
                  "departmentId": %d,
                  "active": true
                }
                """.formatted(deptId);
        MvcResult docRes = mockMvc.perform(post("/api/doctors")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(doctorJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.doctorCode").value("DOC-901"))
                .andReturn();
        long doctorId = objectMapper.readTree(docRes.getResponse().getContentAsString()).get("doctorId").asLong();

        // 3. Create Patient
        String patientJson = """
                {
                  "patientCode": "PAT-9001",
                  "fullName": "Rohan Kapoor",
                  "dateOfBirth": "1990-04-10",
                  "gender": "Male",
                  "phone": "+91-9988776655",
                  "email": "rohan.kapoor@test.local",
                  "address": "101 Brigade Road, Bengaluru",
                  "active": true
                }
                """;
        MvcResult patRes = mockMvc.perform(post("/api/patients")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(patientJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.patientCode").value("PAT-9001"))
                .andReturn();
        long patientId = objectMapper.readTree(patRes.getResponse().getContentAsString()).get("patientId").asLong();

        // 4. Create Two Availability Slots & Reject Overlapping Slot
        LocalDate slotDate = LocalDate.now().plusDays(2);
        String slot1Json = """
                {
                  "doctorId": %d,
                  "slotDate": "%s",
                  "startTime": "09:00:00",
                  "endTime": "09:30:00",
                  "slotStatus": "AVAILABLE"
                }
                """.formatted(doctorId, slotDate);
        MvcResult slot1Res = mockMvc.perform(post("/api/availability-slots")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(slot1Json))
                .andExpect(status().isCreated())
                .andReturn();
        long slot1Id = objectMapper.readTree(slot1Res.getResponse().getContentAsString()).get("slotId").asLong();

        String overlappingSlotJson = """
                {
                  "doctorId": %d,
                  "slotDate": "%s",
                  "startTime": "09:15:00",
                  "endTime": "09:45:00",
                  "slotStatus": "AVAILABLE"
                }
                """.formatted(doctorId, slotDate);
        mockMvc.perform(post("/api/availability-slots")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(overlappingSlotJson))
                .andExpect(status().isConflict());

        String slot2Json = """
                {
                  "doctorId": %d,
                  "slotDate": "%s",
                  "startTime": "10:00:00",
                  "endTime": "10:30:00",
                  "slotStatus": "AVAILABLE"
                }
                """.formatted(doctorId, slotDate);
        MvcResult slot2Res = mockMvc.perform(post("/api/availability-slots")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(slot2Json))
                .andExpect(status().isCreated())
                .andReturn();
        long slot2Id = objectMapper.readTree(slot2Res.getResponse().getContentAsString()).get("slotId").asLong();

        // 5. Book Appointment on Slot 1
        String bookJson = """
                {
                  "patientId": %d,
                  "doctorId": %d,
                  "slotId": %d,
                  "reasonForVisit": "Routine outpatient visit"
                }
                """.formatted(patientId, doctorId, slot1Id);
        MvcResult apptRes = mockMvc.perform(post("/api/appointments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bookJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("SCHEDULED"))
                .andReturn();
        JsonNode apptNode = objectMapper.readTree(apptRes.getResponse().getContentAsString());
        long appointmentId = apptNode.get("appointmentId").asLong();

        // Verify slot 1 is now BOOKED
        mockMvc.perform(get("/api/availability-slots/" + slot1Id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slotStatus").value("BOOKED"));

        // 6. Prevent double-booking on Slot 1
        mockMvc.perform(post("/api/appointments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bookJson))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message", containsString("not available")));

        // 7. Reschedule from Slot 1 to Slot 2 -> releases Slot 1 and reserves Slot 2
        String rescheduleJson = """
                {
                  "slotId": %d,
                  "doctorId": %d,
                  "reasonForVisit": "Rescheduled outpatient check-in"
                }
                """.formatted(slot2Id, doctorId);
        mockMvc.perform(patch("/api/appointments/" + appointmentId + "/reschedule")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(rescheduleJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESCHEDULED"))
                .andExpect(jsonPath("$.slotId").value(slot2Id));

        mockMvc.perform(get("/api/availability-slots/" + slot1Id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slotStatus").value("AVAILABLE"));

        mockMvc.perform(get("/api/availability-slots/" + slot2Id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slotStatus").value("BOOKED"));

        // 8. Cancel Appointment -> releases Slot 2
        mockMvc.perform(patch("/api/appointments/" + appointmentId + "/cancel"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        mockMvc.perform(get("/api/availability-slots/" + slot2Id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slotStatus").value("AVAILABLE"));

        // 9. Doctor and Patient with appointment history should be DEACTIVATED rather than hard deleted
        mockMvc.perform(delete("/api/doctors/" + doctorId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.action").value("DEACTIVATED"))
                .andExpect(jsonPath("$.doctor.active").value(false));

        mockMvc.perform(delete("/api/patients/" + patientId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.action").value("DEACTIVATED"))
                .andExpect(jsonPath("$.patient.active").value(false));

        // 10. Dashboard summary responds cleanly
        mockMvc.perform(get("/api/dashboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalDepartments").value(greaterThanOrEqualTo(1)));
    }

    @Test
    void validationErrorsReturn400WithFieldErrors() throws Exception {
        String invalidPatient = """
                {
                  "patientCode": "",
                  "fullName": "A",
                  "dateOfBirth": "2099-01-01",
                  "gender": "Invalid",
                  "phone": "123",
                  "email": "not-an-email",
                  "address": "12"
                }
                """;
        mockMvc.perform(post("/api/patients")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidPatient))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.patientCode").exists())
                .andExpect(jsonPath("$.fieldErrors.email").exists());
    }
}
