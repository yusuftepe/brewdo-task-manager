package com.yusuf.taskmanager.service;

import com.yusuf.taskmanager.entity.Project;
import com.yusuf.taskmanager.entity.ProjectMember;
import com.yusuf.taskmanager.entity.ProjectMember.Role;
import com.yusuf.taskmanager.entity.User;
import com.yusuf.taskmanager.repository.*;
import com.yusuf.taskmanager.util.EmailNormalizer;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.springframework.http.HttpStatus.*;


@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProjectService {
    private final ProjectRepository projects;
    private final ProjectMemberRepository members;
    private final UserRepository users;
    private final TaskRepository tasks;

    public record ProjectMemberResponse(Long id, Long userId, String email, String name, Role role, boolean currentUser) {
        static ProjectMemberResponse from(ProjectMember member, User viewer) {
            User user = member.getUser();
            return new ProjectMemberResponse(member.getId(), user.getId(), user.getEmail(),
                    user.getName(), member.getRole(), user.getId().equals(viewer.getId()));
        }
    }

    private User user(String email) {
        return users.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(UNAUTHORIZED, "Oturum geçersiz."));
    }

    private ProjectMember membership(Long projectId, String email) {
        Project project = projects.findById(projectId)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Proje bulunamadı."));
        return members.findByUserAndProject(user(email), project)
                .orElseThrow(() -> new ResponseStatusException(FORBIDDEN, "Bu projenin üyesi değilsiniz."));
    }

    private ProjectMember join(Project project, User user, Role role) {
        ProjectMember member = new ProjectMember();
        member.setProject(project);
        member.setUser(user);
        member.setRole(role);
        return members.save(member);
    }

    @Transactional
    public Project createProject(String name, String description, String creatorEmail) {
        User creator = user(creatorEmail);
        Project project = new Project();
        project.setName(name.strip());
        project.setDescription(description);
        projects.save(project);
        join(project, creator, Role.OWNER);
        return project;
    }

    public List<Project> getMyProjects(String email) {
        return members.findByUser(user(email)).stream().map(ProjectMember::getProject).toList();
    }

    public Project getProjectById(Long projectId, String email) {
        return membership(projectId, email).getProject();
    }

    public List<ProjectMemberResponse> getProjectMembers(Long projectId, String email) {
        ProjectMember viewer = membership(projectId, email);
        return members.findByProject(viewer.getProject()).stream()
                .map(member -> ProjectMemberResponse.from(member, viewer.getUser())).toList();
    }

    @Transactional
    public ProjectMemberResponse addMember(Long projectId, String newEmail, Role role, String requesterEmail) {
        ProjectMember owner = membership(projectId, requesterEmail);
        if (owner.getRole() != Role.OWNER) {
            throw new ResponseStatusException(FORBIDDEN, "Yalnızca proje sahipleri üye ekleyebilir.");
        }
        String normalizedEmail = EmailNormalizer.normalize(newEmail);
        User candidate = users.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Bu e-posta ile kayıtlı bir kullanıcı yok."));
        if (members.findByUserAndProject(candidate, owner.getProject()).isPresent()) {
            throw new ResponseStatusException(CONFLICT, "Bu kullanıcı zaten projenin üyesi.");
        }
        return ProjectMemberResponse.from(join(owner.getProject(), candidate, role == null ? Role.MEMBER : role),
                owner.getUser());
    }

    @Transactional
    public void removeMember(Long projectId, Long memberId, String requesterEmail) {
        // Serialize owner-count checks so two owners cannot both leave the project empty.
        Project project = projects.lockById(projectId)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Proje bulunamadı."));
        ProjectMember requester = membership(projectId, requesterEmail);
        ProjectMember target = members.findByIdAndProject(memberId, project)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Üye bulunamadı."));
        if (requester.getRole() != Role.OWNER && !requester.getId().equals(memberId)) {
            throw new ResponseStatusException(FORBIDDEN, "Üyeyi çıkarma yetkiniz yok.");
        }
        if (target.getRole() == Role.OWNER && members.countByProjectAndRole(project, Role.OWNER) <= 1) {
            throw new ResponseStatusException(CONFLICT, "Projede en az bir sahip kalmalıdır.");
        }
        tasks.unassign(target);
        members.delete(target);
    }
}
