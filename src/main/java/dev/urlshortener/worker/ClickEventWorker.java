
package dev.urlshortener.worker;

import dev.urlshortener.entity.ClickDaily;
import dev.urlshortener.entity.Link;
import dev.urlshortener.repository.ClickDailyRepository;
import dev.urlshortener.repository.LinkRepository;

import org.springframework.data.redis.connection.stream.Consumer;
import org.springframework.data.redis.connection.stream.MapRecord;
import org.springframework.data.redis.connection.stream.ReadOffset;
import org.springframework.data.redis.connection.stream.StreamOffset;
import org.springframework.data.redis.connection.stream.StreamReadOptions;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Component
public class ClickEventWorker {

    private static final String STREAM = "click-events";
    private static final String GROUP = "click-processors";
    private static final String CONSUMER = "worker-1";

    private final StringRedisTemplate redisTemplate;
    private final LinkRepository linkRepository;
    private final ClickDailyRepository clickDailyRepository;
    private final TransactionTemplate transactionTemplate;

    private boolean groupCreated = false;

    public ClickEventWorker(
            StringRedisTemplate redisTemplate,
            LinkRepository linkRepository,
            ClickDailyRepository clickDailyRepository,
            TransactionTemplate transactionTemplate) {

        this.redisTemplate = redisTemplate;
        this.linkRepository = linkRepository;
        this.clickDailyRepository = clickDailyRepository;
        this.transactionTemplate = transactionTemplate;
    }

    @Scheduled(fixedDelay = 1000)
    public void processClickEvents() {

        // Create the Redis consumer group once.
        if (!groupCreated) {
            try {
                redisTemplate.opsForStream().createGroup(
                        STREAM,
                        ReadOffset.from("0-0"),
                        GROUP);

                groupCreated = true;
                System.out.println("REDIS STREAM GROUP CREATED");

            } catch (Exception e) {

                if (isBusyGroup(e)) {
                    groupCreated = true;
                    System.out.println("REDIS STREAM GROUP ALREADY EXISTS");
                } else {
                    System.err.println("REDIS STREAM GROUP ERROR:");
                    e.printStackTrace();
                    return;
                }
            }
        }

        // Read new click events.
        List<MapRecord<String, Object, Object>> records;

        try {
            records = redisTemplate.opsForStream().read(
                    Consumer.from(GROUP, CONSUMER),
                    StreamReadOptions.empty().count(100),
                    StreamOffset.create(
                            STREAM,
                            ReadOffset.lastConsumed()));

        } catch (Exception e) {
            System.err.println("REDIS STREAM READ ERROR:");
            e.printStackTrace();
            return;
        }

        if (records == null || records.isEmpty()) {
            return;
        }

        // Process each click event.
        for (MapRecord<String, Object, Object> record : records) {

            try {
                Map<Object, Object> data = record.getValue();

                Long linkId = Long.parseLong(
                        String.valueOf(data.get("linkId")));

                LocalDate clickDate = LocalDate.parse(
                        String.valueOf(data.get("clickDate")));

                transactionTemplate.executeWithoutResult(status -> {

                    Link link = linkRepository.findById(linkId)
                            .orElseThrow(() -> new RuntimeException("Link not found: " + linkId));

                    link.setClickCount(link.getClickCount() + 1);
                    linkRepository.save(link);

                    ClickDaily dailyClick = clickDailyRepository
                            .findByLinkIdAndClickDate(linkId, clickDate)
                            .orElseGet(() -> {
                                ClickDaily newClick = new ClickDaily();
                                newClick.setLink(link);
                                newClick.setClickDate(clickDate);
                                newClick.setClickCount(0L);
                                return newClick;
                            });

                    dailyClick.setClickCount(
                            dailyClick.getClickCount() + 1);

                    clickDailyRepository.save(dailyClick);
                });

                // Acknowledge only after successful database processing.
                redisTemplate.opsForStream().acknowledge(
                        STREAM,
                        GROUP,
                        record.getId());

                System.out.println(
                        "CLICK EVENT PROCESSED: " + record.getId());

            } catch (Exception e) {
                System.err.println(
                        "CLICK EVENT PROCESSING FAILED:");
                e.printStackTrace();
            }
        }
    }

    // BUSYGROUP can be nested inside Spring's Redis exception.
    private boolean isBusyGroup(Throwable exception) {

        Throwable cause = exception;

        while (cause != null) {

            if (cause.getMessage() != null
                    && cause.getMessage().contains("BUSYGROUP")) {
                return true;
            }

            cause = cause.getCause();
        }

        return false;
    }
}
