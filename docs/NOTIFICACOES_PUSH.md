# Notificações push da Agenda

Fase 3 de `docs/PLANO_AGENDA.md` (decisão A5), **feita e publicada em produção em 11/12/2026 (versão 0.3.0)**. O químico ativa as notificações em cada aparelho (celular, computador, app instalado) e o RTQuímico avisa, perto da hora, os compromissos e os prazos da agenda, mesmo com o sistema fechado. Quem conecta a Google Agenda continua recebendo também os lembretes do Google (`docs/GOOGLE_AGENDA.md`): as duas coisas são independentes.

## Como funciona

| Peça | Papel |
|---|---|
| `supabase/migrations/20261211150000_notificacoes_push.sql` | Tabelas `push_subscriptions` (aparelhos), `push_preferences` (antecedência dos prazos) e `reminders_sent` (o que já foi avisado); RPC `register_push_subscription`; segredo do agendamento no Vault; `pg_cron` a cada 5 minutos. |
| `supabase/functions/lembretes-agenda` | Calcula o que venceu, manda o Web Push (VAPID) e anota em `reminders_sent`. Também responde ao "Enviar aviso de teste" do químico. `verify_jwt = false` (o agendamento chega sem JWT; o aviso de teste traz o JWT, conferido dentro da função). |
| `supabase/functions/_shared/lembretes.ts` | Regras puras: quais lembretes vencem agora, antecedências, fuso, texto do aviso, resumo. Testado em `src/lib/lembretes.test.ts`. |
| `supabase/functions/_shared/push.ts` | Lista dos serviços de push aceitos, 404/410 = inscrição vencida, comparação de segredo. |
| `public/sw.js` | `push` (mostra a notificação) e `notificationclick` (foca ou abre o app na rota do item). |
| `src/lib/notificacoes.ts` | Lado do navegador: suporte, permissão, inscrição, antecedência, aviso de teste. Registra o service worker na hora de ativar (inclusive em desenvolvimento, como `/sw.js?dev=1`: só push, sem cache). |
| `src/components/notificacoes.tsx` | Painel **Notificações** no Perfil (abaixo da Google Agenda) e o sino da Agenda, que abre o mesmo conteúdo numa janela. |
| `src/lib/agenda.ts` (`alvoDaUrl`) e `src/components/agenda.tsx` | O link do aviso, `/agenda?dia=AAAA-MM-DD&abrir=<item>`, mostra o dia e abre os detalhes do item. |

### Regras (RN-034 em `docs/VISAO_DE_PRODUTO.md`)

- **Compromisso:** avisa pelos lembretes do próprio compromisso (`appointments.reminders`: na hora, 15 min, 1 hora, 1 dia), só ao responsável, e só enquanto estiver agendado (feito ou cancelado não avisa).
- **Prazos do sistema** (prazo de etapa, prazo do serviço, fim de contrato, validade de proposta, fim da vigência da RT, comunicação ao CRQ, honorário a receber, carnê-leão): avisam com a antecedência que cada usuário escolhe (`push_preferences.deadline_offsets`): **no dia, às 8h**, 1, 3 e 7 dias antes; sem escolha, **1 dia antes**. Prazos do escritório avisam todos os químicos ativos do escritório; honorário e carnê-leão, só o próprio químico.
- **Dia inteiro** (todos os prazos e os compromissos de dia inteiro): o aviso sai às **8h de Brasília**; antecedência em minutos ou horas vira "no dia, às 8h".
- **Janela:** o aviso vale por 10 minutos depois do horário (o agendamento roda a cada 5). Item criado em cima da hora não dispara aviso que já passou; agendamento parado não solta aviso velho. O push guarda no navegador por 1 hora (TTL).
- **Sem repetir:** a chave do aviso é o item + o horário do disparo (`reminders_sent`, `unique (user_id, event_key, fire_at)`). Mudou a data do item, o disparo é outro e o aviso vale de novo. A reserva é gravada antes do envio (duas rodadas ao mesmo tempo não avisam duas vezes); se nenhum aparelho aceitou por erro de rede ou do serviço de push, a reserva é solta e a próxima rodada tenta de novo.
- **Resumo:** mais de 3 avisos na mesma rodada para a mesma pessoa viram uma notificação só ("5 lembretes da agenda"), que abre a Lista no dia.
- **Quem não recebe:** usuário inativo ou excluído, escritório arquivado ou pausado, quem não é químico.
- **Inscrição vencida:** o serviço de push respondeu 404 ou 410: a linha de `push_subscriptions` é apagada. O endereço da inscrição só é aceito se for de um serviço de push conhecido (FCM, Mozilla, Apple, Windows), por ser dado vindo do aparelho; no local vale qualquer http(s), para o servidor falso dos testes. Endereço fora da lista não é enviado nem apagado: fica no log da função (só o host) e o aviso de teste responde 422 com a mensagem para usar outro navegador.
- **Rodada grande:** as inscrições são lidas em páginas de 1000; 5 usuários são atendidos ao mesmo tempo; depois de 100 s a rodada não começa usuário novo (os que ficam entram na próxima, e o resumo conta em `adiados`). A fila começa num ponto diferente a cada rodada, para não serem sempre os mesmos que ficam para depois.
- **iPhone/iPad:** o push só funciona (iOS 16.4 ou mais novo) com o RTQuímico instalado na tela inicial; no Safari comum a tela explica o caminho.
- `reminders_sent` com mais de 30 dias é apagado a cada rodada.

## Chaves VAPID

