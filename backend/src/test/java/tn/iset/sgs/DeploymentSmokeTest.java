package tn.iset.sgs;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Vérifie le démarrage (H2 en mémoire, jamais la base de développement) et la configuration CORS. */
@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:sgs-test;DB_CLOSE_DELAY=-1",
    "spring.datasource.username=sa",
    "spring.datasource.password=",
    "app.cors.allowed-origins=https://sgs.pages.dev,https://*.sgs.pages.dev",
    "app.upload.dir=target/test-uploads"
})
@AutoConfigureMockMvc
class DeploymentSmokeTest {

  @Autowired MockMvc mvc;

  @Test
  void applicationStartsAndApiAnswers() throws Exception {
    mvc.perform(get("/api/companies")).andExpect(status().isOk());
    mvc.perform(get("/api/stats")).andExpect(status().isOk());
  }

  @Test
  void corsAcceptsConfiguredPagesDomain() throws Exception {
    mvc.perform(options("/api/companies")
            .header("Origin", "https://sgs.pages.dev")
            .header("Access-Control-Request-Method", "POST"))
        .andExpect(status().isOk())
        .andExpect(header().string("Access-Control-Allow-Origin", "https://sgs.pages.dev"));
  }

  @Test
  void corsAcceptsPreviewSubdomain() throws Exception {
    mvc.perform(options("/api/companies")
            .header("Origin", "https://abc123.sgs.pages.dev")
            .header("Access-Control-Request-Method", "GET"))
        .andExpect(status().isOk());
  }

  @Test
  void corsRejectsUnknownOrigin() throws Exception {
    mvc.perform(options("/api/companies")
            .header("Origin", "https://evil.example.com")
            .header("Access-Control-Request-Method", "GET"))
        .andExpect(status().isForbidden());
  }
}
