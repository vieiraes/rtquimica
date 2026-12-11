// Calendário da Agenda (Semana, Mês e Dia) com o FullCalendar (pacotes MIT). Carregado sob demanda (React.lazy): só
// quem abre /agenda baixa o calendário. O calendário trabalha em "UTC" com a data e a hora de parede de Brasília
// (src/lib/agenda.ts converte): assim o fuso é sempre o de Brasília, sem plugin de fuso e sem depender do computador.
import { useEffect, useRef } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin, { type DateClickArg, type EventResizeDoneArg } from "@fullcalendar/interaction";
import ptBr from "@fullcalendar/core/locales/pt-br";
import type { EventClickArg, EventContentArg, EventDropArg, EventInput } from "@fullcalendar/core";
import { Check } from "lucide-react";
import { horaDeBrasilia, somarDias, type ItemAgenda } from "../lib/agenda";

export type VisaoCalendario = "semana" | "mes" | "dia";

const VIEW: Record<VisaoCalendario, string> = { semana: "timeGridWeek", mes: "dayGridMonth", dia: "timeGridDay" };

/** Nova posição de um item arrastado: data e hora de parede em Brasília (fim exclusivo no dia inteiro) */
export interface Movimento { inicio: string; fim: string | null; diaInteiro: boolean }

const semZ = (s: string | null | undefined) => (s ? s.replace(/Z$/, "").slice(0, 19) : null);

/** Item da Agenda no formato do FullCalendar. No celular nada arrasta: o editable do evento vence o do calendário. */
function paraEvento(it: ItemAgenda, celular: boolean): EventInput {
  const arrastavel = it.arrastavel && !celular;
  return {
    id: it.id,
    title: it.titulo,
    start: it.inicio,
    // Dia inteiro: o FullCalendar quer o fim exclusivo (dia seguinte ao último)
    end: it.diaInteiro ? somarDias(it.fim, 1) : it.fim,
    allDay: it.diaInteiro,
    editable: arrastavel,
    durationEditable: arrastavel && it.tipo === "compromisso",
    classNames: ["ag-ev", `ag-${it.tipo}`, ...(it.vencido ? ["ag-vencido"] : []), ...(it.feito && it.tipo === "compromisso" ? ["ag-feito"] : [])],
    extendedProps: { item: it },
  };
}

function Conteudo({ event, timeText, view }: EventContentArg) {
  const it = event.extendedProps.item as ItemAgenda;
  const noMes = view.type === "dayGridMonth";
  return (
    <div className="ag-ev-conteudo" title={[it.titulo, it.detalhe].filter(Boolean).join("\n")}>
      {it.feito && it.tipo === "compromisso" && <Check size={12} aria-label="Feito" />}
      {!it.diaInteiro && timeText && <span className="ag-ev-hora">{timeText}</span>}
      <span className="ag-ev-titulo">{it.titulo}</span>
      {!noMes && !it.diaInteiro && it.detalhe && <span className="ag-ev-detalhe">{it.detalhe}</span>}
    </div>
  );
}

export default function CalendarioAgenda({ visao, dia, itens, celular, onClicar, onMover, onNovo }: {
  visao: VisaoCalendario;
  /** Dia de referência (AAAA-MM-DD) */
  dia: string;
  itens: ItemAgenda[];
  celular: boolean;
  onClicar: (item: ItemAgenda) => void;
  /** Devolve false para o calendário desfazer o movimento */
  onMover: (item: ItemAgenda, para: Movimento) => Promise<boolean>;
  /** Clique num espaço vazio: novo compromisso naquele dia (e hora, na Semana e no Dia) */
  onNovo: (dia: string, hora: string | null) => void;
}) {
  const ref = useRef<FullCalendar>(null);

  useEffect(() => {
    const api = ref.current?.getApi();
    if (!api) return;
    if (api.view.type !== VIEW[visao]) api.changeView(VIEW[visao], dia);
    else api.gotoDate(dia);
  }, [visao, dia]);

  const mover = async (info: EventDropArg | EventResizeDoneArg) => {
    const it = info.event.extendedProps.item as ItemAgenda;
    const ok = await onMover(it, { inicio: semZ(info.event.startStr) ?? it.inicio, fim: semZ(info.event.endStr), diaInteiro: info.event.allDay });
    if (!ok) info.revert();
  };

  return (
    <div className={`ag-calendario ag-visao-${visao}`}>
      <FullCalendar
        ref={ref}
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView={VIEW[visao]}
        initialDate={dia}
        headerToolbar={false}
        locale={ptBr}
        firstDay={0}
        timeZone="UTC"
        now={() => horaDeBrasilia(Date.now())}
        events={itens.map((it) => paraEvento(it, celular))}
        eventContent={(arg) => <Conteudo {...arg} />}
        eventClick={(info: EventClickArg) => { info.jsEvent.preventDefault(); onClicar(info.event.extendedProps.item as ItemAgenda); }}
        eventDrop={(info) => void mover(info)}
        eventResize={(info) => void mover(info)}
        // Prazo é sempre de dia inteiro: só o compromisso vai para um horário
        eventAllow={(span, ev) => span.allDay || (ev?.extendedProps.item as ItemAgenda | undefined)?.tipo === "compromisso"}
        dateClick={(info: DateClickArg) => onNovo(info.dateStr.slice(0, 10), info.allDay ? null : info.dateStr.slice(11, 16))}
        // Arrastar só com o mouse: no celular, mudar a data é pelo Editar (sem arrastar com o dedo, docs/UIUX.md §6 item 7)
        editable={!celular}
        eventStartEditable={!celular}
        eventDurationEditable={!celular}
        longPressDelay={celular ? 100000 : 1000}
        nowIndicator
        allDayText="Dia todo"
        dayMaxEvents={celular ? 2 : 4}
        moreLinkText={(n) => `+${n}`}
        slotDuration="00:30:00"
        slotLabelFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
        eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
        scrollTime="07:00:00"
        expandRows
        height={visao === "mes" ? "auto" : celular ? "calc(100vh - 250px)" : 680}
        dayHeaderFormat={visao === "mes" ? { weekday: "short" } : celular && visao === "semana" ? { weekday: "narrow", day: "numeric" } : { weekday: "short", day: "numeric" }}
        fixedWeekCount={false}
        displayEventEnd
      />
    </div>
  );
}
