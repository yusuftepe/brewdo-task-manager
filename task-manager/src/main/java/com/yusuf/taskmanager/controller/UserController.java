package com.yusuf.taskmanager.controller;

import com.yusuf.taskmanager.entity.User;
import com.yusuf.taskmanager.service.UserService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    public record RegistrationResponse(Long id, String email, String name) {}
    public record RegisterRequest(
            @Email(message = "Geçerli bir e-posta girin.") @NotBlank @Size(max = 254) String email,
            @NotBlank @Size(min = 8, max = 72, message = "Şifre 8 ile 72 karakter arasında olmalı.") String password,
            @NotBlank(message = "Ad soyad gerekli.") @Size(max = 100) String name) {}
    public record LoginRequest(@Email @NotBlank @Size(max = 254) String email, @NotBlank String password) {}

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public RegistrationResponse register(@Valid @RequestBody RegisterRequest request) {
        User user = userService.register(request.email(), request.password(), request.name());
        return new RegistrationResponse(user.getId(), user.getEmail(), user.getName());
    }

    @PostMapping("/login")
    public String login(@Valid @RequestBody LoginRequest request) {
        return userService.login(request.email(), request.password());
    }
}
