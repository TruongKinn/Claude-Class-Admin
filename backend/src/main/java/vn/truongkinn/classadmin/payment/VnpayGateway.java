package vn.truongkinn.classadmin.payment;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.stream.Collectors;
import vn.truongkinn.classadmin.domain.PaymentOrder;
import vn.truongkinn.classadmin.school.Months;

/**
 * VNPAY PAY 2.1.0 (https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html): tham số sắp theo
 * tên, URL-encode, nối bằng '&amp;', ký HMAC-SHA512. Số tiền gửi đi nhân 100, giờ theo GMT+7.
 */
public class VnpayGateway implements PaymentGateway {
  private static final DateTimeFormatter TIME =
      DateTimeFormatter.ofPattern("yyyyMMddHHmmss").withZone(Months.ZONE);

  private final String tmnCode;
  private final String secret;
  private final String url;
  private final String returnUrl;

  public VnpayGateway(String tmnCode, String secret, String url, String returnUrl) {
    this.tmnCode = tmnCode;
    this.secret = secret;
    this.url = url;
    this.returnUrl = returnUrl;
  }

  @Override
  public String name() {
    return "vnpay";
  }

  @Override
  public String payUrl(PaymentOrder o, String clientIp) {
    Map<String, String> p = new TreeMap<>();
    p.put("vnp_Version", "2.1.0");
    p.put("vnp_Command", "pay");
    p.put("vnp_TmnCode", tmnCode);
    p.put("vnp_Amount", Long.toString(Math.multiplyExact(o.getAmount(), 100L)));
    p.put("vnp_CreateDate", time(o.getCreatedAt()));
    p.put("vnp_ExpireDate", time(o.getExpiresAt()));
    p.put("vnp_CurrCode", "VND");
    p.put("vnp_IpAddr", clientIp);
    p.put("vnp_Locale", "vn");
    p.put("vnp_OrderInfo", "Thanh toan don " + PaymentGateway.reference(o.getId()));
    p.put("vnp_OrderType", "other");
    p.put("vnp_ReturnUrl", returnUrl);
    p.put("vnp_TxnRef", PaymentGateway.reference(o.getId()));
    String query = query(p);
    return url + "?" + query + "&vnp_SecureHash=" + sign(query);
  }

  static String time(Instant at) {
    return TIME.format(at);
  }

  /** Chuỗi để ký, cũng là query string: bỏ giá trị rỗng, sắp theo tên. */
  static String query(Map<String, String> params) {
    return new TreeMap<>(params).entrySet().stream()
        .filter(e -> e.getValue() != null && !e.getValue().isEmpty())
        .map(e -> encode(e.getKey()) + "=" + encode(e.getValue()))
        .collect(Collectors.joining("&"));
  }

  private static String encode(String s) {
    return URLEncoder.encode(s, StandardCharsets.US_ASCII);
  }

  String sign(String data) {
    return Signatures.hmac("HmacSHA512", secret, data.getBytes(StandardCharsets.UTF_8));
  }

  @Override
  public Optional<Notification> verify(Callback c) {
    Map<String, String> p = new TreeMap<>(c.params());
    p.keySet().removeIf(k -> !k.startsWith("vnp_"));
    String received = p.remove("vnp_SecureHash");
    p.remove("vnp_SecureHashType");
    if (!Signatures.matches(sign(query(p)), received) || !tmnCode.equals(p.get("vnp_TmnCode"))) {
      return Optional.empty();
    }
    // Thành công khi cả mã phản hồi lẫn trạng thái giao dịch đều là 00.
    boolean success =
        "00".equals(p.get("vnp_ResponseCode")) && "00".equals(p.get("vnp_TransactionStatus"));
    return Optional.of(
        new Notification(
            PaymentGateway.orderId(p.get("vnp_TxnRef")),
            amount(p.get("vnp_Amount")),
            success,
            p.get("vnp_TransactionNo")));
  }

  /** -1 nếu thiếu, sai dạng hoặc lẻ đồng. */
  private static long amount(String raw) {
    if (raw == null || !raw.matches("\\d{1,15}")) return -1;
    long value = Long.parseLong(raw);
    return value % 100 == 0 ? value / 100 : -1;
  }
}
