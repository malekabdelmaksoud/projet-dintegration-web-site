package tn.iset.sgs.repository;

import tn.iset.sgs.entity.JournalEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface JournalEntryRepository extends JpaRepository<JournalEntry, Long> {
  List<JournalEntry> findByInternshipIdOrderByWeekStartDesc(Long internshipId);
}
