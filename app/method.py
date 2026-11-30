"""
Conteúdo do método Onã de gestão de carreira.

Não é uma metodologia única: é uma costura de fontes.
- Arco ROCKET das sessões de mentoria (etapas editáveis pelo Master).
- Ikigai (o que amo, no que sou bom, o que o mundo precisa, pelo que posso ser pago).
- The School of Life / Roman Krznaric, "Como encontrar o trabalho da sua vida":
  os três essenciais (sentido, fluxo, liberdade), os cinco motivos clássicos de escolha
  de carreira, os "eus possíveis" e a ideia de agir antes de refletir (experimentos).
- Lean Growth Canvas adaptado para carreira, com ciclos de experimento
  (hipótese, ação, métrica, aprendizado).
"""
import uuid


def nid() -> str:
    return uuid.uuid4().hex[:10]


# Etapas do arco ROCKET (uma letra por sessão no formato padrão de 6 encontros).
DEFAULT_STAGES = [
    {"key": "R", "name": "Realidade", "desc": "Onde estou: trajetória, repertório, incômodos e o que está funcionando."},
    {"key": "O", "name": "Objetivos", "desc": "Para onde quero ir: visão de longo prazo, horizonte de 1 ano e objetivos do ciclo."},
    {"key": "C", "name": "Caminhos", "desc": "Quais são as possibilidades: eus possíveis, Ikigai e critérios de escolha."},
    {"key": "K", "name": "Conhecimento", "desc": "O que preciso saber e mostrar: competências, narrativa e evidências."},
    {"key": "E", "name": "Experimentos", "desc": "Testar antes de decidir: pequenas ações com hipótese, métrica e aprendizado."},
    {"key": "T", "name": "Transição", "desc": "Retrospectiva e sustentação: o que fica, os hábitos e o próximo ciclo."},
]

IKIGAI = [
    {"key": "amo", "name": "O que eu amo", "hint": "Atividades em que o tempo passa sem você perceber."},
    {"key": "bom", "name": "No que sou boa ou bom", "hint": "Talentos e competências que outras pessoas reconhecem em você."},
    {"key": "mundo", "name": "O que o mundo precisa", "hint": "Problemas e causas que você gostaria de ajudar a resolver."},
    {"key": "pago", "name": "Pelo que posso ser pago", "hint": "Onde existe mercado e remuneração para o que você oferece."},
]

# Krznaric: três essenciais do trabalho realizador
ESSENTIALS = [
    {"key": "sentido", "name": "Sentido", "hint": "O trabalho tem propósito, faz diferença e combina com seus valores?"},
    {"key": "fluxo", "name": "Fluxo", "hint": "Você entra em estado de concentração e usa seus talentos?"},
    {"key": "liberdade", "name": "Liberdade", "hint": "Você tem autonomia sobre como, quando e onde trabalha?"},
]

# Krznaric: os cinco motivos clássicos para escolher um trabalho (peso de 0 a 10)
MOTIVES = [
    {"key": "dinheiro", "name": "Ganhar dinheiro"},
    {"key": "status", "name": "Ter status e reconhecimento"},
    {"key": "diferenca", "name": "Fazer diferença"},
    {"key": "paixao", "name": "Seguir uma paixão"},
    {"key": "talento", "name": "Usar meus talentos"},
]

# Lean Growth Canvas adaptado para a carreira
CANVAS = [
    {"key": "problema", "name": "Problema", "hint": "Que dores ou necessidades você resolve para alguém?"},
    {"key": "publico", "name": "Para quem", "hint": "Empresas, áreas, pessoas ou causas que se beneficiam do seu trabalho."},
    {"key": "proposta", "name": "Proposta de valor", "hint": "Em uma frase: o que só você entrega desse jeito."},
    {"key": "solucao", "name": "Solução", "hint": "Competências, formatos e entregas que você oferece."},
    {"key": "canais", "name": "Canais", "hint": "Como as oportunidades chegam: LinkedIn, rede, indicação, academia, eventos."},
    {"key": "metricas", "name": "Métricas", "hint": "Como você vai saber que está avançando? Conversas, entrevistas, propostas."},
    {"key": "vantagem", "name": "Vantagem injusta", "hint": "O que é difícil de copiar na sua trajetória."},
    {"key": "custos", "name": "Custos", "hint": "Tempo, energia, dinheiro e renúncias que o caminho pede."},
    {"key": "receitas", "name": "Fontes de renda", "hint": "De onde vem (ou virá) a sua remuneração."},
]

