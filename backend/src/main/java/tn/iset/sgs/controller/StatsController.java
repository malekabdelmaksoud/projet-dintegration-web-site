package tn.iset.sgs.controller;

import tn.iset.sgs.entity.*;
import tn.iset.sgs.repository.*;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/stats")
@CrossOrigin(origins = "http://localhost:5173")
public class StatsController {
  private static final List<String> APPLICATION_STATUSES = List.of("BROUILLON", "EN_ATTENTE", "A_COMPLETER", "ACCEPTEE", "REFUSEE");
  private static final List<String> INTERNSHIP_STATUSES = List.of("PREVU", "EN_COURS", "RAPPORT_DEPOSE", "CLOTURE");

  private final CompanyRepository companies;
  private final InternshipOfferRepository offers;
  private final InternshipApplicationRepository applications;
  private final InternshipRepository internships;

  public StatsController(CompanyRepository c, InternshipOfferRepository o,
                         InternshipApplicationRepository a, InternshipRepository i) {
    companies = c; offers = o; applications = a; internships = i;
  }

  @GetMapping
  public Map<String, Object> stats() {
    List<Internship> all = internships.findAll();
    List<InternshipApplication> apps = applications.findAll();

    Map<String, Object> totals = new LinkedHashMap<>();
    totals.put("companies", companies.count());
    totals.put("offers", offers.count());
    totals.put("applications", apps.size());
    totals.put("internships", all.size());

    List<Map<String, Object>> byCompany = all.stream()
        .collect(Collectors.groupingBy(this::companyName, Collectors.counting()))
        .entrySet().stream()
        .sorted(Map.Entry.<String, Long>comparingByValue().reversed().thenComparing(Map.Entry.comparingByKey()))
        .map(e -> Map.<String, Object>of("company", e.getKey(), "count", e.getValue()))
        .toList();

    OptionalDouble avg = all.stream().filter(i -> i.getFinalGrade() != null)
        .mapToDouble(Internship::getFinalGrade).average();

    Map<String, Object> result = new LinkedHashMap<>();
    result.put("totals", totals);
    result.put("applicationsByStatus", countBy(APPLICATION_STATUSES, apps.stream().map(InternshipApplication::getStatus).toList()));
    result.put("internshipsByStatus", countBy(INTERNSHIP_STATUSES, all.stream().map(Internship::getStatus).toList()));
    result.put("internshipsByCompany", byCompany);
    result.put("averageGrade", avg.isPresent()
        ? BigDecimal.valueOf(avg.getAsDouble()).setScale(2, RoundingMode.HALF_UP) : null);
    return result;
  }

  /** Export CSV (séparateur « ; » et BOM UTF-8 pour une ouverture directe dans Excel). */
  @GetMapping(value = "/export.csv", produces = "text/csv")
  public ResponseEntity<byte[]> exportCsv() {
    StringBuilder sb = new StringBuilder("\uFEFFEntreprise;Stagiaire;Email;Sujet;Statut;Convention;Début;Fin;Note finale\n");
    for (Internship i : internships.findAll()) {
      InternshipApplication a = i.getApplication();
      sb.append(String.join(";",
          csv(companyName(i)), csv(a.getStudentName()), csv(a.getStudentEmail()), csv(a.getSubject()),
          csv(i.getStatus()), csv(i.getConventionStatus()), csv(String.valueOf(a.getStartDate())),
          csv(String.valueOf(a.getEndDate())), csv(i.getFinalGrade() == null ? "" : String.valueOf(i.getFinalGrade()))
      )).append('\n');
    }
    return ResponseEntity.ok()
        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"stages.csv\"")
        .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
        .body(sb.toString().getBytes(StandardCharsets.UTF_8));
  }

  private String companyName(Internship i) {
    return i.getApplication().getOffer().getCompany().getName();
  }

  private static Map<String, Long> countBy(List<String> keys, List<String> values) {
    Map<String, Long> counts = new LinkedHashMap<>();
    keys.forEach(k -> counts.put(k, 0L));
    values.forEach(v -> counts.merge(v, 1L, Long::sum));
    return counts;
  }

  /** Échappe un champ CSV et neutralise les formules (=, +, -, @) interprétées par Excel. */
  private static String csv(String value) {
    String v = value == null ? "" : value;
    if (!v.isEmpty() && "=+-@".indexOf(v.charAt(0)) >= 0) v = "'" + v;
    return "\"" + v.replace("\"", "\"\"") + "\"";
  }
}
