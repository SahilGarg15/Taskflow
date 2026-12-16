package com.taskflowlite.dto;

import java.time.Instant;

public class ProjectResponse {

    private final Long id;
    private final String name;
    private final String description;
    private final Long ownerId;
    private final String ownerName;
    private final Instant createdAt;
    private final Instant updatedAt;

    public ProjectResponse(
            Long id,
            String name,
            String description,
            Long ownerId,
            String ownerName,
            Instant createdAt,
            Instant updatedAt) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.ownerId = ownerId;
        this.ownerName = ownerName;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public Long getOwnerId() {
        return ownerId;
    }

    public String getOwnerName() {
        return ownerName;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
