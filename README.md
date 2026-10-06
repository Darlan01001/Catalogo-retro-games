# The Arcade Archive

**Estudante:** Darlan Dias  
**Disciplina:** Desenvolvimento Web  
**Tema:** Catálogo de jogos retrô

## Funcionalidades

- Carrega 12 jogos de `data/games.json` por Fetch API.
- Busca por texto e filtra por gênero ou plataforma sem recarregar a página.
- Abre um modal e consulta `data/details.json` para buscar informações adicionais.
- Exibe estados de carregamento, lista vazia, erro e opção para tentar novamente.
- Alterna entre os temas claro e escuro e salva a preferência no navegador.
- Organiza os cards em layout responsivo com Bootstrap 5.

## Fontes e recursos

- Dados históricos: fontes individuais indicadas no campo `source` de `data/details.json`.
- Capas: [repositório Libretro Thumbnails](https://github.com/libretro-thumbnails/libretro-thumbnails). As artes pertencem aos respectivos titulares.
- Interface: [Bootstrap 5.3.3](https://getbootstrap.com/), [Bootstrap Icons 1.11.3](https://icons.getbootstrap.com/) e fontes [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) e [Space Grotesk](https://fonts.google.com/specimen/Space+Grotesk).

## Executar

Com Python 3 instalado, abra o terminal nesta pasta e execute:

```powershell
py -m http.server 8000
```

Acesse <http://localhost:8000>. Também é possível usar `python -m http.server 8000`. Não abra `index.html` com `file://`: os arquivos JSON são carregados por requisições HTTP. Bootstrap, ícones, fontes e capas requerem conexão com a internet.

## Conferência

1. Abra a página pelo servidor e confira se os 12 cards foram carregados.
2. Busque por `Mario` e teste os filtros de gênero e plataforma.
3. Abra **Ver detalhes** e confira as informações carregadas no modal.
4. Alterne os temas claro e escuro.
5. Pesquise um termo sem correspondência para conferir o estado vazio; limpe a busca para restaurar os jogos.
6. Interrompa o servidor para conferir a mensagem de erro; reinicie-o e use **Tentar novamente**.
7. Repita a conferência em uma tela de celular e em uma tela de computador.

## Arquivos

```text
index.html
css/arcade.css
js/arcade.js
data/games.json
data/details.json
README.md
```
