package com.taskflowlite.dto;

import java.time.Instant;

public class CommentResponse {

    private final Long id;
    private final Long taskId;
    private final Long authorId;
    private final String authorName;
    private final String content;
    private final Instant createdAt;
    private final Instant updatedAt;

    public CommentResponse(
            Long id,
            Long taskId,
            Long authorId,
            String authorName,
            String content,
            Instant createdAt,
            Instant updatedAt) {
        this.id = id;
        this.taskId = taskId;
        this.authorId = authorId;
        this.authorName = authorName;
        this.content = content;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public Long getId() { return id; }
    public Long getTaskId() { return taskId; }
    public Long getAuthorId() { return authorId; }
    public String getAuthorName() { return authorName; }
    public String getContent() { return content; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
