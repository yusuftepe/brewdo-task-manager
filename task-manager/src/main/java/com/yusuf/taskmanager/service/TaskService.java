package com.yusuf.taskmanager.service;

import com.yusuf.taskmanager.entity.Project;
import com.yusuf.taskmanager.entity.Task;
import com.yusuf.taskmanager.repository.ProjectMemberRepository;
import com.yusuf.taskmanager.repository.TaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

import static org.springframework.http.HttpStatus.*;

@Service
@Transactional
public class TaskService {
    private final TaskRepository tasks;
    private final ProjectService projects;
    private final ProjectMemberRepository members;

    public TaskService(TaskRepository tasks, ProjectService projects, ProjectMemberRepository members) {
        this.tasks = tasks;
        this.projects = projects;
        this.members = members;
    }

    public record TaskResponse(Long id, String title, String description, Task.Status status, Long assigneeId, LocalDate dueDate) {
        static TaskResponse from(Task task) {
            return new TaskResponse(task.getId(), task.getTitle(), task.getDescription(), task.getStatus(),
                    task.getAssignee() == null ? null : task.getAssignee().getId(), task.getDueDate());
        }
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> list(Long projectId, String email) {
        Project project = projects.getProjectById(projectId, email);
        return tasks.findByProjectOrderById(project).stream().map(TaskResponse::from).toList();
    }

    private Task requireTask(Project project, Long id) {
        return tasks.findByIdAndProject(id, project)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Görev bulunamadı."));
    }

    public TaskResponse save(Long projectId, Long taskId, String title, String description,
                             Long assigneeId, LocalDate dueDate, String email) {
        Project project = projects.getProjectById(projectId, email);
        Task task = taskId == null ? new Task() : requireTask(project, taskId);
        task.setProject(project);
        task.setTitle(title.strip());
        task.setDescription(description);
        task.setDueDate(dueDate);
        task.setAssignee(assigneeId == null ? null : members.findByIdAndProject(assigneeId, project)
                .orElseThrow(() -> new ResponseStatusException(BAD_REQUEST, "Bu kişi projenin üyesi değil.")));
        return TaskResponse.from(tasks.save(task));
    }

    public TaskResponse move(Long projectId, Long taskId, Task.Status status, String email) {
        Task task = requireTask(projects.getProjectById(projectId, email), taskId);
        task.setStatus(status);
        return TaskResponse.from(task);
    }

    public void delete(Long projectId, Long taskId, String email) {
        tasks.delete(requireTask(projects.getProjectById(projectId, email), taskId));
    }
}
