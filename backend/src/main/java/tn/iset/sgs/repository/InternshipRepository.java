package tn.iset.sgs.repository;

import tn.iset.sgs.entity.Internship;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InternshipRepository extends JpaRepository<Internship, Long> {
  boolean existsByApplicationId(Long applicationId);
}
