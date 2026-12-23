package vn.truongkinn.classadmin.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.common.AppProperties;
import vn.truongkinn.classadmin.common.Audit;
import vn.truongkinn.classadmin.domain.RefreshToken;
import vn.truongkinn.classadmin.domain.Tenant;
import vn.truongkinn.classadmin.domain.User;
import vn.truongkinn.classadmin.repo.RefreshTokenRepository;
import vn.truongkinn.classadmin.repo.TenantRepository;
import vn.truongkinn.classadmin.repo.UserRepository;
import vn.truongkinn.classadmin.security.JwtConfig;

@Service
public class AuthService {
  public record Profile(UUID id, String username, String fullName, String role, UUID tenantId) {}

  public record Tokens(String accessToken, String refreshToken, long expiresIn, Profile user) {}

  private static final int MAX_FAILURES = 5;
  private static final Duration LOCK = Duration.ofMinutes(15);

  private final UserRepository users;
  private final TenantRepository tenants;
  private final RefreshTokenRepository refreshTokens;
  private final PasswordEncoder passwords;
  private final JwtEncoder jwt;
  private final AppProperties props;
  private final StringRedisTemplate redis;
  private final Audit audit;
  private final SecureRandom random = new SecureRandom();
  /** Dùng để thời gian trả lời không lộ tài khoản có tồn tại hay không. */
  private final String dummyHash;

  public AuthService(
      UserRepository users,
      TenantRepository tenants,
      RefreshTokenRepository refreshTokens,
      PasswordEncoder passwords,
      JwtEncoder jwt,
      AppProperties props,
      StringRedisTemplate redis,
      Audit audit) {
    this.users = users;
    this.tenants = tenants;
    this.refreshTokens = refreshTokens;
    this.passwords = passwords;
    this.jwt = jwt;
    this.props = props;
    this.redis = redis;
    this.audit = audit;
    this.dummyHash = passwords.encode("khong-co-tai-khoan");
  }

  @Transactional
  public Tokens login(String username, String password) {
    String name = username.trim().toLowerCase(Locale.ROOT);
    String failKey = "login-fail:" + name;
    String failures = redis.opsForValue().get(failKey);
    if (failures != null && Integer.parseInt(failures) >= MAX_FAILURES) {
      throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "locked", "Sai quá nhiều lần, thử lại sau 15 phút.");
    }
    User user = users.findByUsernameIgnoreCase(name).orElse(null);
    boolean ok = passwords.matches(password, user == null ? dummyHash : user.getPasswordHash());
    if (user == null || !ok || !usable(user)) {
      redis.opsForValue().increment(failKey);
      redis.expire(failKey, LOCK);
      throw new ApiException(HttpStatus.UNAUTHORIZED, "bad_credentials", "Sai tên đăng nhập hoặc mật khẩu.");
    }
    redis.delete(failKey);
    audit.log(user.getTenantId(), user.getId(), "login", user.getUsername());
    return issue(user, UUID.randomUUID());
  }

  /**
   * Đổi refresh token lấy cặp mới. Token đã dùng rồi mà được gửi lại nghĩa là có thể bị lộ, nên thu
   * hồi cả chuỗi. noRollbackFor để việc thu hồi vẫn được ghi.
   */
  @Transactional(noRollbackFor = ApiException.class)
  public Tokens refresh(String raw) {
    RefreshToken token = refreshTokens.findByTokenHash(hash(raw)).orElseThrow(AuthService::expired);
    if (token.getRevokedAt() != null) {
      revoke(refreshTokens.findByFamilyId(token.getFamilyId()));
      throw expired();
    }
    User user = users.findById(token.getUserId()).orElseThrow(AuthService::expired);
    if (token.getExpiresAt().isBefore(Instant.now()) || !usable(user)) throw expired();
    token.setRevokedAt(Instant.now());
    return issue(user, token.getFamilyId());
  }

  @Transactional
  public void logout(String raw) {
    refreshTokens
        .findByTokenHash(hash(raw))
        .ifPresent(t -> revoke(refreshTokens.findByFamilyId(t.getFamilyId())));
  }

  /** Thu hồi mọi phiên của một người: đổi mật khẩu, khóa tài khoản. */
  @Transactional
  public void revokeAll(UUID userId) {
    revoke(refreshTokens.findByUserId(userId));
    // Access token đã phát trước thời điểm này bị từ chối ngay (xem JwtConfig).
    redis.opsForValue().set(JwtConfig.REVOKED + userId, String.valueOf(Instant.now().getEpochSecond()), props.jwt().accessTtl().plusMinutes(1));
  }

  @Transactional
  public void changePassword(UUID userId, String current, String next) {
    User user = users.findById(userId).orElseThrow(ApiException::notFound);
    // BCrypt chỉ nhận tối đa 72 byte; chữ có dấu chiếm nhiều byte.
    if (next.getBytes(StandardCharsets.UTF_8).length > 72) throw ApiException.bad("Mật khẩu quá dài.");
    if (!passwords.matches(current, user.getPasswordHash())) throw ApiException.bad("Mật khẩu hiện tại chưa đúng.");
    user.setPasswordHash(passwords.encode(next));
    revokeAll(userId);
    audit.log(user.getTenantId(), userId, "password_change", user.getUsername());
  }

  public Profile profile(User u) {
    return new Profile(u.getId(), u.getUsername(), u.getFullName(), u.getRole().name(), u.getTenantId());
  }

  private boolean usable(User user) {
    return user.isActive()
        && (user.getTenantId() == null
            || tenants.findById(user.getTenantId()).map(Tenant::isActive).orElse(false));
  }

  private void revoke(Iterable<RefreshToken> list) {
    list.forEach(t -> {
      if (t.getRevokedAt() == null) t.setRevokedAt(Instant.now());
    });
  }

  private Tokens issue(User user, UUID family) {
    Instant now = Instant.now();
    var claims =
        JwtClaimsSet.builder()
            .issuer(JwtConfig.ISSUER)
            .subject(user.getId().toString())
            .issuedAt(now)
            .expiresAt(now.plus(props.jwt().accessTtl()))
            .claim("role", user.getRole().name());
    if (user.getTenantId() != null) claims.claim("tenant", user.getTenantId().toString());
    String access =
        jwt.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims.build()))
            .getTokenValue();

    byte[] bytes = new byte[32];
    random.nextBytes(bytes);
    String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    RefreshToken token = new RefreshToken();
    token.setUserId(user.getId());
    token.setFamilyId(family);
    token.setTokenHash(hash(raw));
    token.setExpiresAt(now.plus(props.jwt().refreshTtl()));
    refreshTokens.save(token);
    return new Tokens(access, raw, props.jwt().accessTtl().toSeconds(), profile(user));
  }

  private static String hash(String raw) {
    try {
      return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8)));
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }

  private static ApiException expired() {
    return new ApiException(HttpStatus.UNAUTHORIZED, "session_expired", "Phiên đã hết hạn, hãy đăng nhập lại.");
  }
}
