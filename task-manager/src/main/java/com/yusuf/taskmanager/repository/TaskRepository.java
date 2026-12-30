package com.yusuf.taskmanager.repository;

import com.yusuf.taskmanager.entity.Project;
import com.yusuf.taskmanager.entity.ProjectMember;
import com.yusuf.taskmanager.entity.Task;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface TaskRepository extends JpaRepository<Task, Long> {
    List<Task> findByProjectOrderById(Project project);
    Optional<Task> findByIdAndProject(Long id, Project project);

    @Modifying
    @Query("update Task t set t.assignee = null where t.assignee = :member")
    void unassign(ProjectMember member);
}
