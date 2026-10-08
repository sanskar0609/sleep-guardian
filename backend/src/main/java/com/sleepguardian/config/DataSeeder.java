package com.sleepguardian.config;

import com.sleepguardian.entity.User;
import com.sleepguardian.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import java.time.Instant;

@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(DataSeeder.class);

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        seedUser("Admin", "admin@example.com", "admin123", "ADMIN");
        seedUser("Rahul (Admin)", "rahul@example.com", "password", "ADMIN");
        seedUser("Caretaker", "caretaker@example.com", "password", "CARETAKER");
    }

    private void seedUser(String name, String email, String password, String role) {
        if (!userRepository.existsByEmail(email)) {
            User user = new User();
            user.setName(name);
            user.setEmail(email);
            user.setPassword(passwordEncoder.encode(password));
            user.setRole(role);
            user.setCreatedAt(Instant.now());
            user.setUpdatedAt(Instant.now());
            userRepository.save(user);
            logger.info("Seeded default user: {} ({}) with role: {}", email, name, role);
        }
    }
}