# Arquétipos do Teste de Perfil Ungari (perfil.ungariconsultoria.com)
ARCHETYPES = [
    {"id": "iara", "name": "Iara", "emoji": "🌊"},
    {"id": "capitu", "name": "Capitu", "emoji": "🏹"},
    {"id": "macunaima", "name": "Macunaíma", "emoji": "✨"},
    {"id": "malasartes", "name": "Pedro Malasartes", "emoji": "⚡"},
    {"id": "saci", "name": "Saci Pererê", "emoji": "🌀"},
    {"id": "curupira", "name": "Curupira", "emoji": "🌿"},
    {"id": "boitata", "name": "Boitatá", "emoji": "🔥"},
    {"id": "boto", "name": "Boto", "emoji": "🌸"},
    {"id": "mula", "name": "Mula-sem-Cabeça", "emoji": "🌙"},
    {"id": "cuca", "name": "Cuca", "emoji": "🦎"},
    {"id": "benzedeira", "name": "A Benzedeira", "emoji": "🌺"},
    {"id": "maria_moura", "name": "Maria Moura", "emoji": "⚔️"},
]

ENTRY_KINDS = ("checkin", "session", "win", "library", "habit_mark", "experiment")
# No Mapa Onã, "experiment" é o passo do Ritmo: {acao, hipotese, aprendizado, prazo, status: a fazer | fazendo | feito}

# Seções do plano que só o mentor edita
MENTOR_ONLY_SECTIONS = ("program",)
PLAN_SECTIONS = ("raiz", "rumo", "rota", "profile", "mentor_info", "program", "compass", "starting_point", "ikigai", "fulfillment",
                 "vision", "canvas", "okrs", "obstacles", "strategies", "next_steps", "habits", "perfil", "ancoras", "book")


def default_plan() -> dict:
    return {
        "profile": {"apelido": "", "telefone": "", "cidade": "", "linkedin": "", "cargo_atual": "", "area": "", "sobre": ""},
        "mentor_info": {"nome": "Diego Ungari", "email": "diego@ungariconsultoria.com", "telefone": "(12) 99641-0804", "observacoes": ""},
        "program": {"nome": "Onã · Seu caminho para o equilíbrio", "inicio": "", "fim": "", "etapa": "R",
                    "sessoes_previstas": 6, "status": "em andamento", "boas_vindas": ""},
        "compass": {"frase": "", "foco_mes": "", "proximo_passo": "", "lembrete": ""},
        "starting_point": {"conquistas": [], "situacao": []},
        "ikigai": {"amo": [], "bom": [], "mundo": [], "pago": [], "sintese": ""},
        "fulfillment": {
            "essenciais": {k["key"]: {"nota": 5, "texto": ""} for k in ESSENTIALS},
            "motivos": {k["key"]: 5 for k in MOTIVES},
            "valores": [],
            "eus_possiveis": [],
        },
        "vision": {"longo_prazo": [], "um_ano": []},
        "canvas": {k["key"]: "" for k in CANVAS},
        "okrs": [],
        "obstacles": [],
        "strategies": [],
        "next_steps": [],
        "habits": [],
        "perfil": None,
        "ancoras": None,
        "book": {"titulo": "", "dedicatoria": "", "epilogo": ""},
    }


# ─── Âncoras de carreira (Edgar Schein, 8 âncoras) ───────────────────────────
# Perguntas e textos escritos pela Ungari, inspirados no conceito de Schein.
# Não reproduzem o questionário original (Career Orientations Inventory), que tem direitos autorais.

