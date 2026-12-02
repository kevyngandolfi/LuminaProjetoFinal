-- =============================================================================
-- Lumina - Script Físico do Banco de Dados (MariaDB / MySQL)
-- Projeto: PRJ04 Lumina - Plataforma de Pesquisa Científica Feminina
-- =============================================================================

CREATE DATABASE IF NOT EXISTS test_lumina
    DEFAULT CHARACTER SET utf8mb4
    DEFAULT COLLATE utf8mb4_unicode_ci;

USE test_lumina;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS MENSAGENS_CONTATO;
DROP TABLE IF EXISTS DENUNCIAS;
DROP TABLE IF EXISTS FAVORITOS;
DROP TABLE IF EXISTS ADMINISTRA;
DROP TABLE IF EXISTS REALIZA_LEITORES_DOACOES_COMENTARIOS;
DROP TABLE IF EXISTS ARTIGOS_TAGS;
DROP TABLE IF EXISTS PESQUISADORAS_ARTIGOS;
DROP TABLE IF EXISTS METAS;
DROP TABLE IF EXISTS NOTIFICACOES;
DROP TABLE IF EXISTS DOACOES;
DROP TABLE IF EXISTS COMENTARIOS;
DROP TABLE IF EXISTS ARTIGOS;
DROP TABLE IF EXISTS LEITORES;
DROP TABLE IF EXISTS TAGS;

SET FOREIGN_KEY_CHECKS = 1;

