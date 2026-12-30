# Patrimônio

App para acompanhar desempenho e saúde do patrimônio. Fica em `patrimonio/`.

Este repositório tem só o código. Os dados ficam guardados no aparelho de quem usa e não passam por aqui.

## Atualizar pela IA

Em Ajustes, a pessoa copia as instruções para a IA dela e cola a resposta de volta. O app mostra cada mudança e só grava depois do ok. Nada passa por servidor.

A resposta é um texto que começa com `PATRIMONIO` e tem uma mudança por linha, com os campos separados por ponto e vírgula. O mesmo texto pode vir em um link, depois de `#ia=`. O formato completo está em `instrIa`, no `patrimonio/app.js`.

## Testes

Ficam em `testes/`, usam só dados inventados e precisam do Node 22.

- `npm install`, `npx playwright install chromium` e `npm test`, dentro de `testes/`, rodam tudo.
- `node testes/compara.js origin/main` abre a versão publicada e a da pasta com os mesmos dados e mostra o que mudou na tela e na leitura dos arquivos.
- `node testes/acaso.js 20` sorteia vinte usos com um leitor que erra e confere se a versão certa conserta os dados.

## Antes de publicar

Rode `node testes/versao.js`. Ele troca a marca em `patrimonio/sw.js`, e é ela que faz o app se atualizar nos aparelhos.
