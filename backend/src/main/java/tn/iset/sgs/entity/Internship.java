package tn.iset.sgs.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.LocalDate;

/** Un stage est créé à partir d'une candidature acceptée. */
@Entity
public class Internship {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
  @OneToOne(optional = false) @JoinColumn(unique = true) private InternshipApplication application;
  private String academicSupervisor;
  private String professionalSupervisor;
  /** PREVU, EN_COURS, RAPPORT_DEPOSE, CLOTURE */
  private String status = "PREVU";
  /** BROUILLON, EN_ATTENTE, VALIDEE, REFUSEE */
  private String conventionStatus = "BROUILLON";
  @Column(length = 1500) private String conventionComment;
  private String reportFileName;
  @JsonIgnore private String reportStoredName;
  private LocalDate reportSubmittedAt;
  private Double finalGrade;

  public Long getId() { return id; }
  public InternshipApplication getApplication() { return application; }
  public void setApplication(InternshipApplication v) { application = v; }
  public String getAcademicSupervisor() { return academicSupervisor; }
  public void setAcademicSupervisor(String v) { academicSupervisor = v; }
  public String getProfessionalSupervisor() { return professionalSupervisor; }
  public void setProfessionalSupervisor(String v) { professionalSupervisor = v; }
  public String getStatus() { return status; }
  public void setStatus(String v) { status = v; }
  public String getConventionStatus() { return conventionStatus; }
  public void setConventionStatus(String v) { conventionStatus = v; }
  public String getConventionComment() { return conventionComment; }
  public void setConventionComment(String v) { conventionComment = v; }
  public String getReportFileName() { return reportFileName; }
  public void setReportFileName(String v) { reportFileName = v; }
  public String getReportStoredName() { return reportStoredName; }
  public void setReportStoredName(String v) { reportStoredName = v; }
  public LocalDate getReportSubmittedAt() { return reportSubmittedAt; }
  public void setReportSubmittedAt(LocalDate v) { reportSubmittedAt = v; }
  public Double getFinalGrade() { return finalGrade; }
  public void setFinalGrade(Double v) { finalGrade = v; }
}
