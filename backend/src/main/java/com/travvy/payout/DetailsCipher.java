package com.travvy.payout;

import com.travvy.config.TravvyProperties;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Optional;

/** Encrypts bank details (AES-256-GCM), tied to the partner so one partner's row can't be copied to another. */
@Component
public class DetailsCipher {
    private final SecretKeySpec key;
    private final SecureRandom random = new SecureRandom();

    public DetailsCipher(PayoutProperties props, TravvyProperties app) {
        String secret = props.detailsKey() == null || props.detailsKey().isBlank() ? app.jwtSecret() : props.detailsKey();
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            key = new SecretKeySpec(mac.doFinal("travvy-payout-details-v1".getBytes(StandardCharsets.UTF_8)), "AES");
        } catch (GeneralSecurityException e) { throw new IllegalStateException(e); }
    }

    String encrypt(long partnerId, String plain) {
        try {
            byte[] iv = new byte[12];
            random.nextBytes(iv);
            byte[] sealed = cipher(Cipher.ENCRYPT_MODE, iv, partnerId).doFinal(plain.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(ByteBuffer.allocate(iv.length + sealed.length).put(iv).put(sealed).array());
        } catch (GeneralSecurityException e) { throw new IllegalStateException(e); }
    }

    /** Empty when the secret has changed since, or the row was tampered with. */
    Optional<String> decrypt(long partnerId, String sealed) {
        try {
            ByteBuffer b = ByteBuffer.wrap(Base64.getDecoder().decode(sealed));
            byte[] iv = new byte[12], body = new byte[b.remaining() - 12];
            b.get(iv).get(body);
            return Optional.of(new String(cipher(Cipher.DECRYPT_MODE, iv, partnerId).doFinal(body), StandardCharsets.UTF_8));
        } catch (GeneralSecurityException | IllegalArgumentException | NegativeArraySizeException e) { return Optional.empty(); }
    }

    private Cipher cipher(int mode, byte[] iv, long partnerId) throws GeneralSecurityException {
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(mode, key, new GCMParameterSpec(128, iv));
        c.updateAAD(("partner:" + partnerId).getBytes(StandardCharsets.UTF_8));
        return c;
    }
}