-- -----------------------------------------------------------------------------
-- Tabela: TAGS
-- -----------------------------------------------------------------------------
CREATE TABLE TAGS (
    TAG_ID INTEGER AUTO_INCREMENT PRIMARY KEY,
    TAG_TIPO VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Tabela: LEITORES (Usuários: 'C' = Leitor/Comum, 'P' = Pesquisadora, 'A' = Admin)
-- Situação: 'A' = Ativo, 'I' = Inativo, 'S' = Suspenso
-- -----------------------------------------------------------------------------
CREATE TABLE LEITORES (
    LEI_ID INTEGER AUTO_INCREMENT PRIMARY KEY,
    LEI_NOME VARCHAR(250) NOT NULL,
    LEI_E_MAIL VARCHAR(150) NOT NULL UNIQUE,
    LEI_SENHA VARCHAR(255) NOT NULL,
    LEI_TIPO ENUM('C', 'P', 'A') NOT NULL DEFAULT 'C',
    LEI_SITUACAO ENUM('A', 'I', 'S') NOT NULL DEFAULT 'A',
    PES_LINK_LATTES VARCHAR(255),
    PES_INSTITUICAO VARCHAR(150),
    PES_BIOGRAFIA TEXT,
    PES_ORCID VARCHAR(100),
    PES_FORMACAO VARCHAR(255),
    LEI_FOTO LONGTEXT,
    LEI_MOTIVO_SUSPENSAO VARCHAR(255),
    LEI_TOKEN_RECUPERACAO VARCHAR(100),
    LEI_DATA_CADASTRO DATE DEFAULT (CURRENT_DATE),
    LEITORES_TIPO INT DEFAULT 1,
    FK_TAGS_TAG_ID INTEGER,
    CONSTRAINT FK_LEITORES_2 FOREIGN KEY (FK_TAGS_TAG_ID)
        REFERENCES TAGS (TAG_ID)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Tabela: ARTIGOS
-- -----------------------------------------------------------------------------
CREATE TABLE ARTIGOS (
    ART_ID INTEGER AUTO_INCREMENT PRIMARY KEY,
    ART_TITULO VARCHAR(255) NOT NULL,
    ART_DESCRICAO VARCHAR(500),
    ART_RESUMO TEXT,
    ART_DATA DATE DEFAULT (CURRENT_DATE),
    ART_URL VARCHAR(255),
    ART_PDF LONGBLOB NULL,
    ART_STATUS ENUM('EM_ANDAMENTO', 'CONCLUIDA', 'ENCERRADA') NOT NULL DEFAULT 'EM_ANDAMENTO',
    ART_ARQUIVADO BOOLEAN NOT NULL DEFAULT FALSE,
    ART_LICENCA VARCHAR(50) DEFAULT 'CC BY',
    ART_PALAVRAS_CHAVE VARCHAR(255),
    ART_AUTORAS_NOMES VARCHAR(255),
    ART_VISUALIZACOES INT NOT NULL DEFAULT 0,
    ART_DESTAQUE BOOLEAN NOT NULL DEFAULT FALSE,
    FK_LEITORES_AUTOR_ID INTEGER,
    CONSTRAINT FK_ARTIGOS_AUTOR FOREIGN KEY (FK_LEITORES_AUTOR_ID)
        REFERENCES LEITORES (LEI_ID)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Tabela: COMENTARIOS ('P' = Pendente, 'A' = Aprovado, 'R' = Removido)
-- -----------------------------------------------------------------------------
CREATE TABLE COMENTARIOS (
    COM_ID INTEGER AUTO_INCREMENT PRIMARY KEY,
    COM_DESCRICAO VARCHAR(500) NOT NULL,
    COM_SITUACAO ENUM('P', 'A', 'R') NOT NULL DEFAULT 'A',
    COM_DATA DATETIME DEFAULT CURRENT_TIMESTAMP,
    FK_ARTIGOS_ART_ID INTEGER NOT NULL,
    FK_LEITORES_LEI_ID INTEGER,
    FK_COMENTARIOS_PAI_ID INTEGER NULL,
    CONSTRAINT FK_COMENTARIOS_2 FOREIGN KEY (FK_ARTIGOS_ART_ID)
        REFERENCES ARTIGOS (ART_ID)
        ON DELETE CASCADE,
    CONSTRAINT FK_COMENTARIOS_LEITOR FOREIGN KEY (FK_LEITORES_LEI_ID)
        REFERENCES LEITORES (LEI_ID)
        ON DELETE SET NULL,
    CONSTRAINT FK_COMENTARIOS_PAI FOREIGN KEY (FK_COMENTARIOS_PAI_ID)
        REFERENCES COMENTARIOS (COM_ID)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Tabela: DOACOES
-- -----------------------------------------------------------------------------
CREATE TABLE DOACOES (
    DOA_ID INTEGER AUTO_INCREMENT PRIMARY KEY,
    DOA_VALOR DECIMAL(10,2) NOT NULL,
    DOA_DESCRICAO VARCHAR(255),
    DOA_METODO VARCHAR(30) DEFAULT 'Pix',
    DOA_DATA DATE DEFAULT (CURRENT_DATE),
    FK_ARTIGOS_ART_ID INTEGER NOT NULL,
    FK_LEITORES_LEI_ID INTEGER NULL,
    CONSTRAINT FK_DOACOES_2 FOREIGN KEY (FK_ARTIGOS_ART_ID)
        REFERENCES ARTIGOS (ART_ID)
        ON DELETE CASCADE,
    CONSTRAINT FK_DOACOES_LEITOR FOREIGN KEY (FK_LEITORES_LEI_ID)
        REFERENCES LEITORES (LEI_ID)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Tabela: NOTIFICACOES ('C' = Comentário, 'D' = Doação, 'M' = Meta/Seguidor, 'A' = Artigo)
-- -----------------------------------------------------------------------------
CREATE TABLE NOTIFICACOES (
    NOT_ID INTEGER AUTO_INCREMENT PRIMARY KEY,
    NOT_DESCRICAO VARCHAR(255) NOT NULL,
    NOT_TIPO ENUM('C', 'D', 'M', 'A') NOT NULL DEFAULT 'C',
    NOT_ID_RELACIONAMENTO INTEGER,
    NOT_LIDA BOOLEAN NOT NULL DEFAULT FALSE,
    NOT_DATA DATETIME DEFAULT CURRENT_TIMESTAMP,
    FK_LEITORES_LEI_ID INTEGER,
    CONSTRAINT FK_NOTIFICACOES_LEITOR FOREIGN KEY (FK_LEITORES_LEI_ID)
        REFERENCES LEITORES (LEI_ID)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Tabela: METAS ('A' = Ativa, 'C' = Concluída, 'I' = Inativa)
-- -----------------------------------------------------------------------------
CREATE TABLE METAS (
    MET_ID INTEGER AUTO_INCREMENT PRIMARY KEY,
    MET_TITULO VARCHAR(150) NOT NULL DEFAULT 'Meta de financiamento',
    MET_VALOR DECIMAL(10,2) NOT NULL,
    MET_VALOR_ATUAL DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    MET_DATA DATE,
    MET_SITUACAO ENUM('A', 'C', 'I') NOT NULL DEFAULT 'A',
    FK_LEITORES_LEI_ID INTEGER,
    FK_ARTIGOS_ART_ID INTEGER NOT NULL,
    CONSTRAINT FK_METAS_2 FOREIGN KEY (FK_LEITORES_LEI_ID)
        REFERENCES LEITORES (LEI_ID)
        ON DELETE CASCADE,
    CONSTRAINT FK_METAS_3 FOREIGN KEY (FK_ARTIGOS_ART_ID)
        REFERENCES ARTIGOS (ART_ID)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Tabela: PESQUISADORAS_ARTIGOS
-- -----------------------------------------------------------------------------
CREATE TABLE PESQUISADORAS_ARTIGOS (
    FK_LEITORES_LEI_ID INTEGER,
    FK_ARTIGOS_ART_ID INTEGER,
    CONSTRAINT FK_PESQUISADORAS_ARTIGOS_1 FOREIGN KEY (FK_LEITORES_LEI_ID)
        REFERENCES LEITORES (LEI_ID)
        ON DELETE CASCADE,
    CONSTRAINT FK_PESQUISADORAS_ARTIGOS_2 FOREIGN KEY (FK_ARTIGOS_ART_ID)
        REFERENCES ARTIGOS (ART_ID)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Tabela: ARTIGOS_TAGS
-- -----------------------------------------------------------------------------
CREATE TABLE ARTIGOS_TAGS (
    ATA_ID INTEGER AUTO_INCREMENT PRIMARY KEY,
    FK_TAGS_TAG_ID INTEGER,
    FK_ARTIGOS_ART_ID INTEGER,
    CONSTRAINT FK_ARTIGOS_TAGS_2 FOREIGN KEY (FK_TAGS_TAG_ID)
        REFERENCES TAGS (TAG_ID)
        ON DELETE CASCADE,
    CONSTRAINT FK_ARTIGOS_TAGS_3 FOREIGN KEY (FK_ARTIGOS_ART_ID)
        REFERENCES ARTIGOS (ART_ID)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Tabela: REALIZA_LEITORES_DOACOES_COMENTARIOS
-- -----------------------------------------------------------------------------
CREATE TABLE REALIZA_LEITORES_DOACOES_COMENTARIOS (
    RLD_ID INTEGER AUTO_INCREMENT PRIMARY KEY,
    FK_LEITORES_LEI_ID INTEGER,
    FK_DOACOES_DOA_ID INTEGER NULL,
    FK_COMENTARIOS_COM_ID INTEGER NULL,
    CONSTRAINT FK_REALIZA_LEITORES_DOACOES_COMENTARIOS_1 FOREIGN KEY (FK_LEITORES_LEI_ID)
        REFERENCES LEITORES (LEI_ID)
        ON DELETE CASCADE,
    CONSTRAINT FK_REALIZA_LEITORES_DOACOES_COMENTARIOS_2 FOREIGN KEY (FK_DOACOES_DOA_ID)
        REFERENCES DOACOES (DOA_ID)
        ON DELETE CASCADE,
    CONSTRAINT FK_REALIZA_LEITORES_DOACOES_COMENTARIOS_3 FOREIGN KEY (FK_COMENTARIOS_COM_ID)
        REFERENCES COMENTARIOS (COM_ID)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Tabela: ADMINISTRA
-- -----------------------------------------------------------------------------
CREATE TABLE ADMINISTRA (
    ADM_ID INTEGER AUTO_INCREMENT PRIMARY KEY,
    FK_LEITORES_LEI_ID INTEGER,
    FK_COMENTARIOS_COM_ID INTEGER,
    CONSTRAINT FK_ADMINISTRA_1 FOREIGN KEY (FK_LEITORES_LEI_ID)
        REFERENCES LEITORES (LEI_ID)
        ON DELETE CASCADE,
    CONSTRAINT FK_ADMINISTRA_2 FOREIGN KEY (FK_COMENTARIOS_COM_ID)
        REFERENCES COMENTARIOS (COM_ID)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Tabela: FAVORITOS
-- -----------------------------------------------------------------------------
CREATE TABLE FAVORITOS (
    FAV_ID INTEGER AUTO_INCREMENT PRIMARY KEY,
    FK_LEITORES_LEI_ID INTEGER NOT NULL,
    FK_ARTIGOS_ART_ID INTEGER NOT NULL,
    FAV_DATA DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY UK_FAVORITO (FK_LEITORES_LEI_ID, FK_ARTIGOS_ART_ID),
    CONSTRAINT FK_FAVORITOS_LEITOR FOREIGN KEY (FK_LEITORES_LEI_ID)
        REFERENCES LEITORES (LEI_ID)
        ON DELETE CASCADE,
    CONSTRAINT FK_FAVORITOS_ARTIGO FOREIGN KEY (FK_ARTIGOS_ART_ID)
        REFERENCES ARTIGOS (ART_ID)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Tabela: DENUNCIAS ('P' = Pendente, 'C' = Confirmada, 'F' = Falsa)
-- -----------------------------------------------------------------------------
CREATE TABLE DENUNCIAS (
    DEN_ID INTEGER AUTO_INCREMENT PRIMARY KEY,
    FK_COMENTARIOS_COM_ID INTEGER NOT NULL,
    FK_LEITORES_DENUNCIANTE_ID INTEGER NULL,
    DEN_CATEGORIA VARCHAR(50) NOT NULL DEFAULT 'Conduta imprópria',
    DEN_DESCRICAO VARCHAR(300),
    DEN_SITUACAO ENUM('P', 'C', 'F') NOT NULL DEFAULT 'P',
    DEN_DATA DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT FK_DENUNCIAS_COMENTARIO FOREIGN KEY (FK_COMENTARIOS_COM_ID)
        REFERENCES COMENTARIOS (COM_ID)
        ON DELETE CASCADE,
    CONSTRAINT FK_DENUNCIAS_DENUNCIANTE FOREIGN KEY (FK_LEITORES_DENUNCIANTE_ID)
        REFERENCES LEITORES (LEI_ID)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Tabela: MENSAGENS_CONTATO
-- -----------------------------------------------------------------------------
CREATE TABLE MENSAGENS_CONTATO (
    CON_ID INTEGER AUTO_INCREMENT PRIMARY KEY,
    CON_NOME VARCHAR(100) NOT NULL,
    CON_EMAIL VARCHAR(150) NOT NULL,
    CON_MENSAGEM TEXT NOT NULL,
    CON_DATA DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- CARGA INICIAL DE DADOS (SEED DATA)
-- =============================================================================

INSERT INTO TAGS (TAG_ID, TAG_TIPO) VALUES
(1, 'Sociologia'),
(2, 'Biologia'),
(3, 'Engenharia'),
(4, 'Medicina'),
(5, 'Física'),
(6, 'Química'),
(7, 'Psicologia'),
(8, 'Educação'),
(9, 'Direito'),
(10, 'Economia'),
(11, 'Nutrição'),
(12, 'Enfermagem'),
(13, 'Geologia'),
(14, 'Oceanografia'),
(15, 'Bioinformática'),
(16, 'Microbiologia'),
(17, 'Neurociência'),
(18, 'Ecologia'),
(19, 'Física Médica'),
(20, 'Biotecnologia'),
(21, 'Farmácia'),
(22, 'Ciências Sociais'),
(23, 'Ciências Computacionais');

INSERT INTO LEITORES (
    LEI_ID, LEI_NOME, LEI_E_MAIL, LEI_SENHA, LEI_TIPO, LEI_SITUACAO,
    PES_LINK_LATTES, PES_INSTITUICAO, PES_BIOGRAFIA, PES_ORCID, PES_FORMACAO,
    LEI_MOTIVO_SUSPENSAO, LEI_DATA_CADASTRO, FK_TAGS_TAG_ID
) VALUES
(1, 'Dra. Ana Costa', 'ana.costa@usp.br', '12345678', 'P', 'A',
 'http://lattes.cnpq.br/1234', 'USP',
 'Pesquisadora em sociologia com foco em equidade de gênero na ciência brasileira. Doutora pela USP, com pós-doutorado na Unicamp. Membro do grupo de pesquisa GêneroLab e colaboradora do CNPq desde 2018.',
 '0000-0002-1825-0097', 'Doutorado,USP,Mestrado,São Paulo',
 NULL, '2024-03-12', 1),
(2, 'Julia Santos', 'julia.santos@gmail.com', '12345678', 'C', 'A',
 NULL, 'USP', 'Estudante de graduação em ciências sociais.', NULL, 'Graduação,USP',
 NULL, '2024-08-04', 22),
(3, 'Profa. Carla Duarte', 'carla.duarte@unicamp.br', '12345678', 'P', 'A',
 'http://lattes.cnpq.br/5678', 'UNICAMP',
 'Bióloga, pesquisadora em ecologia e biodiversidade da Mata Atlântica.',
 '0000-0003-1122-3344', 'Doutorado,UNICAMP,Biologia',
 NULL, '2024-01-20', 2),
(4, 'Paulo Ribeiro', 'paulo.r@outlook.com', '12345678', 'C', 'S',
 NULL, NULL, 'Usuário leitor.', NULL, NULL,
 'Conduta imprópria', '2023-11-03', NULL),
(5, 'Dra. Renata Moura', 'renata.moura@fiocruz.br', '12345678', 'P', 'A',
 'http://lattes.cnpq.br/9012', 'Fiocruz',
 'Médica pesquisadora na área de saúde coletiva e sepse.',
 '0000-0001-9988-7766', 'Doutorado,Fiocruz,Medicina',
 NULL, '2024-06-15', 4),
(6, 'Maria Carvalho', 'maria.c@hotmail.com', '12345678', 'C', 'I',
 NULL, NULL, 'Aposentada, leitora ocasional.', NULL, NULL,
 NULL, '2024-02-22', NULL),
(7, 'Dra. Fernanda Lima', 'fernanda.lima@poli.usp.br', '12345678', 'P', 'A',
 'http://lattes.cnpq.br/3456', 'UNICAMP',
 'Pesquisadora em neurociência e proteômica, com foco em biomarcadores de Alzheimer.',
 '0000-0002-4455-6677', 'Doutorado,UNICAMP,Neurociência',
 NULL, '2024-09-09', 17),
(8, 'Dra. Ana Maria Silva', 'anamaria.silva@usp.br', '12345678', 'P', 'A',
 'http://lattes.cnpq.br/7890', 'Instituto de Biociências — USP',
 'Pesquisadora em ciências computacionais e otimização aplicada à saúde pública.',
 '0000-0002-7788-9900', 'Doutorado,USP,Ciências Computacionais',
 NULL, '2024-04-10', 23),
(9, 'Dra. Mariana Souza', 'mariana.souza@ufam.edu.br', '12345678', 'P', 'A',
 'http://lattes.cnpq.br/2345', 'UFAM',
 'Pesquisadora em microbiologia e metagenômica de populações amazônicas.',
 '0000-0003-2233-4455', 'Doutorado,UFAM,Microbiologia',
 NULL, '2024-05-18', 16),
(10, 'Dra. Beatriz Alves', 'beatriz.alves@unb.br', '12345678', 'P', 'A',
 'http://lattes.cnpq.br/6789', 'UnB',
 'Pesquisadora em ecologia e fenologia de espécies endêmicas do Cerrado.',
 '0000-0001-5566-7788', 'Doutorado,UnB,Ecologia',
 NULL, '2024-02-11', 18),
(11, 'Dra. Carla Moreira', 'carla.moreira@ufmg.br', '12345678', 'P', 'A',
 'http://lattes.cnpq.br/4321', 'UFMG',
 'Química pesquisadora em síntese verde de nanopartículas metálicas.',
 '0000-0004-1234-5678', 'Doutorado,UFMG,Química',
 NULL, '2024-03-28', 6),
(12, 'Dra. Sofia Nunes', 'sofia.nunes@ufrj.br', '12345678', 'P', 'A',
 'http://lattes.cnpq.br/8765', 'UFRJ',
 'Pesquisadora em física médica e dosimetria em radioterapia conformacional.',
 '0000-0002-8765-4321', 'Doutorado,UFRJ,Física Médica',
 NULL, '2024-07-01', 19),
(13, 'Admin Geral', 'admin@lumina.edu.br', 'admin123', 'A', 'A',
 NULL, 'Lumina', 'Conta administrativa geral da plataforma Lumina.',
 NULL, NULL, NULL, '2024-01-01', NULL),
(14, 'Matheus Soares', 'matheus.soares@gmail.com', '12345678', 'C', 'A',
 NULL, NULL, 'Apoiador e entusiasta de ciência aberta.', NULL, NULL,
 NULL, '2024-10-05', NULL),
(15, 'João Pereira', 'joao.pereira@gmail.com', '12345678', 'C', 'A',
 NULL, NULL, 'Analista de dados em saúde pública.', NULL, NULL,
 NULL, '2024-11-12', NULL),
(16, 'Lucas Ferreira', 'lucas.ferreira@gmail.com', '12345678', 'C', 'A',
 NULL, NULL, 'Leitor e apoiador de projetos científicos.', NULL, NULL,
 NULL, '2024-12-01', NULL);

INSERT INTO ARTIGOS (
    ART_ID, ART_TITULO, ART_DESCRICAO, ART_RESUMO, ART_DATA, ART_URL,
    ART_STATUS, ART_ARQUIVADO, ART_LICENCA, ART_PALAVRAS_CHAVE,
    ART_AUTORAS_NOMES, ART_VISUALIZACOES, ART_DESTAQUE, FK_LEITORES_AUTOR_ID
) VALUES
(1, 'Algoritmos de Otimização Aplicados à Alocação de Recursos em Saúde Pública',
 'Desenvolvimento e implementação de meta-heurísticas computacionais aplicadas à distribuição estratégica de leitos e insumos hospitalares.',
 'Este estudo apresenta o desenvolvimento e a implementação de meta-heurísticas computacionais aplicadas à distribuição estratégica de leitos e insumos em redes hospitalares regionais. Através de modelagens preditivas, mapeamos gargalos estruturais e propomos soluções escaláveis que reduzem o tempo de espera em situações de alta demanda pandêmica.\n\nA pesquisa foca na equidade de gênero dentro do desenvolvimento científico, utilizando bases públicas para testar os impactos práticos da automação em ambientes de triagem médica ativa.',
 '2026-05-14', 'algoritmos-otimizacao-saude.pdf',
 'EM_ANDAMENTO', FALSE, 'CC BY', 'Otimização,Saúde Pública,Meta-heurísticas,DataSUS',
 'Dra. Ana Maria Silva', 8412, TRUE, 8),

(2, 'Análise transcriptômica diferencial em células tumorais de mama via RNA-Seq de terceira geração',
 'Investigação dos perfis de expressão gênica em resposta a terapias-alvo em linhagens celulares MCF-7.',
 'Investigação dos perfis de expressão gênica em resposta a terapias-alvo em linhagens celulares MCF-7. Este estudo integra análise comparativa entre diferentes condições de tratamento e identifica vias de sinalização diferencialmente ativadas.',
 '2025-05-12', 'analise-transcriptomica-rnaseq.pdf',
 'EM_ANDAMENTO', FALSE, 'CC BY', 'RNA-Seq,câncer de mama,expressão gênica,MCF-7',
 'Dra. Ana Costa', 8412, TRUE, 1),

(3, 'Diversidade do microbioma intestinal em populações amazônicas: caracterização metagenômica comparativa',
 'Caracterização metagenômica comparativa entre comunidades indígenas e urbanas na região Norte.',
 'Caracterização metagenômica comparativa entre comunidades indígenas e urbanas na região Norte. Os resultados indicam diferenças significativas na composição de filos bacterianos associadas a padrões alimentares tradicionais.',
 '2025-05-03', 'microbioma-populacoes-amazonicas.pdf',
 'CONCLUIDA', FALSE, 'CC BY-SA', 'Metagenômica,microbioma,Amazônia,populações indígenas',
 'Dra. Mariana Souza', 5230, TRUE, 9),

(4, 'Identificação de biomarcadores proteicos na doença de Alzheimer precoce por espectrometria de massas',
 'Análise quantitativa por espectrometria de massas em amostras de líquor cefalorraquidiano.',
 'Análise quantitativa por espectrometria de massas em amostras de líquor cefalorraquidiano de pacientes com comprometimento cognitivo leve. Busca por painel de proteínas com valor diagnóstico e prognóstico para Alzheimer.',
 '2025-04-28', 'biomarcadores-proteicos-alzheimer.pdf',
 'EM_ANDAMENTO', FALSE, 'CC BY', 'Proteômica,Alzheimer,biomarcadores,LCR',
 'Dra. Fernanda Lima', 12087, TRUE, 7),

(5, 'Impacto das mudanças climáticas na fenologia de espécies endêmicas do Cerrado brasileiro',
 'Modelagem preditiva baseada em dados de longo prazo coletados em áreas de conservação no Planalto Central.',
 'Modelagem preditiva baseada em dados de longo prazo coletados em áreas de conservação no Planalto Central. Análise de alterações fenológicas em resposta a variações climáticas registradas nos últimos 30 anos.',
 '2025-04-15', 'fenologia-especies-cerrado.pdf',
 'CONCLUIDA', FALSE, 'CC BY', 'Cerrado,fenologia,mudanças climáticas,espécies endêmicas',
 'Dra. Beatriz Alves', 6930, TRUE, 10),

(6, 'Síntese de nanopartículas de prata com atividade antimicrobiana por rotas de biossíntese verde',
 'Avaliação de novas rotas de biossíntese utilizando extratos vegetais da flora brasileira como agentes redutores.',
 'Avaliação de novas rotas de biossíntese utilizando extratos vegetais da flora brasileira como agentes redutores. Caracterização físico-química e testes de atividade antimicrobiana frente a patógenos resistentes.',
 '2025-04-02', 'nanoparticulas-prata-biossintese.pdf',
 'ENCERRADA', FALSE, 'CC BY-NC', 'Nanopartículas,biossíntese verde,antimicrobiano,flora brasileira',
 'Dra. Carla Moreira', 3180, TRUE, 11),

(7, 'Dosimetria de radiação em tratamentos de radioterapia conformacional',
 'Desenvolvimento de metodologia para calibração de sistemas de planejamento em centros oncológicos de menor porte.',
 'Desenvolvimento de metodologia para calibração de sistemas de planejamento em centros oncológicos de menor porte, promovendo maior segurança e precisão radioterápica no SUS.',
 '2025-04-20', 'dosimetria-radioterapia.pdf',
 'EM_ANDAMENTO', FALSE, 'CC BY', 'Física Médica,Radioterapia,Dosimetria,Oncologia',
 'Dra. Sofia Nunes', 2450, TRUE, 12),

(8, 'Representatividade feminina na ciência brasileira',
 'Análise da participação de mulheres em cargos de liderança científica no Brasil nas últimas duas décadas.',
 'Análise da participação de mulheres em cargos de liderança científica no Brasil nas últimas duas décadas, com dados do CNPq e entrevistas regionais com coordenadoras de pós-graduação.',
 '2025-05-12', 'representatividade-feminina-ciencia.pdf',
 'CONCLUIDA', FALSE, 'CC BY', 'gênero,ciência,liderança,CNPq',
 'Dra. Ana Costa', 3200, FALSE, 1),

(9, 'Desigualdade de gênero no mercado de trabalho pós-pandemia',
 'Análise dos dados da PNAD Contínua sobre a recuperação assimétrica de empregos entre homens e mulheres.',
 'Análise dos dados da PNAD Contínua sobre a recuperação assimétrica de empregos entre homens e mulheres no período 2021-2024, destacando o impacto do trabalho de cuidado não remunerado.',
 '2025-01-03', 'desigualdade-genero-pos-pandemia.pdf',
 'EM_ANDAMENTO', FALSE, 'CC BY', 'gênero,mercado de trabalho,PNAD,pós-pandemia',
 'Dra. Ana Costa', 1430, FALSE, 1),

(10, 'Mulheres na liderança universitária: um estudo de caso',
 'Estudo qualitativo sobre trajetórias de reitoras e pró-reitoras em universidades federais brasileiras.',
 'Estudo qualitativo sobre trajetórias de reitoras e pró-reitoras em universidades federais brasileiras entre 2010 e 2022, mapeando barreiras institucionais e conquistas acadêmicas.',
 '2023-07-15', 'mulheres-lideranca-universitaria.pdf',
 'ENCERRADA', FALSE, 'CC BY', 'reitoras,universidades federais,liderança feminina',
 'Dra. Ana Costa', 890, FALSE, 1),

(11, 'Impacto das mudanças climáticas na biodiversidade da Mata Atlântica',
 'Mapeamento de refúgios microclimáticos e conservação de anfíbios ameaçados na Serra do Mar.',
 'Mapeamento de refúgios microclimáticos e conservação de espécies endêmicas na Mata Atlântica, integrando sensoriamento remoto e levantamentos de campo.',
 '2025-02-18', 'mudancas-climaticas-mata-atlantica.pdf',
 'EM_ANDAMENTO', FALSE, 'CC BY', 'Mata Atlântica,biodiversidade,mudanças climáticas',
 'Profa. Carla Duarte', 4120, FALSE, 3),

(12, 'Detecção precoce de sepse via biomarcadores inflamatórios',
 'Validação clínica de painel rápido de citocinas em unidades de terapia intensiva.',
 'Estudo multicêntrico para validação clínica de painel rápido de biomarcadores inflamatórios visando a detecção precoce de sepse em pacientes críticos.',
 '2024-11-20', 'deteccao-precoce-sepse.pdf',
 'EM_ANDAMENTO', FALSE, 'CC BY', 'sepse,biomarcadores,UTI,saúde coletiva',
 'Dra. Renata Moura', 3890, FALSE, 5);

INSERT INTO PESQUISADORAS_ARTIGOS (FK_LEITORES_LEI_ID, FK_ARTIGOS_ART_ID) VALUES
(8, 1), (1, 2), (9, 3), (7, 4), (10, 5), (11, 6), (12, 7), (1, 8), (1, 9), (1, 10), (3, 11), (5, 12);

INSERT INTO ARTIGOS_TAGS (FK_TAGS_TAG_ID, FK_ARTIGOS_ART_ID) VALUES
(23, 1), (4, 1),
(15, 2), (2, 2),
(16, 3), (2, 3),
(17, 4), (4, 4),
(18, 5), (2, 5),
(6, 6),
(19, 7), (5, 7),
(1, 8), (22, 8),
(1, 9), (10, 9),
(1, 10), (8, 10),
(2, 11), (18, 11),
(4, 12);

INSERT INTO METAS (MET_ID, MET_TITULO, MET_VALOR, MET_VALOR_ATUAL, MET_DATA, MET_SITUACAO, FK_LEITORES_LEI_ID, FK_ARTIGOS_ART_ID) VALUES
(1, 'Fase 1: Coleta de Dados e Infraestrutura', 5000.00, 5000.00, '2026-06-30', 'C', 8, 1),
(2, 'Fase 2: Compra de Servidor Dedicado', 10000.00, 6400.00, '2026-09-30', 'A', 8, 1),
(3, 'Fase 3: Publicação Internacional (Taxas)', 4500.00, 1050.00, '2026-12-31', 'A', 8, 1),
(4, 'Sequenciamento RNA-Seq e Reagentes', 5000.00, 3100.00, '2026-08-30', 'A', 1, 2),
(5, 'Insumos de Espectrometria de Massas', 12000.00, 7800.00, '2026-10-15', 'A', 7, 4),
(6, 'Meta de financiamento PNAD & Pesquisa de Campo', 15000.00, 8400.00, '2025-12-31', 'A', 1, 9),
(7, 'Sensoriamento Remoto Mata Atlântica', 8000.00, 4200.00, '2026-07-31', 'A', 3, 11);

INSERT INTO DOACOES (DOA_ID, DOA_VALOR, DOA_DESCRICAO, DOA_METODO, DOA_DATA, FK_ARTIGOS_ART_ID, FK_LEITORES_LEI_ID) VALUES
(1, 150.00, 'Apoio à pesquisa de desigualdade de gênero', 'Pix', '2025-06-08', 9, 2),
(2, 300.00, 'Financiamento da meta PNAD', 'PayPal', '2025-06-05', 9, 4),
(3, 80.00, 'Contribuição via Pix', 'Pix', '2025-06-01', 9, 6),
(4, 200.00, 'Apoio direto ao artigo', 'PayPal', '2025-06-03', 8, 16),
(5, 50.00, 'Incentivo à pesquisa feminina', 'Pix', '2025-05-28', 8, 5),
(6, 500.00, 'Apoio para compra de servidor dedicado', 'Pix', '2026-05-15', 1, 14),
(7, 250.00, 'Apoio à pesquisa em saúde pública', 'Pix', '2026-05-16', 1, 15),
(8, 11700.00, 'Fundo coletivo de apoiadores da pesquisa', 'Pix', '2026-05-10', 1, 2),
(9, 7870.00, 'Apoio acumulado de doadores', 'Pix', '2025-05-20', 9, 14),
(10, 2590.00, 'Apoio acumulado ao artigo', 'Pix', '2025-05-15', 8, 15);

INSERT INTO COMENTARIOS (COM_ID, COM_DESCRICAO, COM_SITUACAO, COM_DATA, FK_ARTIGOS_ART_ID, FK_LEITORES_LEI_ID, FK_COMENTARIOS_PAI_ID) VALUES
(1, 'Excelente pesquisa! Como os dados foram tratados em relação à LGPD?', 'A', '2026-05-15 10:30:00', 1, 14, NULL),
(2, 'Olá Matheus, todos os dados foram anonimizados de acordo com os termos de consentimento. Obrigada pelo apoio!', 'A', '2026-05-15 11:15:00', 1, 8, 1),
(3, 'Os dados de leitos usados são públicos do DataSUS ou de uma base própria?', 'A', '2026-05-16 09:20:00', 1, 15, NULL),
(4, 'Isso é completamente falso e tendencioso. Qualquer pessoa sabe que os dados foram fabricados para a agenda política.', 'P', '2026-05-16 14:00:00', 8, 4, NULL),
(5, 'Buy followers cheap! Limited offer: www.spam-link.com get 10000 followers NOW!!', 'P', '2026-05-15 16:00:00', 12, NULL, NULL),
(6, 'Este trecho foi copiado ipsis litteris do artigo "Climate Change in Brazilian Biomes" publicado em 2022 na Nature.', 'P', '2026-05-14 18:00:00', 11, 16, NULL);

INSERT INTO REALIZA_LEITORES_DOACOES_COMENTARIOS (FK_LEITORES_LEI_ID, FK_DOACOES_DOA_ID, FK_COMENTARIOS_COM_ID) VALUES
(2, 1, NULL),
(4, 2, 4),
(6, 3, NULL),
(16, 4, 6),
(5, 5, NULL),
(14, 6, 1),
(15, 7, 3),
(8, NULL, 2);

INSERT INTO DENUNCIAS (DEN_ID, FK_COMENTARIOS_COM_ID, FK_LEITORES_DENUNCIANTE_ID, DEN_CATEGORIA, DEN_DESCRICAO, DEN_SITUACAO, DEN_DATA) VALUES
(1, 4, 1, 'Conduta imprópria', 'Ataque gratuito e acusação sem provas contra os dados da pesquisa.', 'P', DATE_SUB(NOW(), INTERVAL 3 HOUR)),
(2, 5, 5, 'Spam', 'Link malicioso de venda de seguidores nos comentários.', 'P', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(3, 6, 3, 'Plágio', 'Acusação de plágio a ser verificada pela moderação.', 'P', DATE_SUB(NOW(), INTERVAL 2 DAY));

INSERT INTO FAVORITOS (FK_LEITORES_LEI_ID, FK_ARTIGOS_ART_ID) VALUES
(1, 11),
(1, 12),
(1, 4),
(2, 1),
(2, 8);

INSERT INTO NOTIFICACOES (NOT_ID, NOT_DESCRICAO, NOT_TIPO, NOT_ID_RELACIONAMENTO, NOT_LIDA, NOT_DATA, FK_LEITORES_LEI_ID) VALUES
(1, '<strong>Julia Santos</strong> comentou no seu artigo e aguarda moderação.', 'C', 8, FALSE, DATE_SUB(NOW(), INTERVAL 10 MINUTE), 1),
(2, '<strong>Doação de R$ 150,00</strong> recebida de Julia Santos.', 'D', 9, FALSE, DATE_SUB(NOW(), INTERVAL 43 MINUTE), 1),
(3, '<strong>Profa. Carla Duarte</strong> começou a seguir seu perfil.', 'M', 3, FALSE, DATE_SUB(NOW(), INTERVAL 1 HOUR), 1),
(4, '<strong>Dra. Renata Moura</strong>, que você segue, publicou um novo artigo.', 'A', 12, FALSE, DATE_SUB(NOW(), INTERVAL 5 HOUR), 1),
(5, '<strong>Doação de R$ 80,00</strong> recebida de Maria Carvalho.', 'D', 9, TRUE, DATE_SUB(NOW(), INTERVAL 1 DAY), 1);