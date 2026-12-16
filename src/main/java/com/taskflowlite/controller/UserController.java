package com.taskflowlite.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.taskflowlite.entity.User;
import com.taskflowlite.dto.ChangePasswordRequest;
import com.taskflowlite.dto.UserSearchResponse;
import com.taskflowlite.dto.UpdateProfileRequest;
import com.taskflowlite.dto.UserResponse;
import com.taskflowlite.repository.UserRepository;
import com.taskflowlite.security.AppUserDetails;
import com.taskflowlite.service.UserService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository userRepository;
    private final UserService userService;

    public UserController(
            UserRepository userRepository,
            UserService userService) {
        this.userRepository = userRepository;
        this.userService = userService;
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> getProfile(
            @AuthenticationPrincipal AppUserDetails principal) {
        User user = userRepository.findById(principal.getUserId()).orElseThrow();
        return ResponseEntity.ok(new UserResponse(
                user.getId(),
                user.getEmail(),
                user.getName(),
                user.getCreatedAt()));
    }

    @GetMapping("/search")
    public List<UserSearchResponse> searchUsers(
            @RequestParam String query,
            @AuthenticationPrincipal AppUserDetails principal) {
        return userService.searchUsers(query, principal.getUserId());
    }

    @PutMapping("/me")
    public ResponseEntity<UserResponse> updateProfile(
            @Valid @RequestBody UpdateProfileRequest request,
            @AuthenticationPrincipal AppUserDetails principal) {
        return ResponseEntity.ok(
                userService.updateProfile(principal.getUserId(), request));
    }

    @PatchMapping("/me/password")
    public ResponseEntity<Void> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            @AuthenticationPrincipal AppUserDetails principal) {
        userService.changePassword(principal.getUserId(), request);
        return ResponseEntity.noContent().build();
    }
}
