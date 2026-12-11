-- Compromissos: colunas que só o servidor grava (revisão da v0.3.0, achado #7).
-- `google_event_id` e `origin` são da sincronização com o Google (Edge Functions, service_role). Gravados pela API,
-- um `google_event_id` com id de prazo (et…, sv…, rt…) faria a leitura do Google tratar o evento do prazo como
-- compromisso e a gravação sobrescrever ou apagar esse evento. `tenant_id` e `user_id` só valem na criação (o
-- RLS e o trigger check_appointment conferem o escritório e o dono).
-- O químico continua gravando o que a tela grava: no insert, escritório, dono e os campos do formulário; no update, os
-- campos do formulário, o status (feito, cancelado) e o registro do diário (action_id).
revoke insert, update on public.appointments from anon, authenticated;

grant insert (tenant_id, user_id, client_id, service_id, title, kind, notes, location, starts_at, ends_at, all_day, reminders)
  on public.appointments to authenticated;

grant update (client_id, service_id, title, kind, notes, location, starts_at, ends_at, all_day, reminders, status, action_id)
  on public.appointments to authenticated;
