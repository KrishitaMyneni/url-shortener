
package dev.urlshortener.worker;

import dev.urlshortener.entity.ClickDaily;
import dev.urlshortener.entity.Link;
import dev.urlshortener.repository.ClickDailyRepository;
import dev.urlshortener.repository.LinkRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.data.redis.connection.stream.Consumer;
import org.springframework.data.redis.connection.stream.MapRecord;
import org.springframework.data.redis.connection.stream.ReadOffset;
import org.springframework.data.redis.connection.stream.RecordId;
import org.springframework.data.redis.connection.stream.StreamOffset;
import org.springframework.data.redis.connection.stream.StreamReadOptions;
import org.springframework.data.redis.core.StreamOperations;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ClickEventWorkerTest {

    @Mock
    private StringRedisTemplate redisTemplate;

    @Mock
    private LinkRepository linkRepository;

    @Mock
    private ClickDailyRepository clickDailyRepository;

    @Mock
    private TransactionTemplate transactionTemplate;

    @Mock
    private StreamOperations<String, Object, Object> streamOperations;

    @Mock
    private MapRecord<String, Object, Object> record;

    @InjectMocks
    private ClickEventWorker worker;

    @BeforeEach
    void setUp() {
        when(redisTemplate.opsForStream()).thenReturn(streamOperations);
    }

    @Test
    void shouldCreateConsumerGroupAndReadEvents() {

        when(streamOperations.createGroup(
                eq("click-events"),
                any(ReadOffset.class),
                eq("click-processors"))).thenReturn("0-0");

        when(streamOperations.read(
                any(Consumer.class),
                any(StreamReadOptions.class),
                any(StreamOffset.class))).thenReturn(List.of());

        assertDoesNotThrow(() -> worker.processClickEvents());

        verify(streamOperations).createGroup(
                eq("click-events"),
                any(ReadOffset.class),
                eq("click-processors"));

        verify(streamOperations).read(
                any(Consumer.class),
                any(StreamReadOptions.class),
                any(StreamOffset.class));

        verifyNoInteractions(linkRepository, clickDailyRepository);
    }

    @Test
    void shouldProcessClickEventAndAcknowledgeIt() {

        LocalDate today = LocalDate.now();

        when(streamOperations.createGroup(
                eq("click-events"),
                any(ReadOffset.class),
                eq("click-processors"))).thenReturn("0-0");

        when(streamOperations.read(
                any(Consumer.class),
                any(StreamReadOptions.class),
                any(StreamOffset.class))).thenReturn(List.of(record));

        when(record.getValue()).thenReturn(Map.of(
                "linkId", "3",
                "clickDate", today.toString()));

        when(record.getId()).thenReturn(RecordId.of("1-0"));

        Link link = new Link();
        link.setCode("myGitHub");
        link.setOriginalUrl("https://github.com");
        link.setClickCount(10L);

        when(linkRepository.findById(3L))
                .thenReturn(Optional.of(link));

        when(clickDailyRepository.findByLinkIdAndClickDate(3L, today))
                .thenReturn(Optional.empty());

        doAnswer(invocation -> {
            java.util.function.Consumer<TransactionStatus> callback = invocation.getArgument(0);

            callback.accept(mock(TransactionStatus.class));

            return null;
        }).when(transactionTemplate).executeWithoutResult(any());

        worker.processClickEvents();

        assertEquals(11L, link.getClickCount());

        verify(linkRepository).save(link);

        verify(clickDailyRepository).save(
                argThat(daily -> daily.getClickCount() == 1L
                        && daily.getClickDate().equals(today)));

        verify(streamOperations).acknowledge(
                "click-events",
                "click-processors",
                RecordId.of("1-0"));
    }
}
