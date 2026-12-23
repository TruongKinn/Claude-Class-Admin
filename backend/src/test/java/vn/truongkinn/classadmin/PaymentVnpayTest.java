package vn.truongkinn.classadmin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;

@TestPropertySource(properties = {
  "app.payment.provider=vnpay",
  "app.payment.vnpay.tmn-code=TESTTMN1",
  "app.payment.vnpay.secret=test-hash-secret"
})
class PaymentVnpayTest extends IntegrationTest {
  private static String sign(Map<String, String> p) throws Exception {
    String data = new TreeMap<>(p).entrySet().stream()
        .map(e -> e.getKey() + "=" + URLEncoder.encode(e.getValue(), StandardCharsets.US_ASCII))
        .collect(Collectors.joining("&"));
    Mac mac = Mac.getInstance("HmacSHA512");
    mac.init(new SecretKeySpec("test-hash-secret".getBytes(StandardCharsets.UTF_8), "HmacSHA512"));
    return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
  }

  private ResultActions ipn(Map<String, String> params, String hash) throws Exception {
    var req = get("/api/payments/webhook/vnpay");
    params.forEach(req::queryParam);
    req.queryParam("vnp_SecureHash", hash);
    return mvc.perform(req).andExpect(status().isOk());
  }

  private Map<String, String> params(String ref, long amountTimes100) {
    var p = new LinkedHashMap<String, String>();
    p.put("vnp_TmnCode", "TESTTMN1");
    p.put("vnp_TxnRef", ref);
    p.put("vnp_Amount", Long.toString(amountTimes100));
    p.put("vnp_OrderInfo", "Thanh toan don " + ref);
    p.put("vnp_ResponseCode", "00");
    p.put("vnp_TransactionStatus", "00");
    p.put("vnp_TransactionNo", "14000001");
    return p;
  }

  @Test
  void ipnTraDungRspCodeVaKhongCoSandbox() throws Exception {
    String owner = token("chulop2");
    JsonNode order = read(mvc.perform(post("/api/payments/plan").header("Authorization", "Bearer " + owner)
            .header("Idempotency-Key", UUID.randomUUID().toString()))
        .andExpect(status().isCreated())
        .andReturn().getResponse().getContentAsString());
    assertThat(order.get("provider").asString()).isEqualTo("vnpay");
    String url = URLDecoder.decode(order.get("payUrl").asString(), StandardCharsets.US_ASCII);
    String ref = order.get("id").asString().replace("-", "");
    assertThat(url).contains("vnp_Amount=50000000&", "vnp_TxnRef=" + ref, "vnp_SecureHash=");

    var good = params(ref, 50_000_000);
    ipn(good, "ab".repeat(64)).andExpect(jsonPath("$.RspCode").value("97"));
    var unknown = params(UUID.randomUUID().toString().replace("-", ""), 50_000_000);
    ipn(unknown, sign(unknown)).andExpect(jsonPath("$.RspCode").value("01"));
    var cheap = params(ref, 100);
    ipn(cheap, sign(cheap)).andExpect(jsonPath("$.RspCode").value("04"));
    ipn(good, sign(good)).andExpect(jsonPath("$.RspCode").value("00"));
    ipn(good, sign(good)).andExpect(jsonPath("$.RspCode").value("02"));

    mvc.perform(get("/api/payments/" + order.get("id").asString()).header("Authorization", "Bearer " + owner))
        .andExpect(jsonPath("$.status").value("PAID"));
    mvc.perform(post("/api/payments/" + order.get("id").asString() + "/sandbox-complete")
            .header("Authorization", "Bearer " + owner)
            .contentType(MediaType.APPLICATION_JSON).content("{\"success\":true}"))
        .andExpect(status().isNotFound());
    mvc.perform(post("/api/payments/webhook/sandbox").contentType(MediaType.APPLICATION_JSON).content("{}"))
        .andExpect(status().isNotFound());
  }
}
