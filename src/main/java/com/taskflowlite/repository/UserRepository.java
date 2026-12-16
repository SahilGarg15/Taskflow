package com.taskflowlite.repository;

import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.taskflowlite.entity.User;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    @Query("""
            SELECT u FROM User u
            WHERE u.id <> :excludedUserId
              AND (
                LOWER(u.name) LIKE LOWER(CONCAT('%', :query, '%')) ESCAPE '!'
                OR LOWER(u.email) LIKE LOWER(CONCAT('%', :query, '%')) ESCAPE '!'
              )
            """)
    Page<User> searchByNameOrEmail(
            @Param("query") String query,
            @Param("excludedUserId") Long excludedUserId,
            Pageable pageable);
}
