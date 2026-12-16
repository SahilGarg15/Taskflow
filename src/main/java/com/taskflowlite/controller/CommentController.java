package com.taskflowlite.controller;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.taskflowlite.dto.CommentResponse;
import com.taskflowlite.dto.CreateCommentRequest;
import com.taskflowlite.security.AppUserDetails;
import com.taskflowlite.service.CommentService;

import jakarta.validation.Valid;

@RestController
public class CommentController {

    private final CommentService commentService;

    public CommentController(CommentService commentService) {
        this.commentService = commentService;
    }

    @PostMapping("/api/tasks/{taskId}/comments")
    public ResponseEntity<CommentResponse> create(
            @PathVariable Long taskId,
            @Valid @RequestBody CreateCommentRequest request,
            @AuthenticationPrincipal AppUserDetails principal) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                commentService.create(taskId, request, principal.getUserId()));
    }

    @GetMapping("/api/tasks/{taskId}/comments")
    public Page<CommentResponse> list(
            @PathVariable Long taskId,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable,
            @AuthenticationPrincipal AppUserDetails principal) {
        return commentService.list(taskId, principal.getUserId(), pageable);
    }

    @DeleteMapping("/api/comments/{commentId}")
    public ResponseEntity<Void> delete(
            @PathVariable Long commentId,
            @AuthenticationPrincipal AppUserDetails principal) {
        commentService.delete(commentId, principal.getUserId());
        return ResponseEntity.noContent().build();
    }
}
