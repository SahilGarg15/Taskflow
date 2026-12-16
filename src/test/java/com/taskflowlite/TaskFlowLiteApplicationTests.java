package com.taskflowlite;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;

import com.taskflowlite.repository.UserRepository;
import com.taskflowlite.entity.User;
import com.taskflowlite.dto.RegisterRequest;
import com.taskflowlite.exception.DuplicateResourceException;
import com.taskflowlite.service.UserService;
import com.taskflowlite.service.AuthService;
import com.taskflowlite.dto.LoginRequest;
import com.taskflowlite.security.JwtService;
import com.taskflowlite.dto.CreateProjectRequest;
import com.taskflowlite.exception.ForbiddenException;
import com.taskflowlite.service.ProjectService;
import com.taskflowlite.repository.ProjectRepository;
import com.taskflowlite.service.ProjectMemberService;
import com.taskflowlite.service.TaskService;
import com.taskflowlite.repository.TaskRepository;
import com.taskflowlite.dto.CreateTaskRequest;
import com.taskflowlite.entity.TaskStatus;
import com.taskflowlite.entity.TaskPriority;

import java.time.LocalDate;
import com.taskflowlite.service.CommentService;
import com.taskflowlite.repository.CommentRepository;
import com.taskflowlite.dto.CreateCommentRequest;
import com.taskflowlite.dto.UpdateProfileRequest;
import com.taskflowlite.dto.ChangePasswordRequest;
import com.taskflowlite.exception.InvalidCredentialsException;
import com.taskflowlite.exception.InvalidTaskDueDateException;
import com.taskflowlite.exception.InvalidUserSearchException;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Transactional
class TaskFlowLiteApplicationTests {

	@Autowired
	private ApplicationContext applicationContext;

	@Autowired
	private UserRepository userRepository;

	@Autowired
	private UserService userService;

	@Autowired
	private AuthService authService;

	@Autowired
	private JwtService jwtService;

	@Autowired
	private ProjectService projectService;

	@Autowired
	private ProjectRepository projectRepository;

	@Autowired
	private ProjectMemberService projectMemberService;

	@Autowired
	private TaskService taskService;

	@Autowired
	private TaskRepository taskRepository;

	@Autowired
	private CommentService commentService;

	@Autowired
	private CommentRepository commentRepository;

	@Test
	void contextLoads() {
	    assertThat(applicationContext).isNotNull();
	    assertThat(userRepository).isNotNull();
	    assertThat(userRepository.count()).isGreaterThanOrEqualTo(0);
	}

	@Test
	void userRepositoryCanPersistAndFindUser() {
	    String email = "test-" + UUID.randomUUID() + "@example.com";
	    User user = new User(email, "Test User", "$2a$10$testHash");

	    User saved = userRepository.saveAndFlush(user);
	    assertThat(userRepository.findByEmail(email)).isPresent();
	    assertThat(userRepository.existsByEmail(email)).isTrue();

	    userRepository.delete(saved);
	    userRepository.flush();
	    assertThat(userRepository.existsByEmail(email)).isFalse();
	}

	@Test
	void registrationHashesPasswordAndRejectsDuplicateEmail() {
	    String email = "register-" + UUID.randomUUID() + "@example.com";
	    RegisterRequest request = new RegisterRequest();
	    request.setEmail(email);
	    request.setName("Registration Test");
	    request.setPassword("Password123");

	    var response = userService.register(request);
	    User saved = userRepository.findByEmail(email).orElseThrow();

	    assertThat(saved.getPasswordHash()).startsWith("$2");
	    assertThat(saved.getPasswordHash()).isNotEqualTo("Password123");
	    assertThat(response.getEmail()).isEqualTo(email);

	    assertThatThrownBy(() -> userService.register(request))
	            .isInstanceOf(DuplicateResourceException.class);

	    userRepository.delete(saved);
	    userRepository.flush();
	}

	@Test
	void loginCreatesValidJwtForRegisteredUser() {
	    String email = "login-" + UUID.randomUUID() + "@example.com";
	    RegisterRequest registerRequest = new RegisterRequest();
	    registerRequest.setEmail(email);
	    registerRequest.setName("Login Test");
	    registerRequest.setPassword("Password123");

	    userService.register(registerRequest);
	    LoginRequest loginRequest = new LoginRequest();
	    loginRequest.setEmail(email);
	    loginRequest.setPassword("Password123");

	    var loginResponse = authService.login(loginRequest);
	    var claims = jwtService.parseToken(loginResponse.getAccessToken());

	    assertThat(loginResponse.getTokenType()).isEqualTo("Bearer");
	    assertThat(claims.getSubject()).isEqualTo(email);

	    userRepository.findByEmail(email).ifPresent(user -> {
	        userRepository.delete(user);
	        userRepository.flush();
	    });
	}

