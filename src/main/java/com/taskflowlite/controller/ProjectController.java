package com.taskflowlite.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.taskflowlite.dto.CreateProjectRequest;
import com.taskflowlite.dto.ProjectResponse;
import com.taskflowlite.security.AppUserDetails;
import com.taskflowlite.service.ProjectService;
import com.taskflowlite.dto.AddProjectMemberRequest;
import com.taskflowlite.dto.ProjectMemberResponse;
import com.taskflowlite.service.ProjectMemberService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectService projectService;
    private final ProjectMemberService projectMemberService;

    public ProjectController(
            ProjectService projectService,
            ProjectMemberService projectMemberService) {
        this.projectService = projectService;
        this.projectMemberService = projectMemberService;
    }

    @PostMapping
    public ResponseEntity<ProjectResponse> create(
            @Valid @RequestBody CreateProjectRequest request,
            @AuthenticationPrincipal AppUserDetails principal) {
        ProjectResponse response = projectService.create(request, principal.getUserId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public Page<ProjectResponse> list(
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable,
            @AuthenticationPrincipal AppUserDetails principal) {
        return projectService.listAccessibleProjects(
                principal.getUserId(),
                pageable);
    }

    @GetMapping("/{projectId}")
    public ProjectResponse get(
            @PathVariable Long projectId,
            @AuthenticationPrincipal AppUserDetails principal) {
        return projectService.getOwnedProject(projectId, principal.getUserId());
    }

    @PutMapping("/{projectId}")
    public ProjectResponse update(
            @PathVariable Long projectId,
            @Valid @RequestBody CreateProjectRequest request,
            @AuthenticationPrincipal AppUserDetails principal) {
        return projectService.update(projectId, request, principal.getUserId());
    }

    @DeleteMapping("/{projectId}")
    public ResponseEntity<Void> delete(
            @PathVariable Long projectId,
            @AuthenticationPrincipal AppUserDetails principal) {
        projectService.delete(projectId, principal.getUserId());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{projectId}/members")
    public ResponseEntity<ProjectMemberResponse> addMember(
            @PathVariable Long projectId,
            @Valid @RequestBody AddProjectMemberRequest request,
            @AuthenticationPrincipal AppUserDetails principal) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                projectMemberService.addMember(
                        projectId,
                        request.getUserId(),
                        principal.getUserId()));
    }

    @GetMapping("/{projectId}/members")
    public List<ProjectMemberResponse> listMembers(
            @PathVariable Long projectId,
            @AuthenticationPrincipal AppUserDetails principal) {
        return projectMemberService.listMembers(
                projectId,
                principal.getUserId());
    }

    @DeleteMapping("/{projectId}/members/{userId}")
    public ResponseEntity<Void> removeMember(
            @PathVariable Long projectId,
            @PathVariable Long userId,
            @AuthenticationPrincipal AppUserDetails principal) {
        projectMemberService.removeMember(
                projectId,
                userId,
                principal.getUserId());
        return ResponseEntity.noContent().build();
    }
}
