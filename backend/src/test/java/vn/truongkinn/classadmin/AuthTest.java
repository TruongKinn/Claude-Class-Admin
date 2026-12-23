package vn.truongkinn.classadmin;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;

class AuthTest extends IntegrationTest {
  @Test
  void canTokenCuaTaiKhoanCoTrongApp() throws Exception {
    mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token("chulop")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.role").value("OWNER"));
    // Token hợp lệ nhưng không ứng với tài khoản nào trong app.
    mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + FakeIdentity.token("nguoi-la")))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void diaChiKeycloakLaCongKhai() throws Exception {
    mvc.perform(get("/api/public/config")).andExpect(status().isOk()).andExpect(jsonPath("$.clientId").value("class-admin-app"));
  }
}
