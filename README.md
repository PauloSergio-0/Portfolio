# Portfolio

Meu portfólio profissional em formato de blog: cada repositório público do GitHub vira uma "publicação" em um card de vidro fosco.

## Funcionalidades

- **Dados ao vivo** pela API do GitHub (perfil, foto, bio e repositórios).
- **Atualização automática**: recarrega a cada 10 min com a página aberta e quando a aba volta ao foco.
- **Fallback em camadas**: API → cache do navegador → lista pré-gerada em [`src/data/fallback.json`](src/data/fallback.json).
- **Filtros** por linguagem e por bibliotecas/frameworks (FastAPI, Flask, Pandas, Spring Boot, React…), busca e ordenação.
- **Modo claro/escuro** com preferência salva.
- **Visual minimalista** com glassmorphism (`backdrop-filter`).
- Google Analytics (eventos de contato, filtros e cliques em projetos).

## Como rodar

```bash
npm install
npm run dev        # desenvolvimento
npm run build      # build de produção em dist/
```

## Personalização

Edite [`src/config.js`](src/config.js): nome, cargo, email, LinkedIn, repositórios ocultos, exibição de forks e intervalo de atualização.

## Lista pré-feita e detecção de bibliotecas

```bash
npm run update-repos                    # sem token (limite de 60 req/h)
GITHUB_TOKEN=seu_token npm run update-repos
```

O script [`scripts/update-fallback.mjs`](scripts/update-fallback.mjs) lê `requirements.txt`, `package.json`, `pom.xml`, `build.gradle`, os `import`s do código e o README de cada repositório para detectar bibliotecas e gerar um resumo. As regras ficam em [`src/lib/libraries.js`](src/lib/libraries.js).

O workflow [`.github/workflows/update-repos.yml`](.github/workflows/update-repos.yml) roda esse script **todo dia** e faz commit quando algo muda, disparando um novo deploy.

## Deploy (Vercel)

Framework: **Vite** · Build: `npm run build` · Output: `dist`.
