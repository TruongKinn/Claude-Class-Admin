package vn.truongkinn.classadmin.identity;

import java.net.URI;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.databind.JsonNode;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.common.AppProperties;

/** Gọi Keycloak Admin REST API bằng service account class-admin-sync. */
@Component
public class KeycloakClient implements IdentityProvider {
  private final AppProperties.Keycloak props;
  private final RestClient http;
  private String token;
  private Instant tokenExpires = Instant.EPOCH;
  private String selfId;

  public KeycloakClient(AppProperties app) {
    this.props = app.keycloak();
    var factory = new SimpleClientHttpRequestFactory();
    factory.setConnectTimeout(Duration.ofSeconds(5));
    factory.setReadTimeout(Duration.ofSeconds(10));
    this.http = RestClient.builder().requestFactory(factory).build();
  }

  @Override
  public Optional<Identity> find(String id) {
    try {
      return Optional.of(identity(get("/users/{id}", id)));
    } catch (HttpClientErrorException.NotFound e) {
      return Optional.empty();
    }
  }

  @Override
  public Optional<Identity> findByUsername(String username) {
    for (JsonNode u : get("/users?exact=true&username={u}", username)) return Optional.of(identity(u));
    return Optional.empty();
  }

  @Override
  public List<Identity> list(int first, int max) {
    var out = new ArrayList<Identity>();
    for (JsonNode u : get("/users?first={f}&max={m}", first, max)) out.add(identity(u));
    return out;
  }

  @Override
  public String create(String username, String fullName, String password, boolean enabled, String role) {
    var body = new java.util.HashMap<String, Object>();
    body.put("username", username);
    body.put("firstName", fullName);
    body.put("enabled", enabled);
    if (password == null) body.put("requiredActions", List.of("UPDATE_PASSWORD"));
    else body.put("credentials", List.of(credential(password)));
    try {
      URI location =
          call(() -> http.post().uri(admin("/users")).headers(h -> h.setBearerAuth(token()))
              .contentType(MediaType.APPLICATION_JSON).body(body).retrieve().toBodilessEntity())
              .getHeaders().getLocation();
      String id = location.getPath().substring(location.getPath().lastIndexOf('/') + 1);
      assignRole(id, role);
      return id;
    } catch (HttpClientErrorException.Conflict e) {
      throw ApiException.conflict("Tên đăng nhập đã được dùng.");
    } catch (HttpClientErrorException.BadRequest e) {
      throw ApiException.bad("Mật khẩu chưa đạt yêu cầu (ít nhất 8 ký tự, khác tên đăng nhập).");
    }
  }

  @Override
  public void update(String id, String fullName, boolean enabled, String role) {
    put("/users/{id}", Map.of("firstName", fullName, "lastName", "", "enabled", enabled), id);
    assignRole(id, role);
    if (!enabled) logout(id);
  }

  @Override
  public void resetPassword(String id, String password) {
    try {
      put("/users/{id}/reset-password", credential(password), id);
    } catch (HttpClientErrorException.BadRequest e) {
      throw ApiException.bad("Mật khẩu chưa đạt yêu cầu (ít nhất 8 ký tự, khác tên đăng nhập).");
    }
  }

  @Override
  public void logout(String id) {
    call(() -> http.post().uri(admin("/users/{id}/logout"), id).headers(h -> h.setBearerAuth(token()))
        .retrieve().toBodilessEntity());
  }

  @Override
  public void delete(String id) {
    try {
      call(() -> http.delete().uri(admin("/users/{id}"), id).headers(h -> h.setBearerAuth(token()))
          .retrieve().toBodilessEntity());
    } catch (HttpClientErrorException.NotFound e) {
      // Đã không còn.
    }
  }

  @Override
  public List<Change> changesSince(long time) {
    var out = new ArrayList<Change>();
    String self = self();
    // Thay đổi từ trang quản trị Keycloak (bỏ qua việc chính app làm).
    for (JsonNode e : get("/admin-events?resourceTypes=USER&max=500")) {
      String path = e.path("resourcePath").asString("");
      if (e.path("time").asLong() <= time || self.equals(e.path("authDetails").path("userId").asString(""))) continue;
      if (path.startsWith("users/")) out.add(new Change(e.path("time").asLong(), path.split("/")[1]));
    }
    // Người dùng tự sửa hồ sơ ở trang tài khoản.
    for (JsonNode e : get("/events?type=UPDATE_PROFILE&max=500")) {
      if (e.path("time").asLong() > time) out.add(new Change(e.path("time").asLong(), e.path("userId").asString()));
    }
    out.sort(Comparator.comparingLong(Change::time));
    return out;
  }

  private String self() {
    if (selfId == null) {
      selfId = findByUsername("service-account-" + props.clientId()).map(Identity::id).orElseThrow();
    }
    return selfId;
  }

  private void assignRole(String id, String role) {
    JsonNode found = get("/roles/{name}", role);
    var body = List.of(Map.of("id", found.path("id").asString(), "name", role));
    call(() -> http.post().uri(admin("/users/{id}/role-mappings/realm"), id).headers(h -> h.setBearerAuth(token()))
        .contentType(MediaType.APPLICATION_JSON).body(body).retrieve().toBodilessEntity());
  }

  private static Map<String, Object> credential(String password) {
    return Map.of("type", "password", "value", password, "temporary", false);
  }

  private static Identity identity(JsonNode u) {
    String name = (u.path("firstName").asString("") + " " + u.path("lastName").asString("")).trim();
    return new Identity(u.path("id").asString(), u.path("username").asString(), name, u.path("enabled").asBoolean());
  }

  private String admin(String path) {
    return props.internalUrl() + "/admin/realms/" + props.realm() + path;
  }

  private JsonNode get(String path, Object... vars) {
    return call(() -> http.get().uri(admin(path), vars).headers(h -> h.setBearerAuth(token()))
        .retrieve().body(JsonNode.class));
  }

  private void put(String path, Object body, Object... vars) {
    call(() -> http.put().uri(admin(path), vars).headers(h -> h.setBearerAuth(token()))
        .contentType(MediaType.APPLICATION_JSON).body(body).retrieve().toBodilessEntity());
  }

  /** Lỗi 4xx để nơi gọi xử lý; không gọi được máy chủ thì trả 503 cho người dùng. */
  private <T> T call(java.util.function.Supplier<T> request) {
    try {
      return request.get();
    } catch (HttpClientErrorException.Unauthorized e) {
      synchronized (this) {
        tokenExpires = Instant.EPOCH;
      }
      return request.get();
    } catch (HttpClientErrorException e) {
      throw e;
    } catch (RestClientException e) {
      throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "identity_unavailable",
          "Hệ thống đăng nhập đang bận, hãy thử lại.");
    }
  }

  private synchronized String token() {
    if (Instant.now().isBefore(tokenExpires)) return token;
    var form = new LinkedMultiValueMap<String, String>();
    form.add("grant_type", "client_credentials");
    form.add("client_id", props.clientId());
    form.add("client_secret", props.clientSecret());
    JsonNode body =
        http.post().uri(props.internalUrl() + "/realms/" + props.realm() + "/protocol/openid-connect/token")
            .contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form).retrieve().body(JsonNode.class);
    token = body.path("access_token").asString();
    tokenExpires = Instant.now().plusSeconds(body.path("expires_in").asLong() - 30);
    return token;
  }
}
