package com.taskflowlite;

import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.taskflowlite.controller.ProjectController;
import com.taskflowlite.controller.UserController;
import com.taskflowlite.dto.UserSearchResponse;
import com.taskflowlite.exception.ApiExceptionHandler;
import com.taskflowlite.security.AppUserDetails;
import com.taskflowlite.security.AppUserDetailsService;
import com.taskflowlite.security.JwtAuthenticationFilter;
import com.taskflowlite.security.JwtService;
import com.taskflowlite.service.ProjectMemberService;
import com.taskflowlite.service.ProjectService;
import com.taskflowlite.service.UserService;
import com.taskflowlite.repository.UserRepository;

import io.jsonwebtoken.Claims;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ApiContractProtectionTests {

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void generatedTokenPreservesUserIdAsLongClaim() {
        JwtService jwtService = new JwtService("test-signing-key-with-at-least-32-characters", 60);
        String token = jwtService.generateToken(42L, "person@example.com");

        assertThat(jwtService.parseToken(token).get("userId", Long.class)).isEqualTo(42L);
    }

    @Test
    void jwtAuthenticationResolvesUserByStableIdClaim() throws Exception {
        JwtService jwtService = mock(JwtService.class);
        AppUserDetailsService userDetailsService = mock(AppUserDetailsService.class);
        Claims claims = mock(Claims.class);
        AppUserDetails principal = mock(AppUserDetails.class);

        when(jwtService.parseToken("signed-token")).thenReturn(claims);
        when(claims.get("userId", Long.class)).thenReturn(42L);
        when(userDetailsService.loadUserById(42L)).thenReturn(principal);

        JwtAuthenticationFilter filter =
                new JwtAuthenticationFilter(jwtService, userDetailsService);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer signed-token");
        filter.doFilter(request, new MockHttpServletResponse(), (req, res) -> { });

        assertThat(SecurityContextHolder.getContext().getAuthentication().getPrincipal())
                .isSameAs(principal);
        verify(userDetailsService).loadUserById(42L);
        verify(userDetailsService, never()).loadUserByUsername("old@example.com");
    }

    @Test
    void userSearchHttpResponseContainsNoEmail() throws Exception {
        UserService userService = mock(UserService.class);
        when(userService.searchUsers("person", 7L))
                .thenReturn(List.of(new UserSearchResponse(12L, "A Person")));
        UserController controller = new UserController(mock(UserRepository.class), userService);
        setPrincipal(7L);

        MvcResult result = standalone(controller)
                .perform(get("/api/users/search").param("query", "person"))
                .andExpect(status().isOk())
                .andReturn();

        String json = result.getResponse().getContentAsString();
        assertThat(json).contains("\"id\":12", "\"name\":\"A Person\"")
                .doesNotContain("email");
    }

    @Test
    void projectDeleteIntegrityFailureReturnsHttpConflict() throws Exception {
        ProjectService projectService = mock(ProjectService.class);
        doThrow(new DataIntegrityViolationException("database constraint"))
                .when(projectService).delete(9L, 7L);
        ProjectController controller = new ProjectController(
                projectService,
                mock(ProjectMemberService.class));
        setPrincipal(7L);

        MvcResult result = standalone(controller)
                .perform(delete("/api/projects/9"))
                .andExpect(status().isConflict())
                .andReturn();

        assertThat(result.getResponse().getContentAsString())
                .contains("\"status\":409", "The request conflicts with existing data");
    }

    private MockMvc standalone(Object controller) {
        return MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new ApiExceptionHandler())
                .setCustomArgumentResolvers(new AuthenticationPrincipalArgumentResolver())
                .build();
    }

    private void setPrincipal(Long userId) {
        AppUserDetails principal = mock(AppUserDetails.class);
        when(principal.getUserId()).thenReturn(userId);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(principal, null));
    }
}
