# Build context : le dossier backend/  (Dockerfile path : backend/Dockerfile)

# ---- Étape 1 : compilation avec Maven + JDK 17 ----
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B -q clean package -DskipTests

# ---- Étape 2 : image d'exécution légère (JRE 17) ----
FROM eclipse-temurin:17-jre
WORKDIR /app

# Utilisateur non-root + dossier des rapports déposés
RUN useradd --system --create-home --uid 1001 sgs \
 && mkdir -p /data/uploads/reports \
 && chown -R sgs:sgs /data /app
USER sgs

# Un seul JAR exécutable est produit (le fichier .original n'est pas copié)
COPY --from=build --chown=sgs:sgs /app/target/*.jar /app/app.jar

# Par sécurité, le profil production est actif par défaut : sans lui, H2 serait utilisé.
ENV SPRING_PROFILES_ACTIVE=prod
EXPOSE 8080

# Spring Boot lit le port dans la variable PORT (8080 par défaut)
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
