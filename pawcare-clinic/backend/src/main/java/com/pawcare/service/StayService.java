package com.pawcare.service;

import com.pawcare.exception.ApiException;
import com.pawcare.model.*;
import com.pawcare.repository.*;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class StayService {
  private static final int MAX_CAPACITY = 4;
  private final StayRepository stays;
  private final RescheduleLogRepository logs;
  private final JdbcTemplate jdbc;
  private final LocalDate today;

  public StayService(StayRepository stays, RescheduleLogRepository logs, JdbcTemplate jdbc,
                     @Value("${pawcare.today}") String today) {
    this.stays = stays;
    this.logs = logs;
    this.jdbc = jdbc;
    this.today = parseDate(today);
  }

  public List<Stay> list(String petName, String status) {
    StayStatus filter = status == null ? null : parseEnum(StayStatus.class, status, "Trạng thái");
    return stays.search(petName == null ? "" : petName.strip(), filter);
  }

  @Transactional(isolation = Isolation.READ_COMMITTED)
  public Stay create(String petName, String ownerName, String kennelType, String checkInDate, Integer nights) {
    String pet = validateName(petName, "Tên thú cưng");
    String owner = validateName(ownerName, "Tên chủ nuôi");
    KennelType type = parseEnum(KennelType.class, kennelType, "Loại chuồng");
    LocalDate date = validateFutureDate(checkInDate);
    if (nights == null || nights < 1 || nights > 30) {
      throw badRequest("Số đêm phải là số nguyên từ 1 đến 30");
    }
    checkCapacity(date, type);
    return stays.save(new Stay(pet, owner, type, date, nights));
  }

  @Transactional(isolation = Isolation.READ_COMMITTED)
  public Stay cancel(Long id) {
    Stay stay = bookedStay(id);
    stay.cancel();
    return stay;
  }

  @Transactional(isolation = Isolation.READ_COMMITTED)
  public RescheduleResponse reschedule(Long id, String rawDate) {
    Stay stay = bookedStay(id);
    LocalDate newDate = validateFutureDate(rawDate);
    LocalDate oldDate = stay.getCheckInDate();
    if (oldDate.equals(newDate)) {
      throw badRequest("Ngày mới phải khác ngày nhận hiện tại");
    }
    if (stay.getRescheduleCount() >= 2) {
      throw conflict("Đã đạt giới hạn 2 lần đổi lịch");
    }
    long daysBefore = ChronoUnit.DAYS.between(today, oldDate);
    if (daysBefore < 0) {
      throw conflict("Đơn đã quá ngày nhận chuồng");
    }
    checkCapacity(newDate, stay.getKennelType());
    int fee = daysBefore == 0 ? percent(stay.getTotalPrice(), 30)
        : daysBefore <= 2 ? percent(stay.getTotalPrice(), 15) : 0;
    stay.reschedule(newDate, fee);
    logs.save(new RescheduleLog(stay, stay.getRescheduleCount(), oldDate, newDate, daysBefore, fee, today));
    return new RescheduleResponse(stay, fee, history(id));
  }

  public List<RescheduleLog> history(Long id) {
    if (!stays.existsById(id)) {
      throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn lưu trú");
    }
    return logs.findByStayIdOrderBySequenceNumberAsc(id);
  }

  @Transactional(isolation = Isolation.READ_COMMITTED)
  public Stay complete(Long id, String loyaltyCode) {
    Stay stay = bookedStay(id);
    int discount = 0;
    if (loyaltyCode != null && !loyaltyCode.isBlank()) {
      if (!loyaltyCode.equals("PAW10") || stay.getNights() < 2) {
        throw badRequest("Mã PAW10 chỉ áp dụng cho đơn từ 2 đêm; mã khác không hợp lệ");
      }
      discount = Math.min(100_000, percent(stay.getTotalPrice(), 10));
    }
    stay.complete(discount);
    return stay;
  }

  public DailyReport report(String rawDate) {
    LocalDate date = parseDate(rawDate);
    List<Stay> completed = stays.findByCheckInDateAndStatus(date, StayStatus.COMPLETED);
    return new DailyReport(date, capacity(date, KennelType.SMALL), capacity(date, KennelType.LARGE),
        completed.size(),
        completed.stream().mapToLong(Stay::getTotalPrice).sum(),
        completed.stream().mapToLong(Stay::getTotalFee).sum(),
        completed.stream().mapToLong(Stay::getDiscount).sum(),
        completed.stream().mapToLong(Stay::getFinalAmount).sum());
  }

  private Capacity capacity(LocalDate date, KennelType type) {
    long used = stays.countByCheckInDateAndKennelTypeAndStatus(date, type, StayStatus.BOOKED);
    return new Capacity(used, MAX_CAPACITY - used, MAX_CAPACITY);
  }

  private void checkCapacity(LocalDate date, KennelType type) {
    // A stable row for each kennel type serializes all capacity-increasing writes of that type.
    jdbc.queryForObject("SELECT kennel_type FROM kennel_capacity_locks WHERE kennel_type = ? FOR UPDATE",
        String.class, type.name());
    if (capacity(date, type).used() >= MAX_CAPACITY) {
      throw conflict("Ngày đã đủ 4 chuồng " + type);
    }
  }

  private Stay bookedStay(Long id) {
    Stay stay = stays.findForUpdate(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn lưu trú"));
    if (stay.getStatus() != StayStatus.BOOKED) {
      throw conflict("Chỉ thao tác được với đơn BOOKED");
    }
    return stay;
  }

  private LocalDate validateFutureDate(String rawDate) {
    LocalDate date = parseDate(rawDate);
    if (date.isBefore(today)) {
      throw badRequest("Ngày nhận chuồng không được trước TODAY");
    }
    return date;
  }

  private static LocalDate parseDate(String rawDate) {
    if (rawDate == null || !rawDate.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}")) {
      throw badRequest("Ngày phải có định dạng YYYY-MM-DD");
    }
    try {
      LocalDate date = LocalDate.parse(rawDate);
      if (date.getYear() < 1000) {
        throw badRequest("Năm phải từ 1000 đến 9999");
      }
      return date;
    } catch (DateTimeParseException exception) {
      throw badRequest("Ngày lịch không hợp lệ");
    }
  }

  private static String validateName(String value, String label) {
    if (value == null || value.isBlank() || value.strip().length() > 100) {
      throw badRequest(label + " phải có từ 1 đến 100 ký tự");
    }
    return value.strip();
  }

  private static <T extends Enum<T>> T parseEnum(Class<T> type, String value, String label) {
    try {
      return Enum.valueOf(type, value);
    } catch (IllegalArgumentException | NullPointerException exception) {
      throw badRequest(label + " không hợp lệ");
    }
  }

  private static int percent(int amount, int rate) {
    return (int) ((amount * (long) rate + 50) / 100);
  }

  private static ApiException badRequest(String message) {
    return new ApiException(HttpStatus.BAD_REQUEST, message);
  }

  private static ApiException conflict(String message) {
    return new ApiException(HttpStatus.CONFLICT, message);
  }

  public record RescheduleResponse(Stay stay, int fee, List<RescheduleLog> history) {}
  public record Capacity(long used, long available, int total) {}
  public record DailyReport(LocalDate date, Capacity small, Capacity large, long completedCount,
                            long totalPrice, long totalFee, long discount, long finalAmount) {}
}
