package com.taskflowlite.repository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.taskflowlite.entity.Project;
import com.taskflowlite.entity.Task;

public interface TaskRepository extends JpaRepository<Task, Long> {

    List<Task> findByProjectOrderByCreatedAtDesc(Project project);

    Page<Task> findByProject(Project project, Pageable pageable);
}
