package tn.iset.sgs;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.CannotGetJdbcConnectionException;
import org.springframework.transaction.CannotCreateTransactionException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

/**
 * Transforme une base de données injoignable en réponse 503 lisible par l'interface
 * (le champ « message » est affiché par le frontend), sans exposer d'URL ni d'identifiants.
 */
@RestControllerAdvice
public class ApiExceptionHandler {
  private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

  @ExceptionHandler({CannotCreateTransactionException.class, CannotGetJdbcConnectionException.class,
      DataAccessResourceFailureException.class})
  public ResponseEntity<Map<String, String>> databaseUnavailable(Exception ex) {
    log.error("Base de données indisponible : {}", ex.getClass().getSimpleName());
    return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
        .body(Map.of("message", "Base de données momentanément indisponible. Réessayez dans un instant."));
  }
}
