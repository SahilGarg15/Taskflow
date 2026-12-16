package com.taskflowlite.repository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.taskflowlite.entity.Project;
import com.taskflowlite.entity.User;

public interface ProjectRepository extends JpaRepository<Project, Long> {

    List<Project> findByOwnerOrderByCreatedAtDesc(User owner);

    @Query("""
            select distinct p
            from Project p
            left join ProjectMember pm on pm.project = p
            where p.owner = :user or pm.user = :user
            """)
    @EntityGraph(attributePaths = "owner")
    Page<Project> findAccessibleProjects(
            @Param("user") User user,
            Pageable pageable);
}
