package vn.truongkinn.classadmin.payment;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import vn.truongkinn.classadmin.domain.PaymentOrder;

/** Cổng thanh toán. Không cổng nào được giữ hay ghi log số thẻ. */
public interface PaymentGateway {
  /** Dữ liệu cổng gửi về: VNPay dùng params, sandbox dùng body kèm chữ ký ở header. */
  record Callback(Map<String, String> params, byte[] body, String signature) {}

  /** Nội dung đã qua kiểm chữ ký. orderId null nếu không nhận ra đơn; amount tính bằng VND. */
  record Notification(UUID orderId, long amount, boolean success, String transactionId) {}

  String name();

  /** Đường dẫn để người trả tiền mở. */
  String payUrl(PaymentOrder order, String clientIp);

  /** Rỗng nếu chữ ký sai hoặc nội dung không đọc được. */
  Optional<Notification> verify(Callback callback);

  /** Mã đơn gửi sang cổng (chỉ chữ và số). */
  static String reference(UUID orderId) {
    return orderId.toString().replace("-", "");
  }

  static UUID orderId(String reference) {
    if (reference == null || !reference.matches("[0-9a-fA-F]{32}")) return null;
    return UUID.fromString(
        reference.replaceFirst("(.{8})(.{4})(.{4})(.{4})(.{12})", "$1-$2-$3-$4-$5"));
  }
}
