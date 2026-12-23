package vn.truongkinn.classadmin;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class AuthTest extends IntegrationTest {
  @Test
  void canDangNhapMoiGoiDuocApi() throws Exception {
    mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token("chulop")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.role").value("OWNER"));
  }

  @Test
  void refreshTokenChiDungMotLan() throws Exception {
    String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
            .content("{\"username\":\"hocsinh\",\"password\":\"Demo@12345\"}"))
        .andReturn().getResponse().getContentAsString();
    String first = "{\"refreshToken\":\"" + read(body).get("refreshToken").asString() + "\"}";
    String next = mvc.perform(post("/api/auth/refresh").contentType(MediaType.APPLICATION_JSON).content(first))
        .andExpect(status().isOk())
        .andReturn().getResponse().getContentAsString();
    // Dùng lại token cũ: bị từ chối và cả chuỗi bị thu hồi.
    mvc.perform(post("/api/auth/refresh").contentType(MediaType.APPLICATION_JSON).content(first))
        .andExpect(status().isUnauthorized());
    mvc.perform(post("/api/auth/refresh").contentType(MediaType.APPLICATION_JSON)
            .content("{\"refreshToken\":\"" + read(next).get("refreshToken").asString() + "\"}"))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void saiNhieuLanThiKhoa() throws Exception {
    String wrong = "{\"username\":\"khong-ai\",\"password\":\"sai-mat-khau\"}";
    for (int i = 0; i < 5; i++) {
      mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(wrong))
          .andExpect(status().isUnauthorized());
    }
    mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(wrong))
        .andExpect(status().isTooManyRequests());
  }
}
