
package dev.urlshortener.controller;

import dev.urlshortener.config.RateLimitConfig;
import dev.urlshortener.entity.Link;
import dev.urlshortener.repository.LinkRepository;

import io.github.bucket4j.Bucket;
import jakarta.servlet.http.HttpServletRequest;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.time.Duration;
import java.time.LocalDate;
import java.util.Map;

@RestController
public class RedirectController {

    private static final String CLICK_STREAM = "click-events";

    private final LinkRepository linkRepository;
    private final RedisTemplate<String, String> redisTemplate;
    private final StringRedisTemplate stringRedisTemplate;
    private final RateLimitConfig rateLimitConfig;

    public RedirectController(
            LinkRepository linkRepository,
            @Qualifier("redisTemplate") RedisTemplate<String, String> redisTemplate,
            StringRedisTemplate stringRedisTemplate,
            RateLimitConfig rateLimitConfig) {

        this.linkRepository = linkRepository;
        this.redisTemplate = redisTemplate;
        this.stringRedisTemplate = stringRedisTemplate;
        this.rateLimitConfig = rateLimitConfig;
    }

    @GetMapping("/{code}")
    public ResponseEntity<Void> redirect(
            @PathVariable String code,
            HttpServletRequest request) {

        String ipAddress = request.getRemoteAddr();
        System.out.println("REDIRECT REQUEST IP: " + ipAddress);

        Bucket bucket = rateLimitConfig.resolveRedirectBucket(ipAddress);

        System.out.println("REDIRECT TOKENS LEFT: " + bucket.getAvailableTokens());
        if (!bucket.tryConsume(1)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).build();
        }

        String originalUrl = redisTemplate.opsForValue().get(code);

        Link link = linkRepository.findByCode(code)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Short URL not found"));

        if (originalUrl == null) {
            originalUrl = link.getOriginalUrl();

            redisTemplate.opsForValue().set(
                    code,
                    originalUrl,
                    Duration.ofHours(24));
        }

        stringRedisTemplate.opsForStream().add(
                CLICK_STREAM,
                Map.of(
                        "linkId", link.getId().toString(),
                        "clickDate", LocalDate.now().toString()));

        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create(originalUrl))
                .build();
    }
}
