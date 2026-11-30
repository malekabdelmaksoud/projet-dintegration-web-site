package tn.iset.sgs.service;

import tn.iset.sgs.entity.*;
import tn.iset.sgs.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Service
@Transactional
public class InternshipService {
  /** Pondération de la note finale (à rendre paramétrable par département dans une version ultérieure). */
  private static final BigDecimal ACADEMIC_WEIGHT = new BigDecimal("0.60");
  private static final BigDecimal PROFESSIONAL_WEIGHT = new BigDecimal("0.40");
  private static final long MAX_REPORT_BYTES = 10L * 1024 * 1024;
  private static final Set<String> REPORT_EXTENSIONS = Set.of("pdf", "doc", "docx");
  private final Path reportDir;

  public record EvaluationInput(String evaluatorType, Integer technical, Integer autonomy,
                                Integer communication, Integer report, String comment) {}

  private final InternshipRepository internships;
  private final InternshipApplicationRepository applications;
  private final JournalEntryRepository journal;
  private final EvaluationRepository evaluations;

  public InternshipService(InternshipRepository internships, InternshipApplicationRepository applications,
                           JournalEntryRepository journal, EvaluationRepository evaluations,
                           @Value("${app.upload.dir:uploads/reports}") String uploadDir) {
    this.internships = internships;
    this.applications = applications;
    this.journal = journal;
    this.evaluations = evaluations;
    this.reportDir = Path.of(uploadDir);
  }

  // ---------- Lecture ----------

  @Transactional(readOnly = true)
  public List<Internship> findAll() { return internships.findAll(); }

  @Transactional(readOnly = true)
  public Internship get(Long id) {
    return internships.findById(id)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Stage introuvable"));
  }

  // ---------- Création et encadrants ----------