ANCHORS = [
    {"key": "tf", "name": "Competência técnica", "short": "Ser referência no que faz",
     "desc": "Você se realiza dominando um assunto e sendo reconhecido pela qualidade do que entrega. O cargo importa menos do que a profundidade.",
     "busca": "Desafios técnicos, autonomia para fazer bem feito, trilha de especialista e reconhecimento entre pares.",
     "atencao": "Promoções para gestão podem afastar você do que gosta. Avalie se a mudança de papel faz sentido antes de aceitar."},
    {"key": "gg", "name": "Gestão", "short": "Responder por resultados amplos",
     "desc": "Você quer integrar pessoas e áreas, decidir e responder pelo resultado de um todo. Especialização é meio, não fim.",
     "busca": "Escopo crescente, equipes, decisões com impacto e caminho claro para posições de liderança.",
     "atencao": "Papéis muito técnicos ou sem perspectiva de crescimento tendem a frustrar."},
    {"key": "au", "name": "Autonomia", "short": "Fazer do seu jeito",
     "desc": "Liberdade para definir como, quando e onde trabalhar é central. Regras rígidas pesam mais em você do que na maioria.",
     "busca": "Projetos com metas claras e liberdade de método, consultoria, trabalho independente ou remoto.",
     "atencao": "Ambientes muito hierarquizados e com microgestão drenam a sua energia."},
    {"key": "se", "name": "Segurança", "short": "Estabilidade e previsibilidade",
     "desc": "Saber o que vem pela frente traz tranquilidade para viver e planejar. Você valoriza vínculos duradouros e renda garantida.",
     "busca": "Organizações sólidas, benefícios, carreira estruturada e clareza sobre o futuro.",
     "atencao": "Mudanças bruscas e apostas arriscadas cobram um preço alto. Planeje transições em etapas."},
    {"key": "ce", "name": "Criatividade empreendedora", "short": "Criar algo que seja seu",
     "desc": "Você quer construir: um negócio, um produto, um projeto com a sua marca. Ver a ideia ganhar vida é o que mais realiza.",
     "busca": "Espaço para criar, risco calculado, projetos novos e, em algum momento, um empreendimento próprio.",
     "atencao": "Rotinas repetitivas e sem espaço para inovar fazem você perder o interesse rápido."},
    {"key": "sv", "name": "Causa", "short": "Trabalho com propósito",
     "desc": "O trabalho precisa estar alinhado aos seus valores e melhorar algo no mundo ou na vida das pessoas.",
     "busca": "Organizações com propósito claro, impacto social ou ambiental, papéis em que você ajuda diretamente.",
     "atencao": "Oportunidades atraentes que conflitam com seus valores costumam cobrar a conta mais tarde."},
    {"key": "dp", "name": "Desafio", "short": "Vencer o difícil",
     "desc": "Problemas complexos, competição e metas ambiciosas são o seu combustível. Quando fica fácil, perde a graça.",
     "busca": "Projetos difíceis, variedade, metas desafiadoras e ambientes de alto desempenho.",
     "atencao": "O tédio é o seu maior risco. Cuidado também para não transformar tudo em competição."},
    {"key": "ev", "name": "Estilo de vida", "short": "Trabalho que cabe na vida",
     "desc": "Carreira, família, saúde e tempo livre precisam se encaixar. Você escolhe o trabalho a partir da vida, não o contrário.",
     "busca": "Flexibilidade de horário e local, políticas de bem-estar, respeito aos limites pessoais.",
     "atencao": "Ofertas que exigem disponibilidade total ou mudanças constantes tendem a desequilibrar o resto."},
]

