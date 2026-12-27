package com.travvy.payment;

import com.travvy.notify.Notifier;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Signatures checked against values computed independently (Python's hmac module). */
class HmacTest {
    @Test
    void checkoutSignatureMatchesRazorpayScheme() {
        var gw = new RazorpayGateway("rzp_test_key", "test_secret_123");
        String sig = "eab16fd05960997216354fdf0a8961abd9f098420059cfbe1b37104e60ddcbce";
        assertThat(gw.checkoutSignatureValid("order_9A33XWu170gUtm", "pay_29QQoUBi66xm2f", sig)).isTrue();
        assertThat(gw.checkoutSignatureValid("order_9A33XWu170gUtm", "pay_29QQoUBi66xm2f", sig.toUpperCase())).isTrue();
        assertThat(gw.checkoutSignatureValid("order_9A33XWu170gUtm", "pay_OTHER", sig)).isFalse();
        assertThat(gw.checkoutSignatureValid("order_9A33XWu170gUtm", "pay_29QQoUBi66xm2f", null)).isFalse();
    }

    @Test
    void webhookSignatureIsOverTheRawBody() {
        assertThat(Hmac.matches("{\"event\":\"payment.captured\"}", "whsec", "4673dd707ef4c41b987cb7fefe1583142dc702388c93145b7814b9ad3d3c183e")).isTrue();
        assertThat(Hmac.matches("{\"event\": \"payment.captured\"}", "whsec", "4673dd707ef4c41b987cb7fefe1583142dc702388c93145b7814b9ad3d3c183e")).isFalse();
        assertThat(Hmac.matches("x", "", "anything")).isFalse();
    }

    @Test
    void demoGatewaySignsLikeRazorpay() {
        var demo = new DemoGateway("s3cret");
        String[] paid = demo.pay("order_demo_1");
        assertThat(demo.checkoutSignatureValid("order_demo_1", paid[0], paid[1])).isTrue();
        assertThat(demo.checkoutSignatureValid("order_demo_2", paid[0], paid[1])).isFalse();
    }

    @Test
    void indianPhoneNumbersBecomeE164() {
        assertThat(Notifier.phone("98765 43210")).isEqualTo("+919876543210");
        assertThat(Notifier.phone("098765-43210")).isEqualTo("+919876543210");
        assertThat(Notifier.phone("+91 98765 43210")).isEqualTo("+919876543210");
        assertThat(Notifier.phone("919876543210")).isEqualTo("+919876543210");
        assertThat(Notifier.phone("+44 20 7946 0958")).isEqualTo("+442079460958");
        assertThat(Notifier.phone("12345")).isNull(); // not a phone number: no SMS
        assertThat(Notifier.phone(null)).isNull();
    }
}
