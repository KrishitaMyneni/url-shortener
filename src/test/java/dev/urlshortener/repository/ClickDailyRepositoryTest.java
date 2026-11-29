
package dev.urlshortener.repository;

import dev.urlshortener.entity.ClickDaily;
import dev.urlshortener.entity.Link;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;

import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@Testcontainers
class ClickDailyRepositoryTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres =
            new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private LinkRepository linkRepository;

    @Autowired
    private ClickDailyRepository clickDailyRepository;

    @Test
    void shouldSaveAndFindDailyClicks() {

        Link link = new Link();
        link.setCode("daily1");
        link.setOriginalUrl("https://github.com");

        Link savedLink = linkRepository.save(link);

        LocalDate today = LocalDate.now();

        ClickDaily dailyClick = new ClickDaily();
        dailyClick.setLink(savedLink);
        dailyClick.setClickDate(today);
        dailyClick.setClickCount(5L);

        clickDailyRepository.save(dailyClick);

        ClickDaily found = clickDailyRepository
                .findByLinkIdAndClickDate(savedLink.getId(), today)
                .orElseThrow();

        assertThat(found.getClickCount()).isEqualTo(5L);
        assertThat(found.getClickDate()).isEqualTo(today);
        assertThat(found.getLink().getCode()).isEqualTo("daily1");

        assertThat(clickDailyRepository
                .findByLinkIdOrderByClickDateAsc(savedLink.getId()))
                .hasSize(1);
    }
}