	@Test
	void projectOwnerCanCreateUpdateAndDeleteProject() {
	    String ownerEmail = "owner-" + UUID.randomUUID() + "@example.com";
	    RegisterRequest ownerRequest = new RegisterRequest();
	    ownerRequest.setEmail(ownerEmail);
	    ownerRequest.setName("Project Owner");
	    ownerRequest.setPassword("Password123");
	    var ownerResponse = userService.register(ownerRequest);

	    CreateProjectRequest createRequest = new CreateProjectRequest();
	    createRequest.setName("Test Project");
	    createRequest.setDescription("Initial description");
	    var created = projectService.create(createRequest, ownerResponse.getId());

	    createRequest.setName("Updated Project");
	    createRequest.setDescription("Updated description");
	    var updated = projectService.update(
	            created.getId(),
	            createRequest,
	            ownerResponse.getId());

	    assertThat(updated.getName()).isEqualTo("Updated Project");
	    assertThat(projectRepository.findById(created.getId())).isPresent();

	    projectService.delete(created.getId(), ownerResponse.getId());
	    assertThat(projectRepository.findById(created.getId())).isEmpty();

	    userRepository.findByEmail(ownerEmail).ifPresent(user -> {
	        userRepository.delete(user);
	        userRepository.flush();
	    });
	}

	@Test
	void projectOwnerPermissionIsEnforced() {
	    String ownerEmail = "owner-" + UUID.randomUUID() + "@example.com";
	    String otherEmail = "other-" + UUID.randomUUID() + "@example.com";

	    RegisterRequest ownerRequest = new RegisterRequest();
	    ownerRequest.setEmail(ownerEmail);
	    ownerRequest.setName("Owner");
	    ownerRequest.setPassword("Password123");
	    var owner = userService.register(ownerRequest);

	    RegisterRequest otherRequest = new RegisterRequest();
	    otherRequest.setEmail(otherEmail);
	    otherRequest.setName("Other");
	    otherRequest.setPassword("Password123");
	    var other = userService.register(otherRequest);

	    CreateProjectRequest request = new CreateProjectRequest();
	    request.setName("Permission Project");
	    var project = projectService.create(request, owner.getId());

	    assertThatThrownBy(() -> projectService.update(
	            project.getId(),
	            request,
	            other.getId()))
	            .isInstanceOf(ForbiddenException.class);

	    projectService.delete(project.getId(), owner.getId());
	    userRepository.findByEmail(ownerEmail).ifPresent(userRepository::delete);
	    userRepository.findByEmail(otherEmail).ifPresent(userRepository::delete);
	    userRepository.flush();
	}

	@Test
	void projectMembershipEnforcesOwnerAndMemberRules() {
	    String ownerEmail = "member-owner-" + UUID.randomUUID() + "@example.com";
	    String memberEmail = "member-" + UUID.randomUUID() + "@example.com";
	    String outsiderEmail = "outsider-" + UUID.randomUUID() + "@example.com";

	    RegisterRequest ownerRequest = new RegisterRequest();
	    ownerRequest.setEmail(ownerEmail);
	    ownerRequest.setName("Member Owner");
	    ownerRequest.setPassword("Password123");
	    var owner = userService.register(ownerRequest);

	    RegisterRequest memberRequest = new RegisterRequest();
	    memberRequest.setEmail(memberEmail);
	    memberRequest.setName("Member User");
	    memberRequest.setPassword("Password123");
	    var member = userService.register(memberRequest);

	    RegisterRequest outsiderRequest = new RegisterRequest();
	    outsiderRequest.setEmail(outsiderEmail);
	    outsiderRequest.setName("Outsider User");
	    outsiderRequest.setPassword("Password123");
	    var outsider = userService.register(outsiderRequest);

	    assertThat(userService.searchUsers("Member User", owner.getId()))
	            .anyMatch(result -> result.getId().equals(member.getId()))
	            .noneMatch(result -> result.getId().equals(owner.getId()));
	    assertThatThrownBy(() -> userService.searchUsers("x", owner.getId()))
	            .isInstanceOf(InvalidUserSearchException.class);

	    CreateProjectRequest projectRequest = new CreateProjectRequest();
	    projectRequest.setName("Membership Project");
	    var project = projectService.create(projectRequest, owner.getId());

	    var membership = projectMemberService.addMember(
	            project.getId(),
	            member.getId(),
	            owner.getId());
	    assertThat(membership.getUserId()).isEqualTo(member.getId());
	    assertThat(projectMemberService.listMembers(project.getId(), member.getId()))
	            .hasSize(1);
	    assertThat(projectService.getOwnedProject(project.getId(), member.getId()).getId())
	            .isEqualTo(project.getId());
	    assertThat(projectService.listOwnedProjects(member.getId()))
	            .anyMatch(response -> response.getId().equals(project.getId()));

	    assertThatThrownBy(() -> projectMemberService.addMember(
	            project.getId(),
	            member.getId(),
	            owner.getId()))
	            .isInstanceOf(DuplicateResourceException.class);
	    assertThatThrownBy(() -> projectService.getOwnedProject(
	            project.getId(),
	            outsider.getId()))
	            .isInstanceOf(ForbiddenException.class);

	    projectMemberService.removeMember(
	            project.getId(),
	            member.getId(),
	            owner.getId());
	    projectService.delete(project.getId(), owner.getId());
	    userRepository.findByEmail(ownerEmail).ifPresent(userRepository::delete);
	    userRepository.findByEmail(memberEmail).ifPresent(userRepository::delete);
	    userRepository.findByEmail(outsiderEmail).ifPresent(userRepository::delete);
	    userRepository.flush();
	}