A chave **pública** é pública (vai no bundle como `VITE_VAPID_PUBLIC_KEY` e nos secrets da função como `VAPID_PUBLIC_KEY`). A **privada** só existe nos secrets da função (remoto), no `.env.local` ignorado pelo git e no Vault do banco local. Nunca em arquivo versionado nem em migration. Local e produção usam **pares diferentes**: uma inscrição feita com a chave de um ambiente não vale no outro (a tela refaz a inscrição sozinha quando a chave muda).

### Local

```
node scripts/vapid.mjs            # gera o par (se ainda não houver), grava no .env.local e carrega no Vault do banco local
node scripts/vapid.mjs --so-vault # só recarrega o Vault (depois de "Resetar" no portal, que recria o banco)
```

O `.env.local` ganha `VITE_VAPID_PUBLIC_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT`. O Vite reinicia sozinho ao mudar o `.env.local`. A função lê os `VAPID_*` do ambiente e, se faltarem (o portal da infraestrutura-local só repassa as chaves listadas em `secrets.keys` do cartão), lê do Vault pela função `lembretes_config` (só `service_role`). Para não depender do Vault depois de cada Resetar, basta incluir `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT` na lista `secrets.keys` do RTQuímico no `catalogo.mjs` da infraestrutura-local (pendente: é outro repositório).

A function nova só é servida depois de reiniciar o serviço "Supabase · RTQuímico" no portal.

Testar à mão (o `sincrono` e o `agora` só valem com o segredo do agendamento):

```
SEGREDO=$(docker exec supabase_db_il-rtquimica psql -U postgres -tAc "select decrypted_secret from vault.decrypted_secrets where name='lembretes_agenda_reserva'")
curl -s -X POST http://127.0.0.1:57141/functions/v1/lembretes-agenda -H "x-rtquimico-reserva: $SEGREDO" -H 'content-type: application/json' \
  -d '{"acao":"reserva","sincrono":true,"agora":"2026-12-20T16:02:00Z"}'
```

Responde o resumo da rodada: `{"usuarios":1,"vencidos":1,"enviados":1,"aparelhos":1,"removidos":0,"falhas":0}`.

### Produção: passo a passo (feito em 11/12/2026; serve de referência para refazer)

Projeto Supabase `qbmocwoqkqazoclmxmsh`; os comandos usam o token da conta dona no ambiente do comando (a CLI desta máquina é de outra conta), como no restante do projeto.

1. **Gerar o par de produção** (não grava nada em arquivo): `node scripts/vapid.mjs --producao`. Guarde a privada onde o dono guarda os segredos.
2. **Secrets da função** no remoto:
   ```
   SUPABASE_ACCESS_TOKEN=<token> supabase secrets set --project-ref qbmocwoqkqazoclmxmsh \
     VAPID_PUBLIC_KEY=<pública> VAPID_PRIVATE_KEY=<privada> VAPID_SUBJECT=mailto:contato@appleads.com.br
   ```
3. **Front:** colocar a chave pública em `VITE_VAPID_PUBLIC_KEY=` no `.env.production` (hoje está vazia de propósito) antes do `npm run build`. Conferir depois, no bundle, que a chave do local (`grep -l "<pública do local>" dist/assets/*.js`) não vazou.
4. **Migration** `20261211150000_notificacoes_push` pela Management API (cada migration numa transação, com o registro em `supabase_migrations.schema_migrations`). Ela cria o segredo `lembretes_agenda_reserva` no Vault do remoto e agenda o `pg_cron`. **Pré-requisito:** o segredo `project_url` do Vault do remoto (`https://qbmocwoqkqazoclmxmsh.supabase.co`) — o mesmo da reserva da Google Agenda (`docs/GOOGLE_AGENDA.md`); sem ele o agendamento não faz nada.
5. **Deploy da função:** `SUPABASE_ACCESS_TOKEN=<token> supabase functions deploy lembretes-agenda --project-ref qbmocwoqkqazoclmxmsh --use-api` (o `verify_jwt = false` vem do `supabase/config.toml`).
6. **Hosting:** `npm run build && firebase deploy --only hosting` (o `public/sw.js` mudou: o navegador atualiza o service worker sozinho).
7. **Conferir:**
   - `select jobname, schedule, active from cron.job where jobname = 'lembretes-agenda';` (a cada 5 minutos);
   - depois de 5 a 10 minutos, `select status_code, content from net._http_response order by id desc limit 5;` deve ter `202`;
   - no app de produção: Perfil → **Notificações** → **Ativar notificações neste aparelho** → **Enviar aviso de teste**.
8. **Paridade:** apagar o objeto `PENDENTES` dos `VAPID_*` em `scripts/paridade-supabase.mjs` e rodar `npm run paridade` (precisa sair "Local e remoto iguais").

## Pendências e limites conhecidos

- O push chega pelo serviço de push do navegador (FCM no Chrome/Edge/Android, Apple no Safari). Brave exige "Usar serviços do Google para mensagens push" ligado; a tela mostra a mensagem genérica de serviço indisponível.
- Compromisso criado a menos de 1 hora do início não gera o aviso de "1 hora antes" (o horário já passou; a janela é de 10 minutos).
- Item de dia inteiro criado depois das 8h do próprio dia não gera o aviso "no dia".
- O toque na notificação com o app aberto navega sem recarregar; com o app fechado abre o endereço do item direto.
- Ao **sair** da conta, a linha do aparelho é apagada do banco (computador compartilhado: os avisos de quem saiu não chegam a quem usa depois); a inscrição do navegador fica e, no próximo login, `sincronizarInscricao()` (chamada em `src/App.tsx`) liga o aparelho a quem entrou. Se o aparelho fechar a aba sem sair, ele continua inscrito.
