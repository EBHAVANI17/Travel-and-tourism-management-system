package com.travvy.payment;

/** A card/UPI payment provider. Amounts are in paise. */
public interface PaymentGateway {
    String name();

    /** The public key the browser checkout needs (never the secret). */
    String publicKey();

    /** Creates an order the browser checkout will pay. */
    String createOrder(long amountPaise, String receipt) throws Exception;

    /** Checks the signature the checkout returns after a successful payment. */
    boolean checkoutSignatureValid(String orderId, String paymentId, String signature);

    /** Refunds a captured payment in full; returns the refund id. */
    String refund(String paymentId, long amountPaise) throws Exception;
}
