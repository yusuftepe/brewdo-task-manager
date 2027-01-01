package com.yusuf.taskmanager;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.util.Map;
import java.util.UUID;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import com.yusuf.taskmanager.repository.UserRepository;
import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest
@TestPropertySource("classpath:/application-test.properties")
@AutoConfigureMockMvc
class BoardFlowTests {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired UserRepository userRepository;

    private record Account(String email, String auth) {}

    private String register(String email, String password) throws Exception {
        String body = mapper.writeValueAsString(Map.of("name", "Test User", "email", email, "password", password));
        mvc.perform(post("/api/users/register").contentType(APPLICATION_JSON).content(body))
                .andExpect(status().is2xxSuccessful())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.name").value("Test User"))
                .andExpect(jsonPath("$.password").doesNotHaveJsonPath());
        return mapper.writeValueAsString(Map.of("email", email, "password", password));

    }

    private Account account() throws Exception {
        String email = UUID.randomUUID() + "@example.test";
        String login = register(email, UUID.randomUUID().toString());
        String token = mvc.perform(post("/api/users/login").contentType(APPLICATION_JSON).content(login))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return new Account(email, "Bearer " + token);
    }

    private String project(Account owner) throws Exception {
        String result = mvc.perform(post("/api/projects").header("Authorization", owner.auth())
                        .contentType(APPLICATION_JSON).content("{\"name\":\"Release\"}"))
                .andExpect(status().is2xxSuccessful()).andReturn().getResponse().getContentAsString();
        return "/api/projects/" + mapper.readTree(result).get("id").asLong();
    }

    @Test
    void loginShouldBeCaseInsensitive() throws Exception {

        String email = "yusuf@example.test";
        String password = UUID.randomUUID().toString();

        register(email, password);

        String loginBody = mapper.writeValueAsString(
                Map.of("email", "YUSUF@example.test",
                        "password", password)
        );
        mvc.perform(post("/api/users/login")
                        .contentType(APPLICATION_JSON)
                        .content(loginBody))
                .andExpect(status().isOk());
    }

