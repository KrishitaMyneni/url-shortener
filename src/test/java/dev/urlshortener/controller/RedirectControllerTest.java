
package dev.urlshortener.controller;

import dev.urlshortener.config.RateLimitConfig;
import dev.urlshortener.entity.Link;
import dev.urlshortener.repository.LinkRepository;

import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.data.redis.core.StreamOperations;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Duration;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(RedirectController.class)
class RedirectControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private LinkRepository linkRepository;

    @MockitoBean(name = "redisTemplate")
    private RedisTemplate<String, String> redisTemplate;

    @MockitoBean
    private StringRedisTemplate stringRedisTemplate;

    @MockitoBean
    private RateLimitConfig rateLimitConfig;

    @SuppressWarnings("unchecked")
    private ValueOperations<String, String> mockValueOperations() {

        ValueOperations<String, String> valueOperations = mock(ValueOperations.class);

        when(redisTemplate.opsForValue()).thenReturn(valueOperations);

        return valueOperations;
    }

    @SuppressWarnings("unchecked")
    private void mockStreamOperations() {

        StreamOperations<String, Object, Object> streamOperations = mock(StreamOperations.class);

        when(stringRedisTemplate.opsForStream())
                .thenReturn(streamOperations);
    }

    private Bucket createBucket() {

        return Bucket.builder()
                .addLimit(Bandwidth.builder()
                        .capacity(300)
                        .refillIntervally(300, Duration.ofMinutes(1))
                        .build())
                .build();
    }

    @Test
    void shouldRedirectToOriginalUrl() throws Exception {

        Link link = new Link();
        link.setCode("test123");
        link.setOriginalUrl("https://github.com");

        ReflectionTestUtils.setField(link, "id", 1L);

        ValueOperations<String, String> valueOperations = mockValueOperations();

        mockStreamOperations();

        when(rateLimitConfig.resolveRedirectBucket(anyString()))
                .thenReturn(createBucket());

        when(valueOperations.get("test123"))
                .thenReturn("https://github.com");

        when(linkRepository.findByCode("test123"))
                .thenReturn(Optional.of(link));

        mockMvc.perform(get("/test123"))
                .andExpect(status().isFound())
                .andExpect(header().string(
                        "Location", "https://github.com"));
    }

    @Test
    void shouldReturnNotFoundForUnknownCode() throws Exception {

        ValueOperations<String, String> valueOperations = mockValueOperations();

        when(rateLimitConfig.resolveRedirectBucket(anyString()))
                .thenReturn(createBucket());

        when(valueOperations.get("unknown"))
                .thenReturn(null);

        when(linkRepository.findByCode("unknown"))
                .thenReturn(Optional.empty());

        mockMvc.perform(get("/unknown"))
                .andExpect(status().isNotFound());
    }

    @Test
    void shouldRejectRequestWhenRateLimitExceeded() throws Exception {

        Bucket bucket = createBucket();

        for (int i = 0; i < 300; i++) {
            bucket.tryConsume(1);
        }

        when(rateLimitConfig.resolveRedirectBucket(anyString()))
                .thenReturn(bucket);

        mockMvc.perform(get("/test123"))
                .andExpect(status().isTooManyRequests());

        verify(linkRepository, never()).findByCode(anyString());
    }
}
