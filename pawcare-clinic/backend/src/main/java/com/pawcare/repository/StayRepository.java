package com.pawcare.repository;

import com.pawcare.model.*;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface StayRepository extends JpaRepository<Stay, Long> {
  @Query("""
      select s from Stay s
      where locate(lower(:petName), lower(s.petName)) > 0
      and (:status is null or s.status = :status)
      order by s.id
      """)
  List<Stay> search(@Param("petName") String petName, @Param("status") StayStatus status);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select s from Stay s where s.id = :id")
  Optional<Stay> findForUpdate(@Param("id") Long id);

  long countByCheckInDateAndKennelTypeAndStatus(LocalDate date, KennelType type, StayStatus status);

  List<Stay> findByCheckInDateAndStatus(LocalDate date, StayStatus status);
}
