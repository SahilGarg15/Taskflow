package com.taskflowlite.controller;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.taskflowlite.dto.CreateTaskRequest;
import com.taskflowlite.dto.TaskResponse;
import com.taskflowlite.security.AppUserDetails;
import com.taskflowlite.service.TaskService;

import jakarta.validation.Valid;

@RestController
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping("/api/tasks")
    public Page<TaskResponse> listAccessible(
            @RequestParam(defaultValue = "false") boolean assignedToMe,
            @PageableDefault(size = 20, sort = "updatedAt", direction = Sort.Direction.DESC)
                    Pageable pageable,
            @AuthenticationPrincipal AppUserDetails principal) {
        return taskService.listAccessible(
                principal.getUserId(),
                assignedToMe,
                pageable);
    }

    @PostMapping("/api/projects/{projectId}/tasks")
    public ResponseEntity<TaskResponse> create(
            @PathVariable Long projectId,
            @Valid @RequestBody CreateTaskRequest request,
            @AuthenticationPrincipal AppUserDetails principal) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                taskService.create(projectId, request, principal.getUserId()));
    }

    @GetMapping("/api/projects/{projectId}/tasks")
    public Page<TaskResponse> list(
            @PathVariable Long projectId,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable,
            @AuthenticationPrincipal AppUserDetails principal) {
        return taskService.list(projectId, principal.getUserId(), pageable);
    }

    @GetMapping("/api/tasks/{taskId}")
    public TaskResponse get(
            @PathVariable Long taskId,
            @AuthenticationPrincipal AppUserDetails principal) {
        return taskService.get(taskId, principal.getUserId());
    }

    @PutMapping("/api/tasks/{taskId}")
    public TaskResponse update(
            @PathVariable Long taskId,
            @Valid @RequestBody CreateTaskRequest request,
            @AuthenticationPrincipal AppUserDetails principal) {
        return taskService.update(taskId, request, principal.getUserId());
    }

    @DeleteMapping("/api/tasks/{taskId}")
    public ResponseEntity<Void> delete(
            @PathVariable Long taskId,
            @AuthenticationPrincipal AppUserDetails principal) {
        taskService.delete(taskId, principal.getUserId());
        return ResponseEntity.noContent().build();
    }
}
