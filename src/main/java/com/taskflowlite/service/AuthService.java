package com.taskflowlite.service;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import com.taskflowlite.dto.LoginRequest;
import com.taskflowlite.dto.LoginResponse;
import com.taskflowlite.exception.InvalidCredentialsException;
import com.taskflowlite.security.AppUserDetails;
import com.taskflowlite.security.JwtService;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(
            AuthenticationManager authenticationManager,
            JwtService jwtService) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    public LoginResponse login(LoginRequest request) {
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            request.getEmail().trim().toLowerCase(),
                            request.getPassword()));

            AppUserDetails userDetails = (AppUserDetails) authentication.getPrincipal();
            String token = jwtService.generateToken(
                    userDetails.getUserId(),
                    userDetails.getUsername());
            return new LoginResponse(token);
        } catch (BadCredentialsException ex) {
            throw new InvalidCredentialsException("Invalid email or password");
        }
    }
}
