package com.taskflowlite.service;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.taskflowlite.dto.CommentResponse;
import com.taskflowlite.dto.CreateCommentRequest;
import com.taskflowlite.entity.Comment;
import com.taskflowlite.entity.Project;
import com.taskflowlite.entity.Task;
import com.taskflowlite.entity.User;
import com.taskflowlite.exception.ForbiddenException;
import com.taskflowlite.exception.ResourceNotFoundException;
import com.taskflowlite.repository.CommentRepository;
import com.taskflowlite.repository.ProjectMemberRepository;
import com.taskflowlite.repository.TaskRepository;
import com.taskflowlite.repository.UserRepository;

@Service
public class CommentService {

    private final CommentRepository commentRepository;
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final ProjectMemberRepository projectMemberRepository;

    public CommentService(
            CommentRepository commentRepository,
            TaskRepository taskRepository,
            UserRepository userRepository,
            ProjectMemberRepository projectMemberRepository) {
        this.commentRepository = commentRepository;
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.projectMemberRepository = projectMemberRepository;
    }

    @Transactional
    public CommentResponse create(
            Long taskId,
            CreateCommentRequest request,
            Long requesterId) {
        Task task = findTask(taskId);
        User requester = findUser(requesterId);
        requireOwnerOrMember(task.getProject(), requester);

        Comment comment = new Comment(
                task,
                requester,
                request.getContent().trim());
        return toResponse(commentRepository.saveAndFlush(comment));
    }

    @Transactional(readOnly = true)
    public Page<CommentResponse> list(
            Long taskId,
            Long requesterId,
            Pageable pageable) {
        Task task = findTask(taskId);
        requireOwnerOrMember(task.getProject(), findUser(requesterId));
        return commentRepository.findByTask(task, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<CommentResponse> list(Long taskId, Long requesterId) {
        return list(taskId, requesterId, Pageable.unpaged()).getContent();
    }

    @Transactional
    public void delete(Long commentId, Long requesterId) {
        Comment comment = findComment(commentId);
        User requester = findUser(requesterId);
        boolean author = comment.getAuthor().getId().equals(requesterId);
        boolean projectOwner =
                comment.getTask().getProject().getOwner().getId().equals(requesterId);

        if (!author && !projectOwner) {
            throw new ForbiddenException(
                    "Only the comment author or project owner can delete this comment");
        }
        commentRepository.delete(comment);
    }

    private Task findTask(Long taskId) {
        return taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));
    }

    private Comment findComment(Long commentId) {
        return commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment not found"));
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

    private CommentResponse toResponse(Comment comment) {
        return new CommentResponse(
                comment.getId(),
                comment.getTask().getId(),
                comment.getAuthor().getId(),
                comment.getAuthor().getName(),
                comment.getContent(),
                comment.getCreatedAt(),
                comment.getUpdatedAt());
    }
}
