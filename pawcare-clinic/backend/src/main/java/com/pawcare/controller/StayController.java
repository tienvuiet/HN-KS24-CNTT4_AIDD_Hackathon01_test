package com.pawcare.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.pawcare.exception.ApiException;
import com.pawcare.model.RescheduleLog;
import com.pawcare.model.Stay;
import com.pawcare.service.StayService;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class StayController {
  private final StayService service;

  public StayController(StayService service) {
    this.service = service;
  }

  @GetMapping("/stays")
  public List<Stay> list(@RequestParam(required = false) String petName,
                         @RequestParam(required = false) String status) {
    return service.list(petName, status);
  }

  @PostMapping("/stays")
  @ResponseStatus(HttpStatus.CREATED)
  public Stay create(@RequestBody JsonNode body) {
    JsonNode nights = field(body, "nights");
    Integer count = nights != null && nights.isIntegralNumber() && nights.canConvertToInt()
        ? nights.intValue() : null;
    return service.create(text(body, "petName"), text(body, "ownerName"), text(body, "kennelType"),
        text(body, "checkInDate"), count);
  }

  @PostMapping("/stays/{id}/cancel")
  public Stay cancel(@PathVariable Long id) {
    return service.cancel(id);
  }

  @PostMapping("/stays/{id}/reschedule")
  public StayService.RescheduleResponse reschedule(@PathVariable Long id, @RequestBody JsonNode body) {
    return service.reschedule(id, text(body, "newDate"));
  }

  @GetMapping("/stays/{id}/history")
  public List<RescheduleLog> history(@PathVariable Long id) {
    return service.history(id);
  }

  @PostMapping("/stays/{id}/complete")
  public Stay complete(@PathVariable Long id, @RequestBody(required = false) JsonNode body) {
    return service.complete(id, text(body, "loyaltyCode"));
  }

  @GetMapping("/reports/daily")
  public StayService.DailyReport report(@RequestParam(required = false) String date) {
    return service.report(date);
  }

  private static JsonNode field(JsonNode body, String name) {
    if (body == null || body.isNull()) {
      return null;
    }
    if (!body.isObject()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Yêu cầu phải là đối tượng JSON");
    }
    return body.get(name);
  }

  private static String text(JsonNode body, String name) {
    JsonNode value = field(body, name);
    if (value == null || value.isNull()) {
      return null;
    }
    if (!value.isTextual()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, name + " phải là chuỗi");
    }
    return value.textValue();
  }
}
