# The Night Shift — Android (Capacitor)

Empacotamento Android do jogo para a Google Play Store, sem tocar na versão
web: o GitHub Pages continua a servir `index.html` da raiz do repo para os
testers, e o Capacitor embala uma cópia gerada desses mesmos ficheiros.

## Como está organizado

| Ficheiro | Para quê |
| --- | --- |
| `index.html`, `manifest.json`, `sw.js`, `icon*.svg` (raiz) | O jogo. Fonte de verdade única; é isto que o GitHub Pages serve. |
| `scripts/sync-www.mjs` | Copia os ficheiros acima para `www/` (apaga e recria a pasta). |
| `www/` | Cópia gerada para o Capacitor. Está no `.gitignore`; nunca editar à mão. |
| `capacitor.config.json` | Configuração Capacitor (`webDir: "www"`). |
| `package.json` | Dependências Capacitor + scripts `sync:www`, `cap:sync`, etc. |
| `android/` | Projeto Android gerado pelo Capacitor. **Ainda não existe no repo** (ver abaixo). |

Fluxo de trabalho: editar o jogo na raiz → testar no Pages como até aqui →
quando for para build Android, `npm run cap:sync` copia para `www/` e
sincroniza para dentro do projeto Android. Se um dia o jogo ganhar ficheiros
novos na raiz (imagens, sons), adicioná-los à lista `ASSETS` em
`scripts/sync-www.mjs`, senão não entram na app.

## ⚠️ Confirmar antes da primeira build de loja: `appId`

`capacitor.config.json` usa o `appId` **provisório** `com.thenightshift.game`.

O `appId` (package name) é a identidade permanente da app na Play Store:
**depois de publicar, não pode ser mudado** — mudar significa publicar uma
app nova, do zero, sem utilizadores nem reviews. Confirmar o `appId` final
antes de gerar o projeto Android (`npx cap add android` grava-o em vários
sítios) e, no limite, antes do primeiro upload para a Play Console.

## Pré-requisitos (máquina de build)

- Node.js 20+ e npm
- Android Studio (versão recente) — traz o JDK e o Android SDK necessários;
  aceitar as licenças do SDK no primeiro arranque
- Conta Google Play Console (taxa única de 25 USD) — só para publicar,
  não é preciso para compilar/testar localmente

Alternativa sem Android Studio local: CI (ex.: GitHub Actions com JDK +
Android SDK) a correr os mesmos comandos Gradle. Ainda não está montado.

## Primeira vez: gerar o projeto Android

```bash
npm install            # instala Capacitor; gera package-lock.json (commitar)
npm run android:add    # sync:www + npx cap add android  -> cria android/
npm run android:open   # abre o projeto no Android Studio
```

A pasta `android/` gerada **não foi commitada neste scaffold** de propósito:
é grande, é 100% gerada a partir da config, e gerá-la sem Android Studio/JDK
para validar seria commitar às cegas. Depois de gerada e de a app correr num
emulador/telemóvel, **commitar o `android/`** (o `.gitignore` já exclui build
output, `local.properties` e segredos) — a partir daí ele passa a conter
customizações reais (ícones, versão, config de assinatura) que têm de ficar
versionadas.

## Build de teste (debug)

No Android Studio: Run ▶ num emulador ou telemóvel com depuração USB.
Ou por linha de comandos:

```bash
npm run cap:sync
cd android && ./gradlew assembleDebug
# APK em android/app/build/outputs/apk/debug/
```

Sempre que o jogo web mudar: `npm run cap:sync` outra vez antes de compilar.

## Versões

Em `android/app/build.gradle`: `versionName` (ex.: `"8.7.0"`, acompanhar a
versão do jogo) e `versionCode` (inteiro, **tem de aumentar em cada upload**
para a Play Store, mesmo que o `versionName` não mude).

## Assinatura (keystore) — ler com atenção

A Play Store exige um Android App Bundle (`.aab`) assinado. Com o Play App
Signing (recomendado e predefinido), a Google guarda a chave final e tu
assinas com uma *upload key*:

```bash
keytool -genkeypair -v -keystore upload-keystore.jks \
  -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

- **Guardar o `.jks` e as passwords em dois sítios seguros** (gestor de
  passwords + backup offline). Perder a upload key tem recuperação via
  suporte da Google, mas é lento e chato; vazar a chave é pior.
- **Nunca commitar** keystore nem passwords — o `.gitignore` já bloqueia
  `*.jks`, `*.keystore` e `keystore.properties`. Manter assim.
- Ligar a assinatura no Android Studio: Build → Generate Signed App Bundle,
  ou via `signingConfigs` no `build.gradle` a ler de `keystore.properties`
  (ficheiro local, ignorado pelo git).

## Build de release (AAB para a Play Store)

```bash
npm run cap:sync
cd android && ./gradlew bundleRelease
# AAB em android/app/build/outputs/bundle/release/
```

## Antes de submeter à Play Store — checklist

- [ ] `appId` final confirmado (ver aviso acima)
- [ ] Ícones Android: hoje só há SVG (`icon.svg`). A Play Store pede PNG
      512×512 e a app precisa de adaptive icon. Gerar a partir de um PNG
      fonte 1024×1024 (ex.: `@capacitor/assets`) depois de gerar `android/`.
- [ ] Screenshots (telemóvel), descrição curta/longa EN e PT, categoria Jogos
- [ ] Política de privacidade num URL público (obrigatória; pode viver no
      GitHub Pages). O jogo guarda dados só localmente — dizer isso mesmo.
- [ ] Questionário de classificação etária: declarar referências a álcool
      (é um jogo de cocktails) para não haver surpresas na review
- [ ] Formulário Data Safety (sem recolha de dados, se continuar assim)
- [ ] Contas pessoais novas na Play Console têm requisitos de teste fechado
      (testers durante um período mínimo) antes de produção — confirmar as
      regras atuais na consola ao criar a conta
- [ ] Testar a app instalada: arranque, save/load, offline, voltar atrás
      (botão back do Android), e que o service worker não interfere dentro
      do WebView (os assets já vão embebidos; se der problemas, condicionar
      o registo do SW a `http(s)` web)

## O que este scaffold NÃO faz

- Não altera nenhum ficheiro do jogo web nem o GitHub Pages.
- Não inclui `android/`, `node_modules/` nem `package-lock.json` — são
  gerados na máquina de build com os comandos acima.
- iOS/App Store fica para depois (decisão: Play Store primeiro). Quando for,
  é `npx cap add ios` sobre esta mesma base, com Mac + Xcode.
