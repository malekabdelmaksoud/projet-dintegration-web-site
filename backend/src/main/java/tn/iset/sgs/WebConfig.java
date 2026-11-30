package tn.iset.sgs;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.Arrays;

/**
 * CORS : autorise l'interface Angular (localhost en développement, domaine Cloudflare Pages en production).
 * Les origines viennent de {@code app.cors.allowed-origins} (variable CORS_ALLOWED_ORIGINS en production).
 * Les jokers sont acceptés, par exemple {@code https://*.sgs.pages.dev} pour les déploiements de prévisualisation.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {
  private final String[] allowedOrigins;

  public WebConfig(@Value("${app.cors.allowed-origins:}") String configured) {
    this.allowedOrigins = Arrays.stream(configured.split(","))
        .map(String::trim)
        .map(o -> o.endsWith("/") ? o.substring(0, o.length() - 1) : o)
        .filter(o -> !o.isEmpty())
        .toArray(String[]::new);
  }

  @Override
  public void addCorsMappings(CorsRegistry registry) {
    registry.addMapping("/api/**")
        .allowedOriginPatterns(allowedOrigins)
        .allowedMethods("GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS")
        .allowedHeaders("*")
        .exposedHeaders("Content-Disposition")
        .maxAge(3600);
  }
}
