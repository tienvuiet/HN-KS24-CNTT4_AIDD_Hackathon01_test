package com.pawcare.config;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class DatabaseSetup implements ApplicationRunner {
  private final JdbcTemplate jdbc;

  public DatabaseSetup(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  @Override
  public void run(ApplicationArguments args) {
    // Also supports databases initialized with the original starter schema.
    jdbc.execute("CREATE TABLE IF NOT EXISTS kennel_capacity_locks (kennel_type VARCHAR(10) PRIMARY KEY)");
    jdbc.update("INSERT IGNORE INTO kennel_capacity_locks (kennel_type) VALUES ('SMALL'), ('LARGE')");
    jdbc.update("UPDATE stays SET final_amount = total_price + total_fee - discount "
        + "WHERE status = 'COMPLETED' AND final_amount IS NULL");
  }
}
