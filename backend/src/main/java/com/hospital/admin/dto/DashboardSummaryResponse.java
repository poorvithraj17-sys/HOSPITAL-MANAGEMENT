package com.hospital.admin.dto;

import java.time.LocalDate;
import java.util.List;

public class DashboardSummaryResponse {
    private LocalDate date;
    private long totalDepartments;
    private long activeDepartments;
    private long totalDoctors;
    private long activeDoctors;
    private long totalPatients;
    private long activePatients;
    private long todayAppointmentsTotal;
    private long todayScheduledCount;
    private long todayRescheduledCount;
    private long todayCompletedCount;
    private long todayCancelledCount;
    private long todayTotalSlots;
    private long todayAvailableSlots;
    private long todayBookedSlots;
    private long todayBlockedSlots;
    private double todaySlotUtilizationPercent;
    private List<AppointmentResponse> todayAppointments;

    public LocalDate getDate() {
        return date;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public long getTotalDepartments() {
        return totalDepartments;
    }

    public void setTotalDepartments(long totalDepartments) {
        this.totalDepartments = totalDepartments;
    }

    public long getActiveDepartments() {
        return activeDepartments;
    }

    public void setActiveDepartments(long activeDepartments) {
        this.activeDepartments = activeDepartments;
    }

    public long getTotalDoctors() {
        return totalDoctors;
    }

    public void setTotalDoctors(long totalDoctors) {
        this.totalDoctors = totalDoctors;
    }

    public long getActiveDoctors() {
        return activeDoctors;
    }

    public void setActiveDoctors(long activeDoctors) {
        this.activeDoctors = activeDoctors;
    }

    public long getTotalPatients() {
        return totalPatients;
    }

    public void setTotalPatients(long totalPatients) {
        this.totalPatients = totalPatients;
    }

    public long getActivePatients() {
        return activePatients;
    }

    public void setActivePatients(long activePatients) {
        this.activePatients = activePatients;
    }

    public long getTodayAppointmentsTotal() {
        return todayAppointmentsTotal;
    }

    public void setTodayAppointmentsTotal(long todayAppointmentsTotal) {
        this.todayAppointmentsTotal = todayAppointmentsTotal;
    }

    public long getTodayScheduledCount() {
        return todayScheduledCount;
    }

    public void setTodayScheduledCount(long todayScheduledCount) {
        this.todayScheduledCount = todayScheduledCount;
    }

    public long getTodayRescheduledCount() {
        return todayRescheduledCount;
    }

    public void setTodayRescheduledCount(long todayRescheduledCount) {
        this.todayRescheduledCount = todayRescheduledCount;
    }

    public long getTodayCompletedCount() {
        return todayCompletedCount;
    }

    public void setTodayCompletedCount(long todayCompletedCount) {
        this.todayCompletedCount = todayCompletedCount;
    }

    public long getTodayCancelledCount() {
        return todayCancelledCount;
    }

    public void setTodayCancelledCount(long todayCancelledCount) {
        this.todayCancelledCount = todayCancelledCount;
    }

    public long getTodayTotalSlots() {
        return todayTotalSlots;
    }

    public void setTodayTotalSlots(long todayTotalSlots) {
        this.todayTotalSlots = todayTotalSlots;
    }

    public long getTodayAvailableSlots() {
        return todayAvailableSlots;
    }

    public void setTodayAvailableSlots(long todayAvailableSlots) {
        this.todayAvailableSlots = todayAvailableSlots;
    }

    public long getTodayBookedSlots() {
        return todayBookedSlots;
    }

    public void setTodayBookedSlots(long todayBookedSlots) {
        this.todayBookedSlots = todayBookedSlots;
    }

    public long getTodayBlockedSlots() {
        return todayBlockedSlots;
    }

    public void setTodayBlockedSlots(long todayBlockedSlots) {
        this.todayBlockedSlots = todayBlockedSlots;
    }

    public double getTodaySlotUtilizationPercent() {
        return todaySlotUtilizationPercent;
    }

    public void setTodaySlotUtilizationPercent(double todaySlotUtilizationPercent) {
        this.todaySlotUtilizationPercent = todaySlotUtilizationPercent;
    }

    public List<AppointmentResponse> getTodayAppointments() {
        return todayAppointments;
    }

    public void setTodayAppointments(List<AppointmentResponse> todayAppointments) {
        this.todayAppointments = todayAppointments;
    }
}
