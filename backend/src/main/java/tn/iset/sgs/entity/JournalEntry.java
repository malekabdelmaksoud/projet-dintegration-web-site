package tn.iset.sgs.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.LocalDate;

/** Entrée hebdomadaire du journal d'activités d'un stagiaire. */
@Entity
public class JournalEntry {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
  private LocalDate weekStart;
  @Column(length = 3000) private String content;
  @Column(length = 1500) private String supervisorComment;
  @JsonIgnore @ManyToOne(optional = false) private Internship internship;

  public Long getId() { return id; }
  public LocalDate getWeekStart() { return weekStart; }
  public void setWeekStart(LocalDate v) { weekStart = v; }
  public String getContent() { return content; }
  public void setContent(String v) { content = v; }
  public String getSupervisorComment() { return supervisorComment; }
  public void setSupervisorComment(String v) { supervisorComment = v; }
  public Internship getInternship() { return internship; }
  public void setInternship(Internship v) { internship = v; }
}
