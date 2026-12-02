# Como rodar o Lumina

Este guia mostra duas formas de rodar o projeto. A **Opção A (Docker)** é a mais rápida e não exige instalar Java, Tomcat nem banco de dados. A **Opção B (XAMPP + NetBeans)** é o caminho tradicional, bom para quem vai mexer no código.

Endereço do site depois de tudo rodando:

```text
http://localhost:8080/LuminaBackend/index.html
```

---

## Usuários de teste

| Perfil | E-mail | Senha |
| :--- | :--- | :--- |
| Pesquisadora | `ana.costa@usp.br` | `12345678` |
| Pesquisadora | `carla.duarte@unicamp.br` | `12345678` |
| Leitora | `julia.santos@gmail.com` | `12345678` |
| Administrador | `admin@lumina.edu.br` | `admin123` |

---

## Opção A: Docker (recomendada)

### O que você precisa

- Docker Desktop instalado e aberto (https://www.docker.com/products/docker-desktop)
- O MySQL do XAMPP desligado, para não brigar pela porta

### Passo a passo

1. Confira se estes arquivos estão na pasta raiz do projeto (`PRJ04 Lumina`):
   - `Dockerfile`
   - `docker-compose.yml`
   - `.dockerignore`
   - `BD_Físico_Lumina1.2.sql`
   - pastas `frontend` e `backend`
2. Abra um terminal dentro dessa pasta.
3. Rode:

   ```bash
   docker compose up --build
   ```

4. Espere o log do Tomcat mostrar que o servidor iniciou. Na primeira vez demora alguns minutos, porque baixa as imagens e compila o projeto.
5. Abra `http://localhost:8080/LuminaBackend/index.html` no navegador.

### Comandos úteis

```bash
# parar tudo
docker compose down

# apagar o banco e recriar do zero (útil se você mudar o script SQL)
docker compose down -v
docker compose up --build

# ver o que a aplicação está escrevendo no log
docker compose logs -f app
```

### Conectar no banco por fora (Workbench, DBeaver)

- Host: `127.0.0.1`
- Porta: `3307`
- Usuário: `root`
- Senha: em branco
- Banco: `test_lumina`

> O script SQL só roda na primeira vez que o volume do banco é criado. Se alterar o script, use o `docker compose down -v` mostrado acima.

---

## Opção B: XAMPP + NetBeans + Tomcat

### O que você precisa instalar

- JDK 21 ou superior
- XAMPP (só para o MySQL/MariaDB)
- Apache NetBeans (versão recente)
- Apache Tomcat 11 (baixe o zip em https://tomcat.apache.org)

### 1. Ligar o banco de dados

1. Abra o XAMPP Control Panel e clique em **Start** no **MySQL**.
2. Não precisa ligar o Apache do XAMPP, o servidor do projeto é o Tomcat.

**Se o MySQL não subir** e o log tiver a mensagem `Missing MLOG_CHECKPOINT`, os logs do InnoDB estão corrompidos:

1. Feche o XAMPP por completo.
2. Faça uma cópia da pasta `C:\xampp\mysql\data` como segurança.
3. Dentro de `C:\xampp\mysql\data`, apague `ib_logfile0` e `ib_logfile1`.
4. Abra o XAMPP e inicie o MySQL de novo.

### 2. Criar o banco

Pelo MySQL Workbench:

1. Crie uma conexão com host `127.0.0.1`, porta `3306`, usuário `root` e senha em branco.
2. Vá em **File → Open SQL Script** e escolha `BD_Físico_Lumina1.2.sql`.
3. Clique no raio para executar.
4. Atualize a lista de schemas e confira se o `test_lumina` apareceu.

Pelo phpMyAdmin (precisa do Apache ligado só para isso):

1. Abra `http://localhost/phpmyadmin`.
2. Aba **Importar**, escolha o arquivo `.sql`, conjunto de caracteres `utf-8`, e clique em **Importar**.

### 3. Registrar o Tomcat no NetBeans

1. Extraia o zip do Tomcat 11 em um caminho curto, sem espaços nem acentos (exemplo: `C:\tomcat11`).
2. No NetBeans, abra **Window → Services**.
3. Clique com o botão direito em **Servers** e escolha **Add Server**.
4. Selecione **Apache Tomcat or TomEE** e aponte para a pasta que tem `bin`, `conf`, `lib` e `webapps` diretamente dentro dela.
5. Crie um usuário e senha de administrador (pode ser `admin` e `admin`, é só local).

> Se aparecer o erro "Catalina Home folder is not valid", você provavelmente selecionou uma pasta acima ou abaixo da correta. Entre na pasta extraída e veja se `bin` e `conf` estão ali dentro.

### 4. Abrir e rodar o projeto

1. Vá em **File → Open Project** e selecione a pasta `backend`.
2. Se aparecer aviso de referências quebradas, clique com o botão direito no projeto e escolha **Resolve Reference Problems**, apontando para o Tomcat 11.
3. Em **Libraries**, confira se existe o driver `mariadb-java-client`. Se não existir, baixe o jar e use **Add JAR/Folder**.
4. Com o MySQL ligado no XAMPP, clique com o botão direito em **LuminaBackend** e escolha **Run** (ou `F6`).
5. O `build.xml` copia o frontend para dentro do projeto sozinho e sobe o Tomcat.

---

## Problemas comuns

| Problema | O que fazer |
| :--- | :--- |
| Porta 8080 ocupada | Feche o programa que está usando ou troque a porta do Tomcat |
| Porta 3306 ocupada | Pare outro MySQL/MariaDB (services.msc) ou use a Opção A, que usa a 3307 |
| Erro de conexão com o banco | Veja se o MySQL está ligado e se o banco `test_lumina` existe |
| Acentos estranhos | Importe o script SQL como UTF-8 |
| Erro de versão do Java | Confira se o NetBeans e o projeto estão usando JDK 21+ |
| Login não funciona | Confirme que o script SQL foi executado e que a tabela de leitores tem os e-mails de teste |

---

## Configuração do banco no código

A conexão fica em `backend/src/java/lumina/jdbc/ConnectionFactory.java` e usa por padrão:

- URL: `jdbc:mariadb://localhost/test_lumina`
- Usuário: `root`
- Senha: vazia