	@Test
	void taskCrudSupportsAssignmentStatusPriorityAndPermissions() {
	    String ownerEmail = "task-owner-" + UUID.randomUUID() + "@example.com";
	    String memberEmail = "task-member-" + UUID.randomUUID() + "@example.com";
	    String outsiderEmail = "task-outsider-" + UUID.randomUUID() + "@example.com";

	    RegisterRequest ownerRequest = new RegisterRequest();
	    ownerRequest.setEmail(ownerEmail);
	    ownerRequest.setName("Task Owner");
	    ownerRequest.setPassword("Password123");
	    var owner = userService.register(ownerRequest);

	    RegisterRequest memberRequest = new RegisterRequest();
	    memberRequest.setEmail(memberEmail);
	    memberRequest.setName("Task Member");
	    memberRequest.setPassword("Password123");
	    var member = userService.register(memberRequest);

	    RegisterRequest outsiderRequest = new RegisterRequest();
	    outsiderRequest.setEmail(outsiderEmail);
	    outsiderRequest.setName("Task Outsider");
	    outsiderRequest.setPassword("Password123");
	    var outsider = userService.register(outsiderRequest);

	    CreateProjectRequest projectRequest = new CreateProjectRequest();
	    projectRequest.setName("Task Project");
	    var project = projectService.create(projectRequest, owner.getId());
	    projectMemberService.addMember(
	            project.getId(),
	            member.getId(),
	            owner.getId());

	    CreateTaskRequest pastDatedTask = new CreateTaskRequest();
	    pastDatedTask.setTitle("Past-dated Task");
	    pastDatedTask.setDueDate(LocalDate.now().minusDays(1));
	    assertThatThrownBy(() -> taskService.create(
	            project.getId(),
	            pastDatedTask,
	            owner.getId()))
	            .isInstanceOf(InvalidTaskDueDateException.class);

	    CreateTaskRequest createTask = new CreateTaskRequest();
	    createTask.setTitle("First Task");
	    createTask.setDescription("Task description");
	    createTask.setAssignedUserId(member.getId());
	    createTask.setStatus(TaskStatus.TODO);
	    createTask.setPriority(TaskPriority.HIGH);
	    createTask.setDueDate(LocalDate.now().plusDays(15));
	    var task = taskService.create(project.getId(), createTask, member.getId());

	    assertThat(task.getAssignedUserId()).isEqualTo(member.getId());
	    assertThat(task.getStatus()).isEqualTo(TaskStatus.TODO);
	    assertThat(task.getPriority()).isEqualTo(TaskPriority.HIGH);

	    createTask.setTitle("Updated Task");
	    createTask.setStatus(TaskStatus.IN_PROGRESS);
	    createTask.setPriority(TaskPriority.MEDIUM);
	    createTask.setDueDate(LocalDate.now().minusDays(1));
	    assertThatThrownBy(() -> taskService.update(
	            task.getId(),
	            createTask,
	            member.getId()))
	            .isInstanceOf(InvalidTaskDueDateException.class);
	    createTask.setDueDate(LocalDate.now().plusDays(15));
	    var updated = taskService.update(task.getId(), createTask, member.getId());
	    assertThat(updated.getTitle()).isEqualTo("Updated Task");
	    assertThat(updated.getStatus()).isEqualTo(TaskStatus.IN_PROGRESS);

	    LocalDate overdueDate = LocalDate.now().minusDays(1);
	    var persistedTask = taskRepository.findById(task.getId()).orElseThrow();
	    persistedTask.setDueDate(overdueDate);
	    taskRepository.saveAndFlush(persistedTask);
	    createTask.setDueDate(overdueDate);
	    createTask.setStatus(TaskStatus.DONE);
	    assertThat(taskService.update(task.getId(), createTask, member.getId()).getStatus())
	            .isEqualTo(TaskStatus.DONE);

	    assertThatThrownBy(() ->
	            taskService.get(task.getId(), outsider.getId()))
	            .isInstanceOf(ForbiddenException.class);

	    taskService.delete(task.getId(), owner.getId());
	    assertThat(taskRepository.findById(task.getId())).isEmpty();

	    projectMemberService.removeMember(
	            project.getId(),
	            member.getId(),
	            owner.getId());
	    projectService.delete(project.getId(), owner.getId());
	    userRepository.findByEmail(ownerEmail).ifPresent(userRepository::delete);
	    userRepository.findByEmail(memberEmail).ifPresent(userRepository::delete);
	    userRepository.findByEmail(outsiderEmail).ifPresent(userRepository::delete);
	    userRepository.flush();
	}

