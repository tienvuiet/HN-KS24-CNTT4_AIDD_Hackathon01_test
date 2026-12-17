package com.pawcare.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "reschedule_logs", uniqueConstraints = {
    @UniqueConstraint(name = "uk_reschedule_sequence", columnNames = {"stay_id", "sequence_number"})
})
public class RescheduleLog {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "stay_id", nullable = false)
  private Stay stay;
  @Column(nullable = false)
  private int sequenceNumber;
  @Column(nullable = false)
  private LocalDate oldDate;
  @Column(nullable = false)
  private LocalDate newDate;
  @Column(nullable = false)
  private long daysBefore;
  @Column(nullable = false)
  private int fee;
  @Column(nullable = false)
  private LocalDate changedOn;

  protected RescheduleLog() {}

  public RescheduleLog(Stay stay, int sequenceNumber, LocalDate oldDate, LocalDate newDate,
                       long daysBefore, int fee, LocalDate changedOn) {
    this.stay = stay;
    this.sequenceNumber = sequenceNumber;
    this.oldDate = oldDate;
    this.newDate = newDate;
    this.daysBefore = daysBefore;
    this.fee = fee;
    this.changedOn = changedOn;
  }

  public Long getId() { return id; }
  public int getSequenceNumber() { return sequenceNumber; }
  public LocalDate getOldDate() { return oldDate; }
  public LocalDate getNewDate() { return newDate; }
  public long getDaysBefore() { return daysBefore; }
  public int getFee() { return fee; }
  public LocalDate getChangedOn() { return changedOn; }
}
