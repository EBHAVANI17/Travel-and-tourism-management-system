package com.travvy.notify;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    /** Due messages, locked so that several API instances never send the same one twice. */
    @Query(value = "SELECT * FROM notifications WHERE status = 'PENDING' AND next_attempt_at <= now() "
            + "ORDER BY id LIMIT :limit FOR UPDATE SKIP LOCKED", nativeQuery = true)
    List<Notification> lockDue(int limit);

    List<Notification> findByRecipientOrderByIdAsc(String recipient);
}
