# Etapa 1: compilar o projeto e gerar o .war
FROM maven:3.9-eclipse-temurin-21 AS build

WORKDIR /app
COPY backend/ ./backend/
COPY frontend/ ./frontend/

# O build.xml do NetBeans copia o frontend pra dentro de web/ sozinho,
# mas aqui o Maven nao faz isso, entao a gente copia na mao antes de empacotar
RUN cp -r frontend/. backend/web/ \
    && cd backend \
    && mvn -q -DskipTests package

# Etapa 2: rodar no Tomcat 11
FROM tomcat:11.0-jdk21-temurin

# Tira os apps de exemplo que vem junto com o Tomcat
RUN rm -rf /usr/local/tomcat/webapps/*

# O nome do war vira o endereco: /LuminaBackend
COPY --from=build /app/backend/target/*.war /usr/local/tomcat/webapps/LuminaBackend.war

EXPOSE 8080
CMD ["catalina.sh", "run"]
