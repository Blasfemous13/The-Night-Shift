# The Night Shift — Android (Capacitor)

Empacotamento Android do jogo para a Google Play Store, sem tocar na versão
web: o GitHub Pages continua a servir `index.html` da raiz do repo para os
testers, e o Capacitor embala uma cópia gerada desses mesmos ficheiros.

## Como está organizado

| Ficheiro | Para quê |
| --- | --- |
| `index.html`, `manifest.json`, `sw.js`, `icon*.svg` (raiz) | O jogo. Fonte de verdade única; é isto que o GitHub Pages serve. |
| `privacidade.html` (raiz) | Política de privacidade bilíngue (EN/PT), servida pelo GitHub Pages em https://blasfemous13.github.io/The-Night-Shift/privacidade.html — é este o URL para a Play Console. Não entra na app nem no precache do service worker. |
| `scripts/sync-www.mjs` | Copia os ficheiros do jogo para `www/` (apaga e recria a pasta). |
| `www/` | Cópia gerada para o Capacitor. Está no `.gitignore`; nunca editar à mão. |
| `capacitor.config.json` | Configuração Capacitor (`webDir: "www"`). |
| `package.json` | Dependências Capacitor + scripts `sync:www`, `cap:sync`, etc. |
| `docs/android-workflow.yml` | Workflow de build Android em CI, pronto a ativar (ver abaixo — falta um passo manual único). |
| `android/` | Projeto Android gerado pelo Capacitor. **Não está commitado**: é gerado em CI em cada build (é 100% gerado a partir da config e contém PNGs binários). Se um dia for commitado, o workflow passa a usá-lo tal como está. |

Fluxo de trabalho: editar o jogo na raiz → testar no Pages como até aqui →
quando for para build Android, o CI (ou `npm run cap:sync` local) copia para
`www/` e sincroniza para dentro do projeto Android. Se um dia o jogo ganhar
ficheiros novos na raiz (imagens, sons), adicioná-los à lista `ASSETS` em
`scripts/sync-www.mjs`, senão não entram na app. Nota: `prototipo3d.html`
**não** entra na app Android — a app v1 é só o jogo 2D (`index.html`), sem
anúncios nem compras, como diz a política de privacidade.

## ⚠️ Confirmar antes da primeira build de loja: `appId`

`capacitor.config.json` usa o `appId` **provisório** `com.thenightshift.game`.

O `appId` (package name) é a identidade permanente da app na Play Store:
**depois de publicar, não pode ser mudado** — mudar significa publicar uma
app nova, do zero, sem utilizadores nem reviews. Confirmar o `appId` final
antes do primeiro upload para a Play Console (como o `android/` é gerado em
CI a partir da config, basta mudar `capacitor.config.json` antes disso).

## Build em CI (GitHub Actions) — caminho recomendado

⚠️ **Ativação única (1 minuto, manual):** a integração GitHub do Muse não
tem permissão para criar ficheiros em `.github/workflows/` (a GitHub exige a
permissão `workflows`, separada), por isso o workflow está commitado como
template em `docs/android-workflow.yml`. Para o ativar, uma de duas opções:

- **Pela UI do GitHub:** abrir `docs/android-workflow.yml`, copiar o
  conteúdo, depois **Add file → Create new file**, nome
  `.github/workflows/android.yml`, colar e **Commit changes**; ou
- dar à app Muse a permissão de workflows nas definições da instalação
  GitHub e pedir ao Muse para o commitar.

Depois de ativado, o workflow **Android build** compila sem
precisar de Android Studio local: checkout → Node 22 → JDK 21 (o Capacitor 7
exige JDK 21) → `npm install` → sync `www/` → gera `android/`
(`npx cap add android`, ou `cap sync` se um dia estiver commitado) → ícones
launcher a partir de `icon.svg` (best effort) → Gradle
`assembleDebug bundleRelease` → artefacto descarregável.

Corre automaticamente em pushes para `main` que mexam no jogo/config, e pode
ser disparado à mão:

1. No GitHub, abrir o separador **Actions** do repo.
2. Clicar em **Android build** → **Run workflow**.
3. Confirmar `version_code` / `version_name` (ou deixar os defaults) →
   **Run workflow**. Esperar o run ficar verde.
4. Abrir o run → secção **Artifacts** no fundo → descarregar
   `the-night-shift-android-<versionName>-<versionCode>.zip`.

Dentro do zip: o APK debug (`app-debug.apk`, instalável diretamente num
telemóvel para testers internos) e o AAB release
(`app-release.aab` assinado, ou `app-release-unsigned.aab` enquanto não
houver secrets de assinatura — ver abaixo). Os artefactos ficam guardados
30 dias.

### Versões

- Em CI: os inputs do workflow — `version_code` (inteiro, **tem de aumentar
  em cada upload** para a Play Store, mesmo que o `version_name` não mude) e
  `version_name` (ex.: `8.7.8`, acompanhar a versão do jogo). O workflow
  escreve-os no `android/app/build.gradle` gerado. Atenção: em runs
  automáticos por push usam-se os defaults (`1` / `8.7.8`); para um upload
  real para a Play, disparar à mão com o `version_code` seguinte.
- Localmente: `versionCode` / `versionName` em `android/app/build.gradle`.

