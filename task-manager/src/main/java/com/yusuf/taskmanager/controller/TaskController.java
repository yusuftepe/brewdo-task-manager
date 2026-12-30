package com.yusuf.taskmanager.controller;

import com.yusuf.taskmanager.entity.Task;
import com.yusuf.taskmanager.service.TaskService;
import com.yusuf.taskmanager.service.TaskService.TaskResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/projects/{projectId}/tasks")
public class TaskController {
    private final TaskService tasks;

    public TaskController(TaskService tasks) {
        this.tasks = tasks;
    }

    public record TaskRequest(
            @NotBlank(message = "Görev başlığı gerekli.") @Size(max = 150, message = "Başlık en fazla 150 karakter olabilir.") String title,
            @Size(max = 255, message = "Açıklama en fazla 255 karakter olabilir.") String description,
            @Positive(message = "Geçerli bir üye seçin.") Long assigneeId,
            LocalDate dueDate) {}

    public record StatusRequest(@NotNull(message = "Görev durumu gerekli.") Task.Status status) {}

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TaskResponse create(@PathVariable Long projectId, @Valid @RequestBody TaskRequest body, Principal principal) {
        return tasks.save(projectId, null, body.title(), body.description(), body.assigneeId(), body.dueDate(), principal.getName());
    }

    @GetMapping
    public List<TaskResponse> list(@PathVariable Long projectId, Principal principal) {
        return tasks.list(projectId, principal.getName());
    }

    @PutMapping("/{taskId}")
    public TaskResponse update(@PathVariable Long projectId, @PathVariable Long taskId,
                               @Valid @RequestBody TaskRequest body, Principal principal) {
        return tasks.save(projectId, taskId, body.title(), body.description(), body.assigneeId(), body.dueDate(), principal.getName());
    }

    @PatchMapping("/{taskId}/status")
    public TaskResponse move(@PathVariable Long projectId, @PathVariable Long taskId,
                             @Valid @RequestBody StatusRequest body, Principal principal) {
        return tasks.move(projectId, taskId, body.status(), principal.getName());
    }

    @DeleteMapping("/{taskId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long projectId, @PathVariable Long taskId, Principal principal) {
        tasks.delete(projectId, taskId, principal.getName());
    }
}
