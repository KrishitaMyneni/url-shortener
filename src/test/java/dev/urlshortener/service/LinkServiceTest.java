
package dev.urlshortener.service;

import dev.urlshortener.entity.Link;
import dev.urlshortener.repository.LinkRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LinkServiceTest {

        @Mock
        private LinkRepository linkRepository;

        @InjectMocks
        private LinkService linkService;

        @Test
        void shouldCreateShortLinkWithRandomCode() {

                when(linkRepository.existsByCode(anyString()))
                                .thenReturn(false);

                when(linkRepository.save(any(Link.class)))
                                .thenAnswer(invocation -> invocation.getArgument(0));

                Link result = linkService.createShortLink(
                                "https://www.google.com", null);

                assertNotNull(result);
                assertNotNull(result.getCode());
                assertEquals(7, result.getCode().length());
                assertEquals("https://www.google.com", result.getOriginalUrl());

                verify(linkRepository).save(any(Link.class));
        }

        @Test
        void shouldCreateShortLinkWithCustomCode() {

                when(linkRepository.existsByCode("myTest"))
                                .thenReturn(false);

                when(linkRepository.save(any(Link.class)))
                                .thenAnswer(invocation -> invocation.getArgument(0));

                Link result = linkService.createShortLink(
                                "https://github.com", "myTest");

                assertEquals("myTest", result.getCode());
                assertEquals("https://github.com", result.getOriginalUrl());
        }

        @Test
        void shouldRejectInvalidUrl() {

                assertThrows(IllegalArgumentException.class,
                                () -> linkService.createShortLink("ftp://example.com", null));

                verify(linkRepository, never()).save(any(Link.class));
        }

        @Test
        void shouldRejectDuplicateCustomCode() {

                when(linkRepository.existsByCode("myTest"))
                                .thenReturn(true);

                assertThrows(IllegalArgumentException.class, () -> linkService.createShortLink(
                                "https://github.com", "myTest"));

                verify(linkRepository, never()).save(any(Link.class));
        }

        @Test
        void shouldRejectReservedCustomCode() {

                assertThrows(IllegalArgumentException.class, () -> linkService.createShortLink(
                                "https://github.com", "api"));

                verify(linkRepository, never()).save(any(Link.class));
        }

        @Test
        void shouldRejectLocalhostUrl() {

                assertThrows(IllegalArgumentException.class,
                                () -> linkService.createShortLink(
                                                "http://localhost:8080/test", null));

                verify(linkRepository, never()).save(any(Link.class));
        }

        @Test
        void shouldRejectReservedActuatorCode() {

                assertThrows(IllegalArgumentException.class,
                                () -> linkService.createShortLink(
                                                "https://github.com", "actuator"));

                verify(linkRepository, never()).save(any(Link.class));
        }

        @Test
        void shouldAcceptHttpsUrl() {

                when(linkRepository.existsByCode(anyString()))
                                .thenReturn(false);

                when(linkRepository.save(any(Link.class)))
                                .thenAnswer(invocation -> invocation.getArgument(0));

                Link result = linkService.createShortLink(
                                "https://github.com", null);

                assertEquals("https://github.com", result.getOriginalUrl());
                assertNotNull(result.getCode());
        }

}
