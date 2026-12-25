# ---- build ----
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B -q package

# ---- run ----
FROM tomcat:10.1-jre17-temurin
RUN rm -rf /usr/local/tomcat/webapps/* \
 && useradd -r -u 10001 travvy && chown -R travvy /usr/local/tomcat
COPY --from=build --chown=travvy /app/target/travvy.war /usr/local/tomcat/webapps/ROOT.war
USER travvy
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s CMD curl -fs http://localhost:8080/ >/dev/null || exit 1
