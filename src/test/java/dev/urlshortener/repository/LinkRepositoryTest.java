package dev.urlshortener.repository;

import dev.urlshortener.entity.Link;
import dev.urlshortener.repository.LinkRepository;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@Testcontainers
class LinkRepositoryTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private LinkRepository linkRepository;

    @Test
    void shouldSaveAndFindLinkByCode() {
        Link link = new Link();
        link.setCode("test123");
        link.setOriginalUrl("https://github.com");

        linkRepository.save(link);

        Link found = linkRepository.findByCode("test123")
                .orElseThrow();

        assertThat(found.getCode()).isEqualTo("test123");
        assertThat(found.getOriginalUrl())
                .isEqualTo("https://github.com");
        assertThat(found.getClickCount()).isZero();
    }
}
