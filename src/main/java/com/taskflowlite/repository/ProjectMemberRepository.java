package com.taskflowlite.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.taskflowlite.entity.Project;
import com.taskflowlite.entity.ProjectMember;
import com.taskflowlite.entity.User;

public interface ProjectMemberRepository extends JpaRepository<ProjectMember, Long> {

    boolean existsByProjectAndUser(Project project, User user);

    Optional<ProjectMember> findByProjectAndUser(Project project, User user);

    List<ProjectMember> findByProjectOrderByJoinedAtAsc(Project project);

    List<ProjectMember> findByUserOrderByJoinedAtDesc(User user);
}
