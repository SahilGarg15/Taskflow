package com.taskflowlite.repository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.taskflowlite.entity.Project;
import com.taskflowlite.entity.Task;

public interface TaskRepository extends JpaRepository<Task, Long> {

    List<Task> findByProjectOrderByCreatedAtDesc(Project project);

    @EntityGraph(attributePaths = {"assignedUser", "creator"})
    Page<Task> findByProject(Project project, Pageable pageable);

    @EntityGraph(attributePaths = {"assignedUser", "creator"})
    @Query(
            value = """
                    select t
                    from Task t
                    where (:assignedToMe = false or t.assignedUser.id = :userId)
                      and (
                        t.project.owner.id = :userId
                        or exists (
                            select pm.id
                            from ProjectMember pm
                            where pm.project = t.project and pm.user.id = :userId
                        )
                      )
                    """,
            countQuery = """
                    select count(t)
                    from Task t
                    where (:assignedToMe = false or t.assignedUser.id = :userId)
                      and (
                        t.project.owner.id = :userId
                        or exists (
                            select pm.id
                            from ProjectMember pm
                            where pm.project = t.project and pm.user.id = :userId
                        )
                      )
                    """)
    Page<Task> findAccessibleTasks(
            @Param("userId") Long userId,
            @Param("assignedToMe") boolean assignedToMe,
            Pageable pageable);
}
