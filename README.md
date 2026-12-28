# Agenda — caderno semanal

Agenda pessoal com cara de caderno de papel. A capa abre, as páginas viram e você risca o que fez.
É um PWA: dá para instalar no celular e no computador, e funciona sem internet.

O login e os dados ficam no Supabase, e cada aparelho guarda uma cópia para funcionar sem internet (veja [Banco de dados](#banco-de-dados-supabase)).

## O que tem

- **Livro aberto** (computador e tablet deitado), com duas formas de ver, trocadas pelas abas da esquerda ("Semana" e "Dias") ou em Ajustes:
  - **Semana**: a semana inteira em duas páginas (foco da semana e segunda a quarta à esquerda, quinta a domingo à direita).
  - **Dias**: um dia por página — segunda | terça, quarta | quinta, sexta | sábado e domingo dividindo a mesma folha.
- **Sem barra em cima do caderno**: navega-se pelas orelhas dos cantos, pela fitinha "hoje" e pelas abas. "Planejar" fica no cabeçalho da semana (e na página de segunda); "Revisar o dia" no contador do dia e no pé da página do dia.
- **Uma página por dia** (celular e tablet em pé): só o caderno na tela, com cabeçalho e semana impressos no alto da folha (toque num dia para ir até ele), divisórias coloridas na borda (Semana, Rotina, Ajustes), fitinha "hoje" e orelha no canto para virar.
- **Virar a página** arrastando o canto, pelas orelhas ou com as teclas ← → e PageUp/PageDown. A tecla H (ou a fitinha) vai para hoje.
- **Anotar escrevendo na próxima linha.** Enter anota e já deixa a linha seguinte pronta. Um horário no começo ou no fim do texto vira o horário da tarefa: `14h dentista`, `9h30 call`, `dentista às 15h`, e também com fim: `14h-15h reunião`, `reunião das 14h às 15h30`. Já "2h de estudo" fica como texto, porque é duração.
- **Feito ou não feito**: um toque na caixinha marca feito (riscado, com visto verde); o segundo marca não feito (X vermelho); o terceiro volta para a fazer. O que foi marcado como não feito deixa de ser pendente. Tocar na tarefa abre os detalhes: observação (dá para pôr mesmo depois de planejada), horário ou "sem horário", mudar o dia, apagar (com desfazer) e "Repetir todo dia".
- **Acabamento de agenda de presente** (*Ajustes → Caderno*):
  - 13 capas: couro com textura (vinho, marinho, oliva, caramelo, terracota, grafite, rosé), linho (sálvia, areia) e estampadas (Jardim, Céu de noite, Mármore, Kraft). O couro tem costura e cantoneiras de metal; todas têm o ano e uma moldura em folha de ouro.
  - Na capa, o nome gravado em dourado ou a etiqueta colada.
  - Desenhos de traço fino com aquarela nas páginas, em três temas (Botânico, Céu, Café) ou sem desenhos.
  - Uma frase por dia (na página do dia) e uma por semana. Dá para desligar.
  - Papel marfim, branco ou pólen, e bordas das folhas douradas.
- **Metas do ano** (divisória lilás): metas de "fiz ou não fiz" (ex.: tirar a CNH) ou com número (ex.: ler 12 livros, com + e −). Cada meta pode ficar em aberto, cumprida (✓ verde) ou não cumprida (✗ vermelho). Tem observação, progresso geral comparado com quanto do ano já passou e qualquer ano pelas setinhas (a página vira sozinha para o ano novo). Em janeiro, um bilhete (e notificação) lembra de anotar as metas do ano e de fechar as do ano anterior; dá para desligar em Ajustes. Entram no backup.
- **Balanço** (divisória rosada): por semana ou por mês, o % feito, quantas feitas, não feitas e pendentes, a sequência de dias com tudo feito, barras por dia, como foi cada rotina e o % feito por dia da semana.
- **Rotina**: tarefas que entram sozinhas nos dias escolhidos (todo dia, dias úteis, fim de semana ou os dias que você marcar). Em cada dia você risca ou pula a sua; a pulada sai da página daquele dia (com desfazer). "Parar a partir de hoje" mantém o histórico.
- **Revisão do dia**: no horário escolhido (20h por padrão), um bilhete na página mostra o que falta. Para cada coisa: riscar, passar para amanhã, pular (rotina) ou deixar.
- **Domingo de planejar**: todo domingo (18h por padrão), um lembrete para organizar a semana. Ele traz o que ficou pendente da semana anterior, o foco da semana e um resumo da rotina.
- **Avisos**: bilhetes (post-its) colados na agenda, o número de pendências no ícone do app e notificação do sistema quando a agenda está em segundo plano.
- **Ajustes**: cor da capa (6 opções), papel pautado, pontilhado ou quadriculado, "abrir direto" (pula a capa), backup em JSON (baixar e restaurar) e modo escuro automático.

## Rodar

Precisa de Node 20.19 ou mais novo (ou 22.12+).

```bash
npm install
npm run dev        # http://localhost:5173
```

Outros comandos:

```bash
npm run typecheck  # checagem de tipos
npm run build      # gera dist/ (com o service worker do PWA)
npm run preview    # serve o dist/ para testar o PWA e o modo offline
npm run icons      # gera de novo os ícones a partir de public/logo.svg
```

## Login com o Supabase

1. Crie um projeto no [Supabase](https://supabase.com).
2. Copie `.env.example` para `.env` e preencha com os valores de *Project Settings → API*:
   ```bash
   VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxx
   ```
   Em projetos antigos, use `VITE_SUPABASE_ANON_KEY`.
3. Em *Authentication → URL Configuration*, ponha o endereço do app em **Site URL** e em **Redirect URLs** (por exemplo `http://localhost:5173` e o endereço de produção). O link mágico, a confirmação de cadastro e o "esqueci a senha" voltam para esse endereço.
4. Rode as migrations do banco (veja abaixo).
5. Reinicie o `npm run dev`.

A etiqueta da capa ("esta agenda pertence a…") é onde você **entra**: e-mail e senha, link mágico ou "esqueci a senha". Em **"agenda nova? cadastre-se"** a capa se abre e mostra a primeira folha de **dados pessoais**, como nas agendas de papel: nome, e-mail, senha (repetida), a assinatura que vai se escrevendo e "em caso de perda, favor devolver a…". O nome do cadastro aparece na etiqueta da capa.

## Banco de dados (Supabase)

As tabelas ficam em `supabase/migrations/`, **um arquivo por mudança**, com a data no nome. Rode cada arquivo novo, na ordem do nome, no *SQL Editor* do Supabase (ou com `supabase db push`, se usar o CLI). Uma mudança no banco é sempre um arquivo novo; os que já rodaram não se editam.

| Tabela | O que guarda |
|---|---|
| `tasks` | tarefas do dia |
| `routines` | rotinas |
| `routine_entries` | como cada rotina ficou em cada dia |
| `week_notes` | foco da semana (pela segunda-feira) |
| `goals` | metas do ano |
| `user_state` | ajustes (`settings`) e estado dos avisos (`meta`), em JSON |

- **Cada pessoa só vê e altera as próprias linhas** (RLS com `auth.uid() = user_id`). Não há `delete`: apagar é marcar `deleted = true`, para o apagamento chegar aos outros aparelhos.
- **Vence a mudança mais nova** (`updated_at`, em ms). O próprio banco ignora uma versão mais antiga que a guardada (trigger `agenda_sync_guard`), então um aparelho que ficou offline não desfaz o que outro mudou depois.
- **`synced_at`** é a hora em que a linha chegou no servidor; é por ela que cada aparelho busca o que mudou desde a última vez.

### Sincronização

`src/sync/` liga o store local ao banco. O store (`src/store/agenda.ts`) continua sendo a fonte da tela; a sincronização observa as mudanças, guarda numa fila (no `localStorage`, por conta) e sobe para o Supabase. Na outra direção, busca o que mudou e aplica no store. O Realtime avisa quando outro aparelho mexeu em algo, e a agenda também busca ao voltar para a tela, ao reconectar e a cada 5 minutos.

Na primeira vez que uma conta entra num aparelho, o que já estava nele é juntado com o que está no banco (o mais novo de cada item vence). Em *Ajustes → Conta* aparece o estado da sincronização e o botão "Sincronizar".

### Modo local (sem Supabase)

Sem as variáveis no `.env`, a agenda funciona no **modo local**: o login e o cadastro são os mesmos, mas as contas ficam **só neste navegador** (a senha é guardada apenas como hash PBKDF2, nunca em texto). Cada conta tem a sua agenda. Não há envio de e-mail, então não existe "esqueci a senha" nem link mágico. A primeira conta criada no aparelho fica com a agenda que já estava aqui. Serve para usar e testar o app antes de configurar o Supabase; não é uma proteção forte, porque quem tem acesso ao navegador tem acesso aos dados.

## Instalar como app

- **Android / Chrome / Edge**: menu do navegador → *Instalar app* (o botão também aparece em Ajustes).
- **iPhone / iPad**: no Safari, *Compartilhar → Adicionar à Tela de Início*. No iOS, notificações só funcionam com o app instalado assim (iOS 16.4 ou mais novo).

Com o app instalado, um toque longo no ícone mostra os atalhos "Hoje", "Revisar o dia" e "Planejar a semana".

## Limitações

- **No modo local, os dados ficam só no aparelho** (no `localStorage`, separados por conta). Com o Supabase, eles sincronizam entre os aparelhos.
- **Avisos com o app fechado** ainda não chegam. Hoje a revisão do dia e o lembrete de domingo aparecem com a agenda aberta (no computador, também com a aba em segundo plano) ou assim que você a abre. No celular, o sistema pausa o app quando ele sai da tela, então o aviso só chega mesmo com o backend (Web Push).

## Próximos passos (backend)

1. ~~Tabelas no Supabase com RLS~~ (feito: `supabase/migrations/`).
2. ~~Sincronização entre aparelhos~~ (feito: `src/sync/`).
3. **Web Push**: chaves VAPID, uma tabela `push_subscriptions`, uma Edge Function que envia e o `pg_cron` disparando a revisão do dia e o domingo no horário de cada pessoa. O service worker já trata o `push` e o clique na notificação (`public/sw-notificacoes.js`).

## Estrutura

```
src/
  auth/AuthProvider.tsx    login (Supabase ou modo local)
  auth/localAccounts.ts    contas do modo local (só neste aparelho)
  store/                   dados (zustand + localStorage), itens do dia, navegação, estado da tela
  sync/                    sincronização com o Supabase (fila, busca, Realtime)
  features/
    cover/                 capa, etiqueta com o login e folha de dados pessoais (cadastro)
    book/                  caderno: motor de virar páginas (FlipBook), barra, abas, fitinha
    pages/                 páginas: semana, dia, visão da semana, rotina, ajustes
    tasks/                 linha da tarefa, linha de anotar, editor, rotina
    review/                revisão do dia, planejar a semana, lembretes, post-its
    ui/                    folha (sheet), caixinha de riscar, avisos (toast)
  lib/                     datas, horários no texto, relógio, notificações, PWA
  styles/                  CSS (sem framework): papel, capa, caderno, páginas, itens, folhas
supabase/
  migrations/              tabelas, RLS e Realtime (um arquivo por mudança, rodar na ordem)
public/
  sw-notificacoes.js       clique na notificação e push (carregado pelo service worker)
```
