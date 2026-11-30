package tn.iset.sgs.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.math.BigDecimal;

/** Grille d'évaluation remplie par un encadrant (notes sur 20). */
@Entity
public class Evaluation {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
  /** ACADEMIQUE ou PROFESSIONNEL */
  private String evaluatorType;
  private int technical;
  private int autonomy;
  private int communication;
  private int report;
  @Column(length = 1500) private String comment;
  @JsonIgnore @ManyToOne(optional = false) private Internship internship;

  /** Moyenne exacte des quatre critères. */
  public BigDecimal getAverage() {
    return BigDecimal.valueOf(technical + autonomy + communication + report)
        .divide(BigDecimal.valueOf(4));
  }

  public Long getId() { return id; }
  public String getEvaluatorType() { return evaluatorType; }
  public void setEvaluatorType(String v) { evaluatorType = v; }
  public int getTechnical() { return technical; }
  public void setTechnical(int v) { technical = v; }
  public int getAutonomy() { return autonomy; }
  public void setAutonomy(int v) { autonomy = v; }
  public int getCommunication() { return communication; }
  public void setCommunication(int v) { communication = v; }
  public int getReport() { return report; }
  public void setReport(int v) { report = v; }
  public String getComment() { return comment; }
  public void setComment(String v) { comment = v; }
  public Internship getInternship() { return internship; }
  public void setInternship(Internship v) { internship = v; }
}
