package com.taskflowlite.dto;

import java.time.Instant;

public class ProjectMemberResponse {

    private final Long userId;
    private final String name;
    private final String email;
    private final Instant joinedAt;

    public ProjectMemberResponse(
            Long userId,
            String name,
            String email,
            Instant joinedAt) {
        this.userId = userId;
        this.name = name;
        this.email = email;
        this.joinedAt = joinedAt;
    }

    public Long getUserId() {
        return userId;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public Instant getJoinedAt() {
        return joinedAt;
    }
}
