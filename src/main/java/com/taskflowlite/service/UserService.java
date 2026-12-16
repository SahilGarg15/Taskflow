package com.taskflowlite.service;

import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.taskflowlite.dto.RegisterRequest;
import com.taskflowlite.dto.UserResponse;
import com.taskflowlite.dto.UpdateProfileRequest;
import com.taskflowlite.dto.ChangePasswordRequest;
import com.taskflowlite.dto.UserSearchResponse;
import com.taskflowlite.entity.User;
import com.taskflowlite.exception.DuplicateResourceException;
import com.taskflowlite.exception.InvalidCredentialsException;
import com.taskflowlite.exception.InvalidUserSearchException;
import com.taskflowlite.exception.ResourceNotFoundException;
import com.taskflowlite.repository.UserRepository;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public UserResponse register(RegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase();

        if (userRepository.existsByEmail(email)) {
            throw new DuplicateResourceException("Email is already registered");
        }

        User user = new User(
                email,
                request.getName().trim(),
                passwordEncoder.encode(request.getPassword()));
        User saved = userRepository.saveAndFlush(user);

        return new UserResponse(
                saved.getId(),
                saved.getEmail(),
                saved.getName(),
                saved.getCreatedAt());
    }

    @Transactional(readOnly = true)
    public List<UserSearchResponse> searchUsers(String query, Long currentUserId) {
        String normalizedQuery = query == null ? "" : query.trim();
        if (normalizedQuery.length() < 2 || normalizedQuery.length() > 100) {
            throw new InvalidUserSearchException(
                    "Search must be between 2 and 100 characters");
        }
        String escapedQuery = normalizedQuery
                .replace("!", "!!")
                .replace("%", "!%")
                .replace("_", "!_");

        return userRepository.searchByNameOrEmail(
                        escapedQuery,
                        currentUserId,
                        PageRequest.of(0, 10, Sort.by("name").ascending()))
                .map(user -> new UserSearchResponse(
                        user.getId(),
                        user.getName(),
                        user.getEmail()))
                .getContent();
    }

    @Transactional
    public UserResponse updateProfile(Long userId, UpdateProfileRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        String email = request.getEmail().trim().toLowerCase();

        if (!email.equals(user.getEmail())
                && userRepository.existsByEmail(email)) {
            throw new DuplicateResourceException("Email is already registered");
        }

        user.setEmail(email);
        user.setName(request.getName().trim());
        User saved = userRepository.saveAndFlush(user);
        return new UserResponse(
                saved.getId(),
                saved.getEmail(),
                saved.getName(),
                saved.getCreatedAt());
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!passwordEncoder.matches(
                request.getCurrentPassword(),
                user.getPasswordHash())) {
            throw new InvalidCredentialsException("Current password is invalid");
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.saveAndFlush(user);
    }
}
