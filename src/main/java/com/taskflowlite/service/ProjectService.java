package com.taskflowlite.service;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.taskflowlite.dto.CreateProjectRequest;
import com.taskflowlite.dto.ProjectResponse;
import com.taskflowlite.entity.Project;
import com.taskflowlite.entity.User;
import com.taskflowlite.exception.ForbiddenException;
import com.taskflowlite.exception.ResourceNotFoundException;
import com.taskflowlite.repository.ProjectRepository;
import com.taskflowlite.repository.ProjectMemberRepository;
import com.taskflowlite.repository.UserRepository;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final ProjectMemberRepository projectMemberRepository;

    public ProjectService(
            ProjectRepository projectRepository,
            UserRepository userRepository,
            ProjectMemberRepository projectMemberRepository) {
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
        this.projectMemberRepository = projectMemberRepository;
    }

    @Transactional
    public ProjectResponse create(CreateProjectRequest request, Long ownerId) {
        User owner = findUser(ownerId);
        Project project = new Project(
                request.getName().trim(),
                request.getDescription(),
                owner);
        return toResponse(projectRepository.saveAndFlush(project));
    }

    @Transactional(readOnly = true)
    public Page<ProjectResponse> listAccessibleProjects(Long ownerId, Pageable pageable) {
        User owner = findUser(ownerId);
        return projectRepository.findAccessibleProjects(owner, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> listOwnedProjects(Long ownerId) {
        return listAccessibleProjects(ownerId, Pageable.unpaged())
                .getContent();
    }

    @Transactional(readOnly = true)
    public ProjectResponse getOwnedProject(Long projectId, Long ownerId) {
        Project project = findProject(projectId);
        requireOwnerOrMember(project, ownerId);
        return toResponse(project);
    }

    @Transactional
    public ProjectResponse update(
            Long projectId,
            CreateProjectRequest request,
            Long ownerId) {
        Project project = findProject(projectId);
        requireOwner(project, ownerId);
        project.setName(request.getName().trim());
        project.setDescription(request.getDescription());
        return toResponse(projectRepository.saveAndFlush(project));
    }

    @Transactional
    public void delete(Long projectId, Long ownerId) {
        Project project = findProject(projectId);
        requireOwner(project, ownerId);
        projectRepository.delete(project);
    }

    private User findUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private Project findProject(Long projectId) {
        return projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
    }

    private void requireOwner(Project project, Long userId) {
        if (!project.getOwner().getId().equals(userId)) {
            throw new ForbiddenException("Only the project owner can perform this action");
        }
    }

    private void requireOwnerOrMember(Project project, Long userId) {
        if (project.getOwner().getId().equals(userId)) {
            return;
        }
        User requester = findUser(userId);
        if (!projectMemberRepository.existsByProjectAndUser(project, requester)) {
            throw new ForbiddenException("Project membership is required");
        }
    }

    private ProjectResponse toResponse(Project project) {
        return new ProjectResponse(
                project.getId(),
                project.getName(),
                project.getDescription(),
                project.getOwner().getId(),
                project.getOwner().getName(),
                project.getCreatedAt(),
                project.getUpdatedAt());
    }
}
