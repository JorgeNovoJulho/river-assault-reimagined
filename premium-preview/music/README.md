# Envio de novas músicas — RiverStorm

**Envie as músicas nesta pasta, na branch `riverstorm-release`:**
`public/music/`

Link direto: https://github.com/JorgeNovoJulho/river-assault-reimagined/tree/riverstorm-release/public/music

## Procedimento
1. Abra o link, selecione **Add file → Upload files**.
2. Selecione seus arquivos de áudio e conclua em **Commit changes**, na branch **riverstorm-release**.
3. Aguarde a conclusão dos workflows **RiverStorm - publicar novas musicas no navegador** e **RiverStorm - gerar EXE e APK a cada atualizacao**.
4. A playlist é atualizada automaticamente a partir de `music/catalog.json`, criado pelo build. O workflow bloqueia builds se alguma música enviada estiver ausente do pacote compilado.
5. Novos instaladores assinados são publicados em **Releases** do GitHub apenas depois que **Windows e Android** terminarem sem erros.

**Formatos aceitos:** `.opus`, `.ogg`, `.mp3`, `.m4a`, `.wav`. Prefira **MP3** (compatibilidade) ou **Opus** (arquivo menor). Limite por arquivo no build: 95 MiB. O envio pela interface do GitHub pode ter limites inferiores; para arquivos muito grandes, utilizar Git LFS NÃO garante inclusão do áudio e deve ser evitado sem pipeline especial.

**Nome recomendado:** `minha_musica_01.mp3`, sem caracteres especiais. O nome do arquivo (sem extensão) aparece automaticamente na playlist.

**Não sobrescreva:** `menu-lucidez.opus`, `track-01.opus` até `track-14.opus`: são arquivos canônicos já integrados, com trilha de abertura e música de chefe selecionadas pelo jogo.

**Links:**
- [Jogar no navegador](https://jorgenovojulho.github.io/river-assault-reimagined/premium-preview/)
- [Instaladores Windows e Android](https://github.com/JorgeNovoJulho/river-assault-reimagined/releases/latest)
- [Workflow de música na web](https://github.com/JorgeNovoJulho/river-assault-reimagined/actions/workflows/sync-web-preview.yml)
- [Workflow de instaladores automáticos](https://github.com/JorgeNovoJulho/river-assault-reimagined/actions/workflows/auto-native-release.yml)

A branch `riverstorm-release` deriva da tag oficial `v0.2.12` e preserva os 11 pilotos e os cenários da release. A branch experimental V15 permanece independente. Publique somente músicas para as quais você possui os direitos ou autorizações necessárias.