    @Test
    void registerShouldRejectDuplicateEmailIgnoringCase() throws Exception {

        String password = UUID.randomUUID().toString();

        register("ahmet@example.test", password);

        String body = mapper.writeValueAsString(
                Map.of(
                        "name", "Ahmet",
                        "email", "AHMET@example.test",
                        "password", password
                )
        );

        mvc.perform(post("/api/users/register")
                        .contentType(APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isConflict());
    }

    @Test
    void registerShouldStoreEmailInLowercase() throws Exception {

        String password = UUID.randomUUID().toString();

        String body = mapper.writeValueAsString(
                Map.of(
                        "name", "Mehmet",
                        "email", "MeHmEt@EXAMPLE.TEST",
                        "password", password
                )
        );

        String response = mvc.perform(post("/api/users/register")
                        .contentType(APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("mehmet@example.test"))
                .andReturn()
                .getResponse()
                .getContentAsString();

        Long userId = mapper.readTree(response).get("id").asLong();

        var savedUser = userRepository.findById(userId).orElseThrow();

        assertEquals("mehmet@example.test", savedUser.getEmail());
    }

    @Test
    void addMemberShouldBeCaseInsensitive() throws Exception {

        Account owner = account();

        register("ipek@example.test", UUID.randomUUID().toString());

        String url = project(owner) + "/members";

        String body = mapper.writeValueAsString(
                Map.of(
                        "email", "IPEK@example.test",
                        "role", "MEMBER"
                )
        );

        mvc.perform(post(url)
                        .header("Authorization", owner.auth())
                        .contentType(APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("ipek@example.test"))
                .andExpect(jsonPath("$.role").value("MEMBER"));
    }

    @Test
    void onlyOwnersCanAddMembers() throws Exception {
        Account owner = account();
        Account member = account();
        Account other = account();
        String url = project(owner) + "/members";
        mvc.perform(post(url).header("Authorization", owner.auth()).contentType(APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("email", member.email(), "role", "MEMBER"))))
                .andExpect(status().is2xxSuccessful())
                .andExpect(jsonPath("$.role").value("MEMBER"))
                .andExpect(jsonPath("$.currentUser").value(false));

        for (String role : new String[]{"MEMBER", "OWNER"}) {
            mvc.perform(post(url).header("Authorization", member.auth()).contentType(APPLICATION_JSON)
                            .content(mapper.writeValueAsString(Map.of("email", other.email(), "role", role))))
                    .andExpect(status().isForbidden());
        }
        mvc.perform(get(url).header("Authorization", member.auth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[?(@.currentUser == true)].role").value(org.hamcrest.Matchers.contains("MEMBER")));
    }

    @Test
    void creatorCanMoveTaskOnNewBoard() throws Exception {
        Account owner = account();
        String project = project(owner);
        mvc.perform(get(project + "/members").header("Authorization", owner.auth()))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].role").value("OWNER"))
                .andExpect(jsonPath("$[0].currentUser").value(true));

        String url = project + "/tasks";
        String task = mvc.perform(post(url).header("Authorization", owner.auth())
                        .contentType(APPLICATION_JSON).content("{\"title\":\"Write docs\"}"))
                .andExpect(status().is2xxSuccessful()).andExpect(jsonPath("$.status").value("TODO"))
                .andReturn().getResponse().getContentAsString();
        mvc.perform(patch(url + "/{id}/status", mapper.readTree(task).get("id").asLong())
                        .header("Authorization", owner.auth()).contentType(APPLICATION_JSON)
                        .content("{\"status\":\"IN_PROGRESS\"}"))
                .andExpect(status().is2xxSuccessful());
        mvc.perform(get(url).header("Authorization", owner.auth()))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].status").value("IN_PROGRESS"));
    }

    @Test
    void assignmentIsClearedWhenMemberLeavesAndTheTaskRemainsEditable() throws Exception {
        Account owner = account();
        Account member = account();
        String project = project(owner);
        String result = mvc.perform(post(project + "/members").header("Authorization", owner.auth())
                        .contentType(APPLICATION_JSON).content(mapper.writeValueAsString(Map.of("email", member.email()))))
                .andExpect(status().is2xxSuccessful()).andReturn().getResponse().getContentAsString();
        long membership = mapper.readTree(result).get("id").asLong();
        String body = mapper.writeValueAsString(Map.of("title", "Design", "assigneeId", membership, "dueDate", "2030-01-20"));
        String created = mvc.perform(post(project + "/tasks").header("Authorization", member.auth())
                        .contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.assigneeId").value(membership))
                .andExpect(jsonPath("$.dueDate").value("2030-01-20")).andReturn().getResponse().getContentAsString();
        String task = project + "/tasks/" + mapper.readTree(created).get("id").asLong();
        mvc.perform(delete(project + "/members/" + membership).header("Authorization", member.auth()))
                .andExpect(status().is2xxSuccessful());
        mvc.perform(get(project + "/tasks").header("Authorization", owner.auth()))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].assigneeId").doesNotExist());
        mvc.perform(put(task).header("Authorization", owner.auth()).contentType(APPLICATION_JSON)
                        .content("{\"title\":\"Review\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.title").value("Review"))
                .andExpect(jsonPath("$.dueDate").doesNotExist());
        mvc.perform(delete(task).header("Authorization", owner.auth())).andExpect(status().isNoContent());
        mvc.perform(get(project + "/tasks").header("Authorization", owner.auth()))
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void projectAccessAndAssignmentsStayWithinProjectMembership() throws Exception {
        Account owner = account();
        Account other = account();
        String first = project(owner);
        String second = project(other);
        mvc.perform(get(first + "/tasks").header("Authorization", other.auth())).andExpect(status().isForbidden());
        String members = mvc.perform(get(second + "/members").header("Authorization", other.auth()))
                .andReturn().getResponse().getContentAsString();
        long id = mapper.readTree(members).get(0).get("id").asLong();
        mvc.perform(post(first + "/tasks").header("Authorization", owner.auth()).contentType(APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("title", "Example", "assigneeId", id))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").isString());
        mvc.perform(delete(second + "/members/" + id).header("Authorization", other.auth()))
                .andExpect(status().isConflict());
    }

    @Test
    void invalidFieldsReturnBadRequestBeforePersistence() throws Exception {
        mvc.perform(post("/api/users/register").contentType(APPLICATION_JSON)
                        .content("{\"name\":\"Test\",\"email\":\"invalid\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").isString());
        Account owner = account();
        String url = project(owner) + "/tasks";
        mvc.perform(post(url).header("Authorization", owner.auth()).contentType(APPLICATION_JSON)
                        .content("{\"title\":\"   \"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Görev başlığı gerekli."));
        mvc.perform(post(url).header("Authorization", owner.auth()).contentType(APPLICATION_JSON)
                        .content("{\"title\":\"Test\",\"dueDate\":\"bad-date\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(get(url).header("Authorization", owner.auth())).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void onlyConfiguredOriginsCanPreflight() throws Exception {
        mvc.perform(options("/api/projects").header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk()).andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
        mvc.perform(options("/api/projects").header("Origin", "https://other.example.test")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden());
    }

    @Test
    void registrationOmitsPassword() throws Exception {
        register("signup@example.test", UUID.randomUUID().toString());
    }
}
