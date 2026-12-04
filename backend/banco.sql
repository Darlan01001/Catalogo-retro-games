-- ============================================================
-- The Arcade Archive — banco de dados (MySQL 8+)
-- Execute este arquivo inteiro no MySQL Workbench ou no terminal:
--   mysql -u root -p < banco.sql
-- ============================================================

SET NAMES utf8mb4; -- garante que os acentos sejam lidos corretamente

DROP DATABASE IF EXISTS arcade_archive;
CREATE DATABASE arcade_archive CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE arcade_archive;

-- Usuários que entram com a conta Google (Firebase Authentication).
-- O uid e o e-mail vêm do ID token verificado no servidor.
CREATE TABLE usuarios (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  firebase_uid VARCHAR(128) NOT NULL UNIQUE,
  email        VARCHAR(255) NOT NULL,
  nome         VARCHAR(150),
  foto_url     VARCHAR(500),
  criado_em    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Recurso principal: jogos do catálogo.
-- usuario_id aponta para quem cadastrou o jogo (o dono do registro).
CREATE TABLE jogos (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  titulo         VARCHAR(150) NOT NULL,
  categoria      VARCHAR(60)  NOT NULL,
  ano            SMALLINT     NOT NULL,
  plataformas    VARCHAR(255) NOT NULL,
  resumo         VARCHAR(500) NOT NULL,
  descricao      TEXT,
  desenvolvedora VARCHAR(100),
  publicadora    VARCHAR(100),
  imagem_url     VARCHAR(500),
  fonte_url      VARCHAR(500),
  usuario_id     INT NOT NULL,
  criado_em      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_jogos_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
);

-- Usuário "curador" dono dos jogos de exemplo (não é uma conta Google real).
INSERT INTO usuarios (id, firebase_uid, email, nome) VALUES
  (1, 'seed-curador', 'curador@arcade-archive.local', 'Curadoria do Arcade Archive');

-- Jogos de exemplo
INSERT INTO jogos (titulo, categoria, ano, plataformas, resumo, descricao, desenvolvedora, publicadora, imagem_url, fonte_url, usuario_id) VALUES
  ('Pac-Man', 'Labirinto', 1980, 'Arcade, Atari 2600, NES, MSX', 'Atravesse o labirinto, recolha pontos e fuja dos fantasmas coloridos.', 'Criado por Toru Iwatani, Pac-Man colocou uma personagem redonda em um labirinto simples e transformou uma ideia fácil de entender em um fenômeno dos fliperamas. A perseguição dos quatro fantasmas muda de ritmo conforme a fase avança.', 'Namco', 'Namco', 'https://thumbnails.libretro.com/Atari%20-%202600/Named_Boxarts/Pac-Man%20(USA).png', 'https://en.wikipedia.org/wiki/Pac-Man', 1),
  ('Space Invaders', 'Tiro espacial', 1978, 'Arcade, Atari 2600, Atari 8-bit, Game Boy', 'Defenda a Terra de fileiras de invasores que descem em ritmo crescente.', 'Desenvolvido por Tomohiro Nishikado, Space Invaders ajudou a popularizar os jogos de tiro nos fliperamas. O movimento dos inimigos acelera à medida que a formação diminui.', 'Taito', 'Taito', 'https://thumbnails.libretro.com/Atari%20-%202600/Named_Boxarts/Space%20Invaders%20(USA).png', 'https://en.wikipedia.org/wiki/Space_Invaders', 1),
  ('Asteroids', 'Tiro espacial', 1979, 'Arcade, Atari 2600, Atari 7800, Windows', 'Pilote uma nave em gravidade zero e sobreviva a um campo de asteroides.', 'Em Asteroids, a nave pode girar, acelerar e disparar em uma tela que conecta suas bordas. Os grandes asteroides se dividem em fragmentos menores quando atingidos.', 'Atari, Inc.', 'Atari, Inc.', 'https://thumbnails.libretro.com/Atari%20-%202600/Named_Boxarts/Asteroids%20(USA).png', 'https://en.wikipedia.org/wiki/Asteroids_(video_game)', 1),
  ('Donkey Kong', 'Plataforma', 1981, 'Arcade, NES, Atari 8-bit, ColecoVision', 'Suba estruturas cheias de obstáculos para alcançar o topo da fase.', 'Donkey Kong introduziu Mario, então chamado Jumpman, em uma sequência de plataformas e obstáculos. O jogo foi criado por Shigeru Miyamoto e se tornou um dos primeiros grandes sucessos da Nintendo nos arcades.', 'Nintendo R&D1', 'Nintendo', 'https://thumbnails.libretro.com/Coleco%20-%20ColecoVision/Named_Boxarts/Donkey%20Kong%20(USA).png', 'https://en.wikipedia.org/wiki/Donkey_Kong_(video_game)', 1),
  ('Frogger', 'Ação e habilidade', 1981, 'Arcade, Atari 2600, Commodore 64, ColecoVision', 'Ajude a personagem a atravessar ruas movimentadas e um rio cheio de perigos.', 'Frogger transforma travessias curtas em um desafio de tempo e precisão. O jogador precisa evitar o tráfego e aproveitar troncos e tartarugas para cruzar o rio.', 'Konami', 'Konami; Sega/Gremlin', 'https://thumbnails.libretro.com/Atari%20-%202600/Named_Boxarts/Frogger%20(USA).png', 'https://en.wikipedia.org/wiki/Frogger', 1),
  ('Galaga', 'Tiro espacial', 1981, 'Arcade, NES, Game Boy, MSX', 'Enfrente formações alienígenas e tente recuperar sua nave capturada.', 'Sucessor de Galaxian, Galaga acrescentou inimigos que mergulham em direção à nave e uma mecânica de captura que permite resgatar e combinar caças.', 'Namco', 'Namco', 'https://thumbnails.libretro.com/Nintendo%20-%20Nintendo%20Entertainment%20System/Named_Boxarts/Galaga%20(USA).png', 'https://en.wikipedia.org/wiki/Galaga', 1),
  ('Tetris', 'Puzzle', 1984, 'Electronika 60, Game Boy, NES, Arcade', 'Encaixe peças que caem para completar linhas antes que a pilha alcance o topo.', 'Alexey Pajitnov criou Tetris em 1984 na Academia Soviética de Ciências. As sete peças geométricas, chamadas tetrominós, precisam ser organizadas para completar linhas e manter o tabuleiro livre.', 'Alexey Pajitnov', 'Vários licenciados', 'https://thumbnails.libretro.com/Nintendo%20-%20Game%20Boy/Named_Boxarts/Tetris%20(World)%20(Rev%201).png', 'https://en.wikipedia.org/wiki/Tetris', 1),
  ('Super Mario Bros.', 'Plataforma', 1985, 'NES, Famicom, Arcade PlayChoice-10', 'Corra e salte por mundos coloridos para resgatar a Princesa Peach.', 'Lançado para o Famicom e o NES, Super Mario Bros. popularizou a exploração lateral em fases conectadas por mundos. A equipe foi liderada por Shigeru Miyamoto e Takashi Tezuka.', 'Nintendo R&D4', 'Nintendo', 'https://thumbnails.libretro.com/Nintendo%20-%20Nintendo%20Entertainment%20System/Named_Boxarts/Super%20Mario%20Bros.%20(World).png', 'https://en.wikipedia.org/wiki/Super_Mario_Bros.', 1),
  ('The Legend of Zelda', 'Ação e aventura', 1986, 'NES, Famicom Disk System', 'Explore Hyrule, encontre equipamentos e reúna fragmentos da Triforce.', 'O primeiro The Legend of Zelda combina exploração em visão superior, segredos e masmorras. No jogo, Link percorre Hyrule em busca dos fragmentos da Triforce da Sabedoria.', 'Nintendo EAD', 'Nintendo', 'https://thumbnails.libretro.com/Nintendo%20-%20Nintendo%20Entertainment%20System/Named_Boxarts/Legend%20of%20Zelda%2C%20The%20(USA).png', 'https://en.wikipedia.org/wiki/The_Legend_of_Zelda_(video_game)', 1),
  ('Sonic the Hedgehog', 'Plataforma', 1991, 'Mega Drive, Sega Genesis, Master System, Game Gear', 'Atravesse zonas em alta velocidade para deter os planos do Dr. Robotnik.', 'A estreia de Sonic no Mega Drive foi construída em torno de velocidade, caminhos alternativos e fases que incentivam o jogador a manter o movimento. O personagem foi desenvolvido pela equipe da Sega liderada por Yuji Naka e Naoto Ohshima.', 'Sega AM8', 'Sega', 'https://thumbnails.libretro.com/Sega%20-%20Mega%20Drive%20-%20Genesis/Named_Boxarts/Sonic%20The%20Hedgehog%20(USA).png', 'https://en.wikipedia.org/wiki/Sonic_the_Hedgehog_(1991_video_game)', 1),
  ('Street Fighter II', 'Luta', 1991, 'Arcade, SNES, Mega Drive, PC Engine', 'Escolha um lutador e dispute combates em diferentes cenários do mundo.', 'Street Fighter II ampliou o jogo de luta competitivo com personagens jogáveis de estilos diferentes, cenários próprios e um conjunto de golpes especiais. A versão original chegou aos arcades em 1991.', 'Capcom', 'Capcom', 'https://thumbnails.libretro.com/Nintendo%20-%20Super%20Nintendo%20Entertainment%20System/Named_Boxarts/Street%20Fighter%20II%20(USA).png', 'https://en.wikipedia.org/wiki/Street_Fighter_II', 1),
  ('Mortal Kombat', 'Luta', 1992, 'Arcade, Mega Drive, SNES, Game Boy', 'Participe de um torneio de luta com personagens e cenários fantásticos.', 'O primeiro Mortal Kombat levou um torneio de artes marciais para os arcades com personagens digitalizados e golpes especiais. O jogo foi criado pela equipe da Midway liderada por Ed Boon e John Tobias.', 'Midway Games', 'Midway Games', 'https://thumbnails.libretro.com/Nintendo%20-%20Super%20Nintendo%20Entertainment%20System/Named_Boxarts/Mortal%20Kombat%20(USA).png', 'https://en.wikipedia.org/wiki/Mortal_Kombat_(1992_video_game)', 1);