  public Internship createFromApplication(Long applicationId) {
    InternshipApplication a = applications.findById(applicationId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Candidature introuvable"));
    if (!"ACCEPTEE".equals(a.getStatus()))
      throw bad("Seule une candidature acceptée peut devenir un stage.");
    if (internships.existsByApplicationId(applicationId))
      throw bad("Un stage existe déjà pour cette candidature.");
    Internship i = new Internship();
    i.setApplication(a);
    return internships.save(i);
  }

  public Internship setSupervisors(Long id, String academic, String professional) {
    Internship i = get(id);
    if ("CLOTURE".equals(i.getStatus())) throw bad("Le stage est clôturé.");
    i.setAcademicSupervisor(blank(academic) ? null : academic.trim());
    i.setProfessionalSupervisor(blank(professional) ? null : professional.trim());
    return internships.save(i);
  }

  // ---------- Convention ----------

  public Internship decideConvention(Long id, String status, String comment) {
    Internship i = get(id);
    String current = i.getConventionStatus();
    String next = status == null ? "" : status;
    switch (next) {
      case "EN_ATTENTE" -> {
        if (!List.of("BROUILLON", "REFUSEE").contains(current))
          throw bad("La convention ne peut pas être soumise dans son état actuel.");
      }
      case "VALIDEE", "REFUSEE" -> {
        if (!"EN_ATTENTE".equals(current))
          throw bad("Seule une convention en attente peut être validée ou refusée.");
        if ("REFUSEE".equals(next) && blank(comment))
          throw bad("Un motif est obligatoire pour refuser la convention.");
      }
      default -> throw bad("Statut de convention invalide.");
    }
    i.setConventionStatus(next);
    i.setConventionComment("REFUSEE".equals(next) ? comment.trim() : null);
    return internships.save(i);
  }

  // ---------- Cycle de vie ----------

  public Internship advance(Long id) {
    Internship i = get(id);
    switch (i.getStatus()) {
      case "PREVU" -> {
        if (!"VALIDEE".equals(i.getConventionStatus()))
          throw bad("La convention doit être validée avant le début du stage.");
        i.setStatus("EN_COURS");
      }
      case "EN_COURS" -> throw bad("Le stage passe à « Rapport déposé » dès que l'étudiant dépose son rapport.");
      case "RAPPORT_DEPOSE" -> {
        if (i.getFinalGrade() == null)
          throw bad("Les évaluations académique et professionnelle sont requises avant la clôture.");
        i.setStatus("CLOTURE");
      }
      default -> throw bad("Ce stage est déjà clôturé.");
    }
    return internships.save(i);
  }

  // ---------- Journal d'activités ----------

  @Transactional(readOnly = true)
  public List<JournalEntry> journal(Long internshipId) {
    get(internshipId);
    return journal.findByInternshipIdOrderByWeekStartDesc(internshipId);
  }

  public JournalEntry addJournal(Long internshipId, LocalDate weekStart, String content) {
    Internship i = get(internshipId);
    if (!"EN_COURS".equals(i.getStatus()))
      throw bad("Le journal n'est ouvert que pendant le stage (statut « En cours »).");
    if (weekStart == null || blank(content)) throw bad("La semaine et le contenu sont obligatoires.");
    JournalEntry e = new JournalEntry();
    e.setInternship(i);
    e.setWeekStart(weekStart);
    e.setContent(content.trim());
    return journal.save(e);
  }

  public JournalEntry commentJournal(Long entryId, String comment) {
    JournalEntry e = journal.findById(entryId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Entrée introuvable"));
    if (blank(comment)) throw bad("Le commentaire ne peut pas être vide.");
    e.setSupervisorComment(comment.trim());
    return journal.save(e);
  }

  // ---------- Rapport de stage ----------

  public Internship storeReport(Long id, MultipartFile file) {
    Internship i = get(id);
    if (!List.of("EN_COURS", "RAPPORT_DEPOSE").contains(i.getStatus()))
      throw bad("Le rapport ne peut être déposé que pendant le stage.");
    if (file == null || file.isEmpty()) throw bad("Aucun fichier reçu.");
    if (file.getSize() > MAX_REPORT_BYTES) throw bad("Le fichier dépasse 10 Mo.");

    String original = StringUtils.getFilename(StringUtils.cleanPath(
        file.getOriginalFilename() == null ? "" : file.getOriginalFilename()));
    String ext = StringUtils.getFilenameExtension(original);
    if (ext == null || !REPORT_EXTENSIONS.contains(ext.toLowerCase()))
      throw bad("Format accepté : PDF, DOC ou DOCX.");

    String stored = "internship-" + id + "-" + System.currentTimeMillis() + "." + ext.toLowerCase();
    try {
      Files.createDirectories(reportDir);
      Files.copy(file.getInputStream(), reportDir.resolve(stored), StandardCopyOption.REPLACE_EXISTING);
      if (i.getReportStoredName() != null) Files.deleteIfExists(reportDir.resolve(i.getReportStoredName()));
    } catch (IOException ex) {
      throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Enregistrement du fichier impossible.");
    }
    i.setReportFileName(original);
    i.setReportStoredName(stored);
    i.setReportSubmittedAt(LocalDate.now());
    if ("EN_COURS".equals(i.getStatus())) i.setStatus("RAPPORT_DEPOSE");
    return internships.save(i);
  }

  @Transactional(readOnly = true)
  public Path reportPath(Long id) {
    Internship i = get(id);
    if (i.getReportStoredName() == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Aucun rapport déposé");
    Path p = reportDir.resolve(i.getReportStoredName());
    if (!Files.exists(p)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Fichier introuvable");
    return p;
  }

  // ---------- Évaluation et note finale ----------

  @Transactional(readOnly = true)
  public List<Evaluation> evaluations(Long internshipId) {
    get(internshipId);
    return evaluations.findByInternshipId(internshipId);
  }

  public Evaluation evaluate(Long internshipId, EvaluationInput in) {
    Internship i = get(internshipId);
    if (!"RAPPORT_DEPOSE".equals(i.getStatus()))
      throw bad("L'évaluation est possible une fois le rapport déposé et tant que le stage n'est pas clôturé.");
    if (in.evaluatorType() == null || !List.of("ACADEMIQUE", "PROFESSIONNEL").contains(in.evaluatorType()))
      throw bad("Type d'évaluateur invalide.");
    for (Integer score : new Integer[]{in.technical(), in.autonomy(), in.communication(), in.report()})
      if (score == null || score < 0 || score > 20) throw bad("Chaque note doit être comprise entre 0 et 20.");

    Evaluation e = evaluations.findByInternshipIdAndEvaluatorType(internshipId, in.evaluatorType())
        .orElseGet(Evaluation::new);
    e.setInternship(i);
    e.setEvaluatorType(in.evaluatorType());
    e.setTechnical(in.technical());
    e.setAutonomy(in.autonomy());
    e.setCommunication(in.communication());
    e.setReport(in.report());
    e.setComment(blank(in.comment()) ? null : in.comment().trim());
    e = evaluations.save(e);
    recomputeFinalGrade(i);
    return e;
  }

  /** Note finale = 60 % académique + 40 % professionnel, arrondie à deux décimales. */
  private void recomputeFinalGrade(Internship i) {
    Optional<Evaluation> academic = evaluations.findByInternshipIdAndEvaluatorType(i.getId(), "ACADEMIQUE");
    Optional<Evaluation> professional = evaluations.findByInternshipIdAndEvaluatorType(i.getId(), "PROFESSIONNEL");
    if (academic.isPresent() && professional.isPresent()) {
      BigDecimal grade = academic.get().getAverage().multiply(ACADEMIC_WEIGHT)
          .add(professional.get().getAverage().multiply(PROFESSIONAL_WEIGHT))
          .setScale(2, RoundingMode.HALF_UP);
      i.setFinalGrade(grade.doubleValue());
      internships.save(i);
    }
  }

  // ---------- Outils ----------

  private static boolean blank(String s) { return s == null || s.isBlank(); }

  private static ResponseStatusException bad(String message) {
    return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
  }
}
