package vn.truongkinn.classadmin.payment;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import vn.truongkinn.classadmin.domain.PaymentOrder;

class VnpayGatewayTest {
  private final VnpayGateway gateway =
      new VnpayGateway("TESTTMN1", "secret", "https://pay.example/vpcpay.html", "https://app.example/result");

  /** Vector chuẩn RFC 4231, test case 2. */
  @Test
  void hmacDungChuan() {
    byte[] data = "what do ya want for nothing?".getBytes(StandardCharsets.UTF_8);
    assertThat(Signatures.hmac("HmacSHA512", "Jefe", data))
        .isEqualTo("164b7a7bfcf819e2e395fbe73b56e0a387bd64222e831fd610270cd7ea250554"
            + "9758bf75c05a994a6d034f65f8f0e6fdcaeab1a34d4a6b4b636e070a38bce737");
    assertThat(Signatures.hmac("HmacSHA256", "Jefe", data))
        .isEqualTo("5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843");
  }

  @Test
  void taoUrlSapXepVaMaHoaDung() {
    PaymentOrder o = new PaymentOrder();
    o.setId(UUID.fromString("00000000-0000-0000-0000-0000000000ab"));
    o.setAmount(10_000);
    o.setCreatedAt(Instant.parse("2026-01-01T17:00:00Z"));
    o.setExpiresAt(Instant.parse("2026-01-01T17:15:00Z"));
    String ref = "000000000000000000000000000000ab";
    String data = "vnp_Amount=1000000&vnp_Command=pay&vnp_CreateDate=20260102000000&vnp_CurrCode=VND"
        + "&vnp_ExpireDate=20260102001500&vnp_IpAddr=127.0.0.1&vnp_Locale=vn"
        + "&vnp_OrderInfo=Thanh+toan+don+" + ref + "&vnp_OrderType=other"
        + "&vnp_ReturnUrl=https%3A%2F%2Fapp.example%2Fresult&vnp_TmnCode=TESTTMN1"
        + "&vnp_TxnRef=" + ref + "&vnp_Version=2.1.0";
    assertThat(gateway.payUrl(o, "127.0.0.1"))
        .isEqualTo("https://pay.example/vpcpay.html?" + data + "&vnp_SecureHash=" + gateway.sign(data));
  }

  @Test
  void kiemChuKyIpn() {
    Map<String, String> p = new LinkedHashMap<>();
    p.put("vnp_TmnCode", "TESTTMN1");
    p.put("vnp_Amount", "1000000");
    p.put("vnp_OrderInfo", "Thanh toan don");
    p.put("vnp_ResponseCode", "00");
    p.put("vnp_TransactionStatus", "02");
    p.put("vnp_TxnRef", "000000000000000000000000000000ab");
    String hash = gateway.sign(VnpayGateway.query(p));
    p.put("vnp_SecureHash", hash.toUpperCase());
    p.put("vnp_SecureHashType", "HmacSHA512");
    var n = gateway.verify(new PaymentGateway.Callback(p, null, null)).orElseThrow();
    assertThat(n.amount()).isEqualTo(10_000);
    assertThat(n.success()).isFalse(); // trạng thái giao dịch không phải 00
    assertThat(n.orderId()).hasToString("00000000-0000-0000-0000-0000000000ab");

    p.put("vnp_Amount", "100");
    assertThat(gateway.verify(new PaymentGateway.Callback(p, null, null))).isEmpty();
    p.remove("vnp_SecureHash");
    assertThat(gateway.verify(new PaymentGateway.Callback(p, null, null))).isEmpty();
  }
}
