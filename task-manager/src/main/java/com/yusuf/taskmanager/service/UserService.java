package com.yusuf.taskmanager.service;

import com.yusuf.taskmanager.entity.User;
import com.yusuf.taskmanager.repository.UserRepository;
import com.yusuf.taskmanager.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import static org.springframework.http.HttpStatus.*;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public User register(String email, String rawPassword, String name) {
        if (rawPassword.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(BAD_REQUEST, "Şifre UTF-8 biçiminde 72 baytı aşamaz.");
        }
        if (userRepository.findByEmail(email).isPresent()) {
            throw new ResponseStatusException(CONFLICT, "Bu email zaten kayıtlı");
        }

        User user = new User();
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setName(name.strip());

        return userRepository.save(user);
    }

    public String login(String email, String rawPassword) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(UNAUTHORIZED, "Email veya şifre hatalı"));

        if (!passwordEncoder.matches(rawPassword, user.getPassword())) {
            throw new ResponseStatusException(UNAUTHORIZED, "Email veya şifre hatalı");
        }

        return jwtService.generateToken(user.getEmail());
    }
}