	@Test
	void commentsSupportMemberPostingAndAuthorOrOwnerDeletion() {
	    String ownerEmail = "comment-owner-" + UUID.randomUUID() + "@example.com";
	    String memberEmail = "comment-member-" + UUID.randomUUID() + "@example.com";
	    String outsiderEmail = "comment-outsider-" + UUID.randomUUID() + "@example.com";

	    RegisterRequest ownerRequest = new RegisterRequest();
	    ownerRequest.setEmail(ownerEmail);
	    ownerRequest.setName("Comment Owner");
	    ownerRequest.setPassword("Password123");
	    var owner = userService.register(ownerRequest);

	    RegisterRequest memberRequest = new RegisterRequest();
	    memberRequest.setEmail(memberEmail);
	    memberRequest.setName("Comment Member");
	    memberRequest.setPassword("Password123");
	    var member = userService.register(memberRequest);

	    RegisterRequest outsiderRequest = new RegisterRequest();
	    outsiderRequest.setEmail(outsiderEmail);
	    outsiderRequest.setName("Comment Outsider");
	    outsiderRequest.setPassword("Password123");
	    var outsider = userService.register(outsiderRequest);

	    CreateProjectRequest projectRequest = new CreateProjectRequest();
	    projectRequest.setName("Comment Project");
	    var project = projectService.create(projectRequest, owner.getId());
	    projectMemberService.addMember(
	            project.getId(),
	            member.getId(),
	            owner.getId());

	    CreateTaskRequest taskRequest = new CreateTaskRequest();
	    taskRequest.setTitle("Comment Task");
	    var task = taskService.create(project.getId(), taskRequest, owner.getId());

	    CreateCommentRequest commentRequest = new CreateCommentRequest();
	    commentRequest.setContent("A member comment");
	    var memberComment = commentService.create(
	            task.getId(),
	            commentRequest,
	            member.getId());
	    assertThat(commentService.list(task.getId(), member.getId())).hasSize(1);

	    assertThatThrownBy(() -> commentService.create(
	            task.getId(),
	            commentRequest,
	            outsider.getId()))
	            .isInstanceOf(ForbiddenException.class);

	    commentService.delete(memberComment.getId(), member.getId());
	    assertThat(commentRepository.findById(memberComment.getId())).isEmpty();

	    var ownerComment = commentService.create(
	            task.getId(),
	            commentRequest,
	            member.getId());
	    commentService.delete(ownerComment.getId(), owner.getId());
	    assertThat(commentRepository.findById(ownerComment.getId())).isEmpty();

	    taskService.delete(task.getId(), owner.getId());
	    projectMemberService.removeMember(
	            project.getId(),
	            member.getId(),
	            owner.getId());
	    projectService.delete(project.getId(), owner.getId());
	    userRepository.findByEmail(ownerEmail).ifPresent(userRepository::delete);
	    userRepository.findByEmail(memberEmail).ifPresent(userRepository::delete);
	    userRepository.findByEmail(outsiderEmail).ifPresent(userRepository::delete);
	    userRepository.flush();
	}

