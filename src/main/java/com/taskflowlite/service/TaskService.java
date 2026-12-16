package com.taskflowlite.service;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.taskflowlite.dto.CreateTaskRequest;
import com.taskflowlite.dto.TaskResponse;
import com.taskflowlite.entity.Project;
import com.taskflowlite.entity.Task;
import com.taskflowlite.entity.User;
import com.taskflowlite.exception.ForbiddenException;
import com.taskflowlite.exception.InvalidTaskDueDateException;
import com.taskflowlite.exception.ResourceNotFoundException;
import com.taskflowlite.repository.ProjectMemberRepository;
import com.taskflowlite.repository.ProjectRepository;
import com.taskflowlite.repository.TaskRepository;
import com.taskflowlite.repository.UserRepository;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final ProjectMemberRepository projectMemberRepository;

    public TaskService(
            TaskRepository taskRepository,
            ProjectRepository projectRepository,
            UserRepository userRepository,
            ProjectMemberRepository projectMemberRepository) {
        this.taskRepository = taskRepository;
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
        this.projectMemberRepository = projectMemberRepository;
    }

    @Transactional
    public TaskResponse create(Long projectId, CreateTaskRequest request, Long requesterId) {
        Project project = findProject(projectId);
        User creator = findUser(requesterId);
        requireOwnerOrMember(project, creator);
        validateDueDate(request.getDueDate(), null);

        Task task = new Task(
                request.getTitle().trim(),
                request.getDescription(),
                project,
                creator,
                request.getStatus(),
                request.getPriority(),
                request.getDueDate());
        task.setAssignedUser(resolveAssignee(project, request.getAssignedUserId()));
        return toResponse(taskRepository.saveAndFlush(task));
    }

    @Transactional(readOnly = true)
    public Page<TaskResponse> list(
            Long projectId,
            Long requesterId,
            Pageable pageable) {
        Project project = findProject(projectId);
        requireOwnerOrMember(project, findUser(requesterId));
        return taskRepository.findByProject(project, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> list(Long projectId, Long requesterId) {
        return list(projectId, requesterId, Pageable.unpaged()).getContent();
    }

    @Transactional(readOnly = true)
    public Page<TaskResponse> listAccessible(
            Long requesterId,
            boolean assignedToMe,
            Pageable pageable) {
        findUser(requesterId);
        return taskRepository.findAccessibleTasks(requesterId, assignedToMe, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public TaskResponse get(Long taskId, Long requesterId) {
        Task task = findTask(taskId);
        requireOwnerOrMember(task.getProject(), findUser(requesterId));
        return toResponse(task);
    }

    @Transactional
    public TaskResponse update(Long taskId, CreateTaskRequest request, Long requesterId) {
        Task task = findTask(taskId);
        User requester = findUser(requesterId);
        requireOwnerOrMember(task.getProject(), requester);
        validateDueDate(request.getDueDate(), task.getDueDate());

        task.setTitle(request.getTitle().trim());
        task.setDescription(request.getDescription());
        task.setStatus(request.getStatus());
        task.setPriority(request.getPriority());
        task.setDueDate(request.getDueDate());
        task.setAssignedUser(resolveAssignee(task.getProject(), request.getAssignedUserId()));
        return toResponse(taskRepository.saveAndFlush(task));
    }

    @Transactional
    public void delete(Long taskId, Long requesterId) {
        Task task = findTask(taskId);
        User requester = findUser(requesterId);
        boolean owner = task.getProject().getOwner().getId().equals(requesterId);
        boolean creator = task.getCreator().getId().equals(requesterId);
        if (!owner && !creator) {
            throw new ForbiddenException(
                    "Only the project owner or task creator can delete this task");
        }
        taskRepository.delete(task);
    }

    private Project findProject(Long projectId) {
        return projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
    }

    private Task findTask(Long taskId) {
        return taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));
    }

    private User findUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private void requireOwnerOrMember(Project project, User requester) {
        if (project.getOwner().getId().equals(requester.getId())) {
            return;
        }
        if (!projectMemberRepository.existsByProjectAndUser(project, requester)) {
            throw new ForbiddenException("Project membership is required");
        }
    }

    private User resolveAssignee(Project project, Long assignedUserId) {
        if (assignedUserId == null) {
            return null;
        }
        User assignee = findUser(assignedUserId);
        if (project.getOwner().getId().equals(assignedUserId)) {
            return assignee;
        }
        if (!projectMemberRepository.existsByProjectAndUser(project, assignee)) {
            throw new ForbiddenException(
                    "Tasks can only be assigned to project members");
        }
        return assignee;
    }

    private void validateDueDate(LocalDate dueDate, LocalDate existingDueDate) {
        if (dueDate != null
                && dueDate.isBefore(LocalDate.now())
                && !dueDate.equals(existingDueDate)) {
            throw new InvalidTaskDueDateException(
                    "A due date cannot be set in the past");
        }
    }

    private TaskResponse toResponse(Task task) {
        User assigned = task.getAssignedUser();
        return new TaskResponse(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                task.getProject().getId(),
                assigned == null ? null : assigned.getId(),
                assigned == null ? null : assigned.getName(),
                task.getCreator().getId(),
                task.getCreator().getName(),
                task.getStatus(),
                task.getPriority(),
                task.getDueDate(),
                task.getCreatedAt(),
                task.getUpdatedAt());
    }
}
