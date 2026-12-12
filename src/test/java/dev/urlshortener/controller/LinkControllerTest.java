
package dev.urlshortener.controller;

import dev.urlshortener.config.RateLimitConfig;
import dev.urlshortener.entity.Link;
import dev.urlshortener.service.LinkService;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(
        value = LinkController.class,
        properties = "app.base-url=https://url-shortener-n9nu.onrender.com")
class LinkControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private LinkService linkService;

    @MockitoBean
    private RateLimitConfig rateLimitConfig;

    @Test
    void shouldCreateShortLink() throws Exception {

        Link link = new Link();
        link.setCode("test123");
        link.setOriginalUrl("https://github.com");

        when(rateLimitConfig.resolveCreateBucket(anyString()))
                .thenReturn(io.github.bucket4j.Bucket.builder()
                        .addLimit(io.github.bucket4j.Bandwidth.builder()
                                .capacity(20)
                                .refillIntervally(20, java.time.Duration.ofMinutes(1))
                                .build())
                        .build());

        when(linkService.createShortLink(
                "https://github.com", null))
                .thenReturn(link);

        mockMvc.perform(post("/api/links")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"url":"https://github.com"}
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("test123"))
                .andExpect(jsonPath("$.originalUrl")
                        .value("https://github.com"))
                .andExpect(jsonPath("$.shortUrl")
                        .value("https://url-shortener-n9nu.onrender.com/test123"));
    }

    @Test
    void shouldRejectInvalidRequest() throws Exception {

        mockMvc.perform(post("/api/links")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"url":""}
                        """))
                .andExpect(status().isBadRequest());

        verify(linkService, never())
                .createShortLink(anyString(), any());
    }
}
