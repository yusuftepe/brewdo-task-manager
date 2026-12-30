package com.yusuf.taskmanager;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

@TestPropertySource("classpath:/application-test.properties")
@SpringBootTest
class TaskManagerApplicationTests {

    @Test
    void contextLoads() {
    }

}
