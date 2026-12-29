# Patrimônio

App para acompanhar desempenho e saúde do patrimônio. Fica em `patrimonio/`.

Este repositório tem só o código. Os dados ficam guardados no aparelho de quem usa e não passam por aqui.

## Testes

Ficam em `testes/`, usam só dados inventados e precisam do Node 22.

- `npm install`, `npx playwright install chromium` e `npm test`, dentro de `testes/`, rodam tudo.
- `node testes/compara.js origin/main` abre a versão publicada e a da pasta com os mesmos dados e mostra o que mudou na tela e na leitura dos arquivos.
- `node testes/acaso.js 20` sorteia vinte usos com um leitor que erra e confere se a versão certa conserta os dados.

## Antes de publicar

Rode `node testes/versao.js`. Ele troca a marca em `patrimonio/sw.js`, e é ela que faz o app se atualizar nos aparelhos.