## Assinatura (keystore) — ler com atenção

A Play Store exige um Android App Bundle (`.aab`) assinado. Com o Play App
Signing (recomendado e predefinido), a Google guarda a **app signing key**
final (a que assina o que os utilizadores instalam) e tu assinas os uploads
com uma **upload key** tua. Se perderes a upload key, a Google pode
redefini-la via suporte (lento e chato); a app signing key está segura do
lado da Google. Vazar a upload key é o cenário mau: quem a tiver pode
assinar uploads como tu até ser revogada.

Gerar a upload key (uma vez, na tua máquina — precisa de JDK instalado, o
`keytool` vem com ele; o Android Studio também traz um):

```bash
keytool -genkeypair -v -keystore upload-keystore.jks \
  -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

- Escolher passwords fortes (da keystore e da chave; podem ser iguais) e
  guardar o `.jks` + passwords em **dois sítios seguros** (gestor de
  passwords + backup offline). Sem isto não há uploads novos até a Google
  redefinir a chave.
- **Nunca commitar** keystore nem passwords — o `.gitignore` já bloqueia
  `*.jks`, `*.keystore` e `keystore.properties`. Manter assim. A keystore
  também nunca vai para chats, emails ou issues.

### Assinatura em CI (secrets do GitHub Actions)

Para o workflow produzir um AAB **assinado** (uploadável para a Play), criar
estes secrets em **Settings → Secrets and variables → Actions → New
repository secret**:

| Secret | Valor |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | O ficheiro `upload-keystore.jks` codificado em base64 numa linha: `base64 -w0 upload-keystore.jks` (Linux) ou `base64 -i upload-keystore.jks` (macOS). |
| `ANDROID_KEYSTORE_PASSWORD` | Password da keystore. |
| `ANDROID_KEY_ALIAS` | Alias da chave (ex.: `upload`). |
| `ANDROID_KEY_PASSWORD` | Password da chave. |

Com os secrets presentes, o workflow descodifica a keystore só no runner
(nunca é commitada), injeta o `signingConfig` de release no
`build.gradle` gerado (passwords lidas de variáveis de ambiente) e o
artefacto passa a trazer `app-release.aab` assinado com a upload key. Sem
secrets, o AAB sai **unsigned** — serve para validar a build, não para a
Play. O APK debug é sempre instalável (assinado com a chave de debug).

## Build local (alternativa, com Android Studio)

Pré-requisitos: Node.js 20+, Android Studio recente (traz JDK e Android SDK;
aceitar as licenças do SDK no primeiro arranque) e conta Google Play Console
(taxa única de 25 USD — só para publicar, não é preciso para compilar).

```bash
npm install            # instala Capacitor; gera package-lock.json (commitar)
npm run android:add    # sync:www + npx cap add android  -> cria android/
npm run android:open   # abre o projeto no Android Studio
```

Build de teste: Run ▶ no Android Studio, ou
`npm run cap:sync && cd android && ./gradlew assembleDebug`
(APK em `android/app/build/outputs/apk/debug/`). Sempre que o jogo web
mudar: `npm run cap:sync` outra vez antes de compilar.

Build de release local: ligar a assinatura no Android Studio (Build →
Generate Signed App Bundle) ou via `signingConfigs` no `build.gradle` a ler
de `keystore.properties` (ficheiro local, ignorado pelo git), depois
`./gradlew bundleRelease` (AAB em
`android/app/build/outputs/bundle/release/`).

Se o `android/` local for um dia commitado (customizações reais: ícones
finais, config), o `.gitignore` já exclui build output, `local.properties`
e segredos — mas confirmar com `git status` que nenhum `.jks`/password
entra no commit.

## Antes de submeter à Play Store — checklist

- [ ] `appId` final confirmado (ver aviso acima)
- [ ] Keystore de upload gerada e guardada em dois sítios; secrets criados
      no GitHub Actions; AAB assinado produzido pelo workflow
- [ ] Conta Google Play Console criada (25 USD, taxa única)
- [ ] Ícones finais: o CI gera launcher icons a partir de `icon.svg`
      (best effort), mas a Play Store pede PNG 512×512 para a ficha e o
      adaptive icon deve ser validado num telemóvel. Gerar a partir de um
      PNG fonte 1024×1024 (ex.: `@capacitor/assets`) antes da submissão.
- [ ] Screenshots (telemóvel), descrição curta/longa EN e PT, categoria Jogos
- [x] Política de privacidade num URL público:
      https://blasfemous13.github.io/The-Night-Shift/privacidade.html
      (zero dados, sem anúncios nem compras na v1)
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

## O que isto NÃO faz

- Não altera nenhum ficheiro do jogo web nem o GitHub Pages (só acrescenta
  `privacidade.html` à raiz; `index.html`/`sw.js` ficam intactos, sem bump
  de versão).
- Não inclui `android/`, `node_modules/` nem `package-lock.json` — são
  gerados na máquina/runner de build com os comandos acima.
- Não cria conta Play Console nem keystore — isso é do Rafa (contas,
  gastos e segredos nunca entram no repo).
- iOS/App Store fica para depois (decisão: Play Store primeiro). Quando for,
  é `npx cap add ios` sobre esta mesma base, com Mac + Xcode.
