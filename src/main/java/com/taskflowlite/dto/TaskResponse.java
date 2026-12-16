package com.taskflowlite.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.taskflowlite.entity.TaskPriority;
import com.taskflowlite.entity.TaskStatus;

public class TaskResponse {

    private final Long id;
    private final String title;
    private final String description;
    private final Long projectId;
    private final Long assignedUserId;
    private final String assignedUserName;
    private final Long creatorId;
    private final String creatorName;
    private final TaskStatus status;
    private final TaskPriority priority;
    private final LocalDate dueDate;
    private final Instant createdAt;
    private final Instant updatedAt;

    public TaskResponse(
            Long id,
            String title,
            String description,
            Long projectId,
            Long assignedUserId,
            String assignedUserName,
            Long creatorId,
            String creatorName,
            TaskStatus status,
            TaskPriority priority,
            LocalDate dueDate,
            Instant createdAt,
            Instant updatedAt) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.projectId = projectId;
        this.assignedUserId = assignedUserId;
        this.assignedUserName = assignedUserName;
        this.creatorId = creatorId;
        this.creatorName = creatorName;
        this.status = status;
        this.priority = priority;
        this.dueDate = dueDate;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public Long getProjectId() { return projectId; }
    public Long getAssignedUserId() { return assignedUserId; }
    public String getAssignedUserName() { return assignedUserName; }
    public Long getCreatorId() { return creatorId; }
    public String getCreatorName() { return creatorName; }
    public TaskStatus getStatus() { return status; }
    public TaskPriority getPriority() { return priority; }
    public LocalDate getDueDate() { return dueDate; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
