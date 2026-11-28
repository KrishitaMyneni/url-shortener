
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
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Component
@EnableScheduling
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

        if (!groupCreated) {
            try {
                redisTemplate.opsForStream().createGroup(
                        STREAM,
                        ReadOffset.from("0-0"),
                        GROUP);

                groupCreated = true;

            } catch (Exception e) {

                if (e.getMessage() != null
                        && e.getMessage().contains("BUSYGROUP")) {
                    groupCreated = true;
                } else {
                    return;
                }
            }
        }

        List<MapRecord<String, Object, Object>> records = redisTemplate.opsForStream().read(
                Consumer.from(GROUP, CONSUMER),
                StreamReadOptions.empty().count(100),
                StreamOffset.create(
                        STREAM,
                        ReadOffset.lastConsumed()));

        if (records == null || records.isEmpty()) {
            return;
        }

        for (MapRecord<String, Object, Object> record : records) {

            try {
                Map<Object, Object> data = record.getValue();

                Long linkId = Long.parseLong(
                        String.valueOf(data.get("linkId")));

                LocalDate clickDate = LocalDate.parse(
                        String.valueOf(data.get("clickDate")));

                transactionTemplate.executeWithoutResult(status -> {

                    Link link = linkRepository.findById(linkId)
                            .orElseThrow(() -> new RuntimeException("Link not found"));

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

                redisTemplate.opsForStream().acknowledge(
                        STREAM,
                        GROUP,
                        record.getId());

            } catch (Exception e) {
                System.err.println(
                        "CLICK EVENT PROCESSING FAILED: "
                                + e.getMessage());
            }
        }
    }
}
