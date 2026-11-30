package tn.iset.sgs.controller;

import tn.iset.sgs.entity.*;
import tn.iset.sgs.repository.*;
import tn.iset.sgs.service.InternshipService;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173")
public class StageController {
  private final InternshipService service;

  public StageController(InternshipService service) { this.service = service; }

  @GetMapping("/internships") public List<Internship> all() { return service.findAll(); }
  @GetMapping("/internships/{id}") public Internship one(@PathVariable Long id) { return service.get(id); }

  @PostMapping("/internships/from-application/{applicationId}")
  public Internship create(@PathVariable Long applicationId) { return service.createFromApplication(applicationId); }

  @PatchMapping("/internships/{id}/supervisors")
  public Internship supervisors(@PathVariable Long id, @RequestBody SupervisorsInput in) {
    return service.setSupervisors(id, in.academic(), in.professional());
  }

  @PatchMapping("/internships/{id}/convention")
  public Internship convention(@PathVariable Long id, @RequestBody ConventionInput in) {
    return service.decideConvention(id, in.status(), in.comment());
  }

  @PostMapping("/internships/{id}/advance")
  public Internship advance(@PathVariable Long id) { return service.advance(id); }

  // --- Journal d'activités ---
  @GetMapping("/internships/{id}/journal")
  public List<JournalEntry> journal(@PathVariable Long id) { return service.journal(id); }

  @PostMapping("/internships/{id}/journal")
  public JournalEntry addJournal(@PathVariable Long id, @RequestBody JournalInput in) {
    return service.addJournal(id, in.weekStart(), in.content());
  }

  @PatchMapping("/journal/{entryId}/comment")
  public JournalEntry comment(@PathVariable Long entryId, @RequestBody CommentInput in) {
    return service.commentJournal(entryId, in.comment());
  }

  // --- Rapport ---
  @PostMapping(value = "/internships/{id}/report", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  public Internship uploadReport(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
    return service.storeReport(id, file);
  }

  @GetMapping("/internships/{id}/report")
  public ResponseEntity<Resource> downloadReport(@PathVariable Long id) {
    Internship i = service.get(id);
    Resource file = new FileSystemResource(service.reportPath(id));
    return ResponseEntity.ok()
        .header(HttpHeaders.CONTENT_DISPOSITION,
            ContentDisposition.attachment().filename(i.getReportFileName(), StandardCharsets.UTF_8).build().toString())
        .contentType(MediaType.APPLICATION_OCTET_STREAM)
        .body(file);
  }

  // --- Évaluation ---
  @GetMapping("/internships/{id}/evaluations")
  public List<Evaluation> evaluations(@PathVariable Long id) { return service.evaluations(id); }

  @PostMapping("/internships/{id}/evaluations")
  public Evaluation evaluate(@PathVariable Long id, @RequestBody InternshipService.EvaluationInput in) {
    return service.evaluate(id, in);
  }

  public record SupervisorsInput(String academic, String professional) {}
  public record ConventionInput(String status, String comment) {}
  public record JournalInput(LocalDate weekStart, String content) {}
  public record CommentInput(String comment) {}
}
