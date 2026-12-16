package com.taskflowlite.dto;

import java.time.Instant;

public class UserResponse {

    private final Long id;
    private final String email;
    private final String name;
    private final Instant createdAt;

    public UserResponse(Long id, String email, String name, Instant createdAt) {
        this.id = id;
        this.email = email;
        this.name = name;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getName() {
        return name;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