	@Test
	void profileCanBeUpdatedAndPasswordCanBeChanged() {
	    String originalEmail = "profile-" + UUID.randomUUID() + "@example.com";
	    String updatedEmail = "updated-" + UUID.randomUUID() + "@example.com";

	    RegisterRequest request = new RegisterRequest();
	    request.setEmail(originalEmail);
	    request.setName("Profile Before");
	    request.setPassword("Password123");
	    var registered = userService.register(request);

	    UpdateProfileRequest profileRequest = new UpdateProfileRequest();
	    profileRequest.setEmail(updatedEmail);
	    profileRequest.setName("Profile After");
	    var updated = userService.updateProfile(
	            registered.getId(),
	            profileRequest);

	    assertThat(updated.getEmail()).isEqualTo(updatedEmail);
	    assertThat(updated.getName()).isEqualTo("Profile After");

	    ChangePasswordRequest wrongPassword = new ChangePasswordRequest();
	    wrongPassword.setCurrentPassword("WrongPassword123");
	    wrongPassword.setNewPassword("NewPassword123");
	    assertThatThrownBy(() -> userService.changePassword(
	            registered.getId(),
	            wrongPassword))
	            .isInstanceOf(InvalidCredentialsException.class);

	    ChangePasswordRequest validPassword = new ChangePasswordRequest();
	    validPassword.setCurrentPassword("Password123");
	    validPassword.setNewPassword("NewPassword123");
	    userService.changePassword(registered.getId(), validPassword);

	    var saved = userRepository.findByEmail(updatedEmail).orElseThrow();
	    assertThat(saved.getPasswordHash()).startsWith("$2");
	    assertThat(saved.getPasswordHash()).isNotEqualTo("NewPassword123");

	    userRepository.delete(saved);
	    userRepository.flush();
	}

	@Test
	void accessibleTaskListingCanBeLimitedToTasksAssignedToRequester() {
	    RegisterRequest ownerRequest = new RegisterRequest();
	    ownerRequest.setEmail("my-work-owner-" + UUID.randomUUID() + "@example.com");
	    ownerRequest.setName("My Work Owner");
	    ownerRequest.setPassword("Password123");
	    var owner = userService.register(ownerRequest);

	    RegisterRequest memberRequest = new RegisterRequest();
	    memberRequest.setEmail("my-work-member-" + UUID.randomUUID() + "@example.com");
	    memberRequest.setName("My Work Member");
	    memberRequest.setPassword("Password123");
	    var member = userService.register(memberRequest);

	    RegisterRequest outsiderRequest = new RegisterRequest();
	    outsiderRequest.setEmail("my-work-outsider-" + UUID.randomUUID() + "@example.com");
	    outsiderRequest.setName("My Work Outsider");
	    outsiderRequest.setPassword("Password123");
	    var outsider = userService.register(outsiderRequest);

	    CreateProjectRequest projectRequest = new CreateProjectRequest();
	    projectRequest.setName("My Work Project");
	    var project = projectService.create(projectRequest, owner.getId());
	    projectMemberService.addMember(project.getId(), member.getId(), owner.getId());

	    CreateTaskRequest assignedToMember = new CreateTaskRequest();
	    assignedToMember.setTitle("Assigned to member");
	    assignedToMember.setAssignedUserId(member.getId());
	    taskService.create(project.getId(), assignedToMember, owner.getId());

	    CreateTaskRequest assignedToOwner = new CreateTaskRequest();
	    assignedToOwner.setTitle("Assigned to owner");
	    assignedToOwner.setAssignedUserId(owner.getId());
	    taskService.create(project.getId(), assignedToOwner, owner.getId());

	    CreateTaskRequest unassigned = new CreateTaskRequest();
	    unassigned.setTitle("Unassigned");
	    taskService.create(project.getId(), unassigned, owner.getId());

	    var myTasks = taskService.listAccessible(
	            member.getId(),
	            true,
	            PageRequest.of(0, 20));
	    var accessibleTasks = taskService.listAccessible(
	            member.getId(),
	            false,
	            PageRequest.of(0, 20));
	    var outsiderTasks = taskService.listAccessible(
	            outsider.getId(),
	            false,
	            PageRequest.of(0, 20));

	    assertThat(myTasks.getContent())
	            .extracting("title")
	            .containsExactly("Assigned to member");
	    assertThat(accessibleTasks.getTotalElements()).isEqualTo(3);
	    assertThat(outsiderTasks.getContent()).isEmpty();
	}

}