ANCHOR_ITEMS = [
    ("tf", "Quero ser referência na minha especialidade, mais do que ter um cargo alto."),
    ("gg", "Quero chegar a uma posição em que eu responda pelo resultado de uma área inteira."),
    ("au", "Prefiro definir meus próprios horários, métodos e prioridades."),
    ("se", "Saber que meu emprego e minha renda estão garantidos é muito importante para mim."),
    ("ce", "Sonho em criar algo que seja meu: um negócio, um produto, um projeto."),
    ("sv", "Preciso sentir que meu trabalho melhora a vida das pessoas ou o mundo."),
    ("dp", "Problemas que parecem impossíveis são os que mais me atraem."),
    ("ev", "Meu trabalho precisa caber na minha vida pessoal, e não o contrário."),
    ("tf", "Aprofundar meu conhecimento numa área me satisfaz mais do que ampliar meu escopo."),
    ("gg", "Coordenar pessoas e integrar o trabalho de várias equipes me motiva."),
    ("au", "Regras e controles rígidos tiram a minha vontade de trabalhar."),
    ("se", "Prefiro uma organização sólida e previsível a uma com muito risco."),
    ("ce", "Ver uma ideia minha virar realidade me realiza mais do que qualquer cargo."),
    ("sv", "Recusaria uma oferta que entrasse em conflito com meus valores."),
    ("dp", "Quando o trabalho fica fácil demais, perco o interesse."),
    ("ev", "Flexibilidade de horário e de local pesa mais para mim do que uma promoção."),
    ("tf", "Recusaria uma promoção que me afastasse do trabalho técnico de que gosto."),
    ("gg", "Tomar decisões difíceis que afetam muita gente me dá energia."),
    ("au", "Aceitaria ganhar menos para ter mais liberdade sobre como trabalho."),
    ("se", "Benefícios e estabilidade pesam muito nas minhas escolhas de trabalho."),
    ("ce", "Topo correr riscos para construir algo novo."),
    ("sv", "Uma causa que me mobiliza vale mais do que um salário maior."),
    ("dp", "Competir e superar metas ambiciosas me motiva."),
    ("ev", "Recusaria uma oportunidade que me tirasse o tempo com quem eu amo."),
    ("tf", "Gosto quando me procuram justamente porque domino o assunto."),
    ("gg", "Me vejo no futuro liderando um negócio ou uma grande área."),
    ("au", "Me imagino trabalhando por conta própria, em consultoria ou projetos independentes."),
    ("se", "Mudanças frequentes de cidade ou de empresa me deixam desconfortável."),
    ("ce", "Penso com frequência em oportunidades de negócio."),
    ("sv", "Me realizo quando ajudo alguém a resolver um problema real."),
    ("dp", "Busco situações que testem os meus limites."),
    ("ev", "Busco uma carreira que equilibre trabalho, saúde e vida pessoal."),
]
ANCHOR_SCALE = ["Nada a ver comigo", "Pouco", "Às vezes", "Com frequência", "Muito", "Tudo a ver comigo"]
ANCHOR_BONUS = 4   # pontos extras para as 3 frases que a pessoa destaca (como no método de Schein)


def score_anchors(respostas: dict, destaques: list) -> dict:
    tot = {a["key"]: 0.0 for a in ANCHORS}
    cnt = {a["key"]: 0 for a in ANCHORS}
    for i, (k, _) in enumerate(ANCHOR_ITEMS):
        v = respostas.get(str(i))
        if isinstance(v, (int, float)) and 1 <= v <= 6:
            tot[k] += v + (ANCHOR_BONUS if str(i) in [str(d) for d in destaques[:3]] else 0)
            cnt[k] += 1
    return {k: round(tot[k] / cnt[k], 2) if cnt[k] else 0 for k in tot}


# ─── Mapa Onã (método proprietário em 4 movimentos) ───────────────────────────
# RAIZ quem eu sou · RUMO para onde vou · ROTA por onde · RITMO como eu avanço.
# Costura das fontes: âncoras (Schein) na Raiz; essenciais de Krznaric + vida no Rumo;
# eus possíveis (Krznaric) avaliados pelas lentes do Ikigai na Rota, com o essencial do
# Lean Canvas; metas, experimentos (Lean) e hábitos no Ritmo.

MAP = [
    {"key": "raiz", "name": "Raiz", "q": "Quem eu sou", "desc": "Repertório, momento e o que você não abre mão."},
    {"key": "rumo", "name": "Rumo", "q": "Para onde vou", "desc": "Visão, horizonte de 1 ano e o termômetro do equilíbrio."},
    {"key": "rota", "name": "Rota", "q": "Por onde", "desc": "Caminhos possíveis, aderência e a rota principal."},
    {"key": "ritmo", "name": "Ritmo", "q": "Como eu avanço", "desc": "Metas do ciclo, passos, hábitos e vitórias."},
]

