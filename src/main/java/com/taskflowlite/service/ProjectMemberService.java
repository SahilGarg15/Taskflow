package com.taskflowlite.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.taskflowlite.dto.ProjectMemberResponse;
import com.taskflowlite.entity.Project;
import com.taskflowlite.entity.ProjectMember;
import com.taskflowlite.entity.User;
import com.taskflowlite.exception.DuplicateResourceException;
import com.taskflowlite.exception.ForbiddenException;
import com.taskflowlite.exception.ResourceNotFoundException;
import com.taskflowlite.repository.ProjectMemberRepository;
import com.taskflowlite.repository.ProjectRepository;
import com.taskflowlite.repository.UserRepository;

@Service
public class ProjectMemberService {

    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final ProjectMemberRepository projectMemberRepository;

    public ProjectMemberService(
            ProjectRepository projectRepository,
            UserRepository userRepository,
            ProjectMemberRepository projectMemberRepository) {
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
        this.projectMemberRepository = projectMemberRepository;
    }

    @Transactional
    public ProjectMemberResponse addMember(
            Long projectId,
            Long memberUserId,
            Long ownerId) {
        Project project = findProject(projectId);
        requireOwner(project, ownerId);
        User member = findUser(memberUserId);

        if (project.getOwner().getId().equals(memberUserId)) {
            throw new DuplicateResourceException("The project owner is already a member");
        }
        if (projectMemberRepository.existsByProjectAndUser(project, member)) {
            throw new DuplicateResourceException("User is already a project member");
        }

        ProjectMember saved =
                projectMemberRepository.saveAndFlush(new ProjectMember(project, member));
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ProjectMemberResponse> listMembers(Long projectId, Long requesterId) {
        Project project = findProject(projectId);
        requireOwnerOrMember(project, requesterId);
        return projectMemberRepository.findByProjectOrderByJoinedAtAsc(project)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public void removeMember(Long projectId, Long memberUserId, Long ownerId) {
        Project project = findProject(projectId);
        requireOwner(project, ownerId);
        User member = findUser(memberUserId);

        ProjectMember membership = projectMemberRepository
                .findByProjectAndUser(project, member)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Project membership not found"));
        projectMemberRepository.delete(membership);
    }

    private Project findProject(Long projectId) {
        return projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
    }

    private User findUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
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

    private ProjectMemberResponse toResponse(ProjectMember member) {
        return new ProjectMemberResponse(
                member.getUser().getId(),
                member.getUser().getName(),
                member.getUser().getEmail(),
                member.getJoinedAt());
    }
}
