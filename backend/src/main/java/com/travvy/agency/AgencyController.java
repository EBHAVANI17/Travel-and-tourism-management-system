package com.travvy.agency;

import com.travvy.agency.AgencyDto.*;
import com.travvy.security.AuthUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Agencies are public; writing to one needs an account. */
@RestController
@RequestMapping("/api")
public class AgencyController {
    private final AgencyService agencies;
    private final ChatService chats;

    public AgencyController(AgencyService agencies, ChatService chats) {
        this.agencies = agencies;
        this.chats = chats;
    }

    @GetMapping("/agencies")
    public List<AgencyCard> search(@RequestParam(required = false) String from, @RequestParam(required = false) String to,
                                   @RequestParam(required = false) String name) { return agencies.search(from, to, name); }

    @GetMapping("/agencies/{id}")
    public AgencyPage page(@PathVariable long id) { return agencies.page(id); }

    @PostMapping("/agencies/{id}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Long> write(@AuthenticationPrincipal AuthUser u, @PathVariable long id, @Valid @RequestBody NewMessage m) {
        return Map.of("chatId", chats.write(u.id(), id, m));
    }

    // ---------- messages ----------
    @GetMapping("/chats")
    public List<ChatCard> mine(@AuthenticationPrincipal AuthUser u) { return chats.mine(u.id()); }

    @GetMapping("/chats/unread")
    public Map<String, Integer> unread(@AuthenticationPrincipal AuthUser u) { return Map.of("unread", chats.unread(u.id())); }

    @GetMapping("/chats/{id}")
    public Chat open(@AuthenticationPrincipal AuthUser u, @PathVariable long id) { return chats.open(id, u.id()); }

    @PostMapping("/chats/{id}")
    public Chat send(@AuthenticationPrincipal AuthUser u, @PathVariable long id, @Valid @RequestBody NewMessage m) {
        chats.send(id, u.id(), m);
        return chats.open(id, u.id());
    }

    // ---------- the agency's own page (AGENCY-only in the service; admins have none) ----------
    @GetMapping("/partner/agency")
    public ResponseEntity<AgencyForm> profile(@AuthenticationPrincipal AuthUser u) {
        AgencyForm f = agencies.profile(u.id());
        return f == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(f);
    }

    @PutMapping("/partner/agency")
    public AgencyForm save(@AuthenticationPrincipal AuthUser u, @Valid @RequestBody AgencyForm f) {
        agencies.save(u.id(), f);
        return agencies.profile(u.id());
    }

    // ---------- admin ----------
    @GetMapping("/admin/agencies")
    public List<AdminAgency> all() { return agencies.all(); }

    @PostMapping("/admin/agencies/{id}/verify")
    public Map<String, Boolean> verify(@PathVariable long id) { return Map.of("verified", agencies.toggleVerified(id)); }
}