EQUILIBRIO = [
    {"key": "sentido", "name": "Sentido", "hint": "O trabalho combina com seus valores e faz diferença?"},
    {"key": "fluxo", "name": "Fluxo", "hint": "Você usa seus talentos e entra em concentração?"},
    {"key": "liberdade", "name": "Liberdade", "hint": "Você tem autonomia sobre como, quando e onde trabalha?"},
    {"key": "vida", "name": "Vida", "hint": "Sobra tempo e energia para saúde, afetos e descanso?"},
]

LENTES = [
    {"key": "move", "name": "Me move", "hint": "Eu gostaria de fazer isso todo dia."},
    {"key": "sei", "name": "Sei fazer", "hint": "Tenho ou consigo construir as competências."},
    {"key": "precisa", "name": "Alguém precisa", "hint": "Resolve um problema real de alguém."},
    {"key": "paga", "name": "Paga as contas", "hint": "Existe mercado e remuneração suficiente."},
    {"key": "ancoras", "name": "Respeita minhas âncoras", "hint": "Combina com o que eu não abro mão."},
]

MAP_VERSION = 2


def empty_map() -> dict:
    return {
        "raiz": {"repertorio": [], "momento": [], "nao_abro_mao": ""},
        "rumo": {"visao": "", "um_ano": "", "equilibrio": {e["key"]: {"nota": 5, "texto": ""} for e in EQUILIBRIO}},
        "rota": {"caminhos": [], "proposta": {"valor": "", "para_quem": "", "canais": ""}},
        "mapa_v": MAP_VERSION,
    }


def migrate_to_map(p: dict):
    """Converte um plano antigo (abas separadas) para o Mapa Onã. Devolve (plano, passos) onde
    passos são experimentos a criar a partir de próximos passos e estratégias."""
    if p.get("mapa_v") == MAP_VERSION:
        return p, []
    new = empty_map()
    sp = p.get("starting_point") or {}
    new["raiz"]["repertorio"] = list(sp.get("conquistas") or [])
    new["raiz"]["momento"] = list(sp.get("situacao") or []) + [
        {"id": o.get("id") or nid(), "texto": o.get("texto", "") + (f": {o['detalhe']}" if o.get("detalhe") else "")}
        for o in (p.get("obstacles") or [])]
    v = p.get("vision") or {}
    new["rumo"]["visao"] = "\n".join(i.get("texto", "") for i in v.get("longo_prazo") or [])
    new["rumo"]["um_ano"] = "\n".join(i.get("texto", "") for i in v.get("um_ano") or [])
    f = p.get("fulfillment") or {}
    for k in ("sentido", "fluxo", "liberdade"):
        if k in (f.get("essenciais") or {}):
            new["rumo"]["equilibrio"][k] = f["essenciais"][k]
    eus = sorted(f.get("eus_possiveis") or [], key=lambda e: -(e.get("atracao") or 0))[:3]
    for i, e in enumerate(eus):
        notas = "; ".join(x for x in [e.get("evidencias", ""), ("Próximo teste: " + e["proximo_teste"]) if e.get("proximo_teste") else ""] if x)
        new["rota"]["caminhos"].append({"id": e.get("id") or nid(), "nome": e.get("nome", ""),
                                        "lentes": {"move": e.get("atracao", 5), "sei": 5, "precisa": 5, "paga": 5, "ancoras": 5},
                                        "notas": notas, "principal": i == 0})
    cv = p.get("canvas") or {}
    new["rota"]["proposta"] = {"valor": cv.get("proposta", ""), "para_quem": cv.get("publico", ""), "canais": cv.get("canais", "")}
    passos = []
    for s in (p.get("next_steps") or []):
        passos.append({"acao": s.get("texto", ""), "hipotese": "", "aprendizado": "", "prazo": s.get("prazo", ""),
                       "status": "feito" if s.get("feito") else "a fazer"})
    for s in (p.get("strategies") or []):
        passos.append({"acao": s.get("texto", ""), "hipotese": "", "aprendizado": "", "prazo": "",
                       "status": "feito" if s.get("feito") else "a fazer"})
    p.update(new)
    p["okrs"] = (p.get("okrs") or [])[:3]
    return p, passos
