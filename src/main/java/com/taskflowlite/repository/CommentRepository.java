package com.taskflowlite.repository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import com.taskflowlite.entity.Comment;
import com.taskflowlite.entity.Task;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    List<Comment> findByTaskOrderByCreatedAtAsc(Task task);

    @EntityGraph(attributePaths = "author")
    Page<Comment> findByTask(Task task, Pageable pageable);
}
