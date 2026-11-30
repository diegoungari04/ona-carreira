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

# Seções do plano que só o mentor edita
MENTOR_ONLY_SECTIONS = ("program",)
PLAN_SECTIONS = ("profile", "mentor_info", "program", "compass", "starting_point", "ikigai", "fulfillment",
                 "vision", "canvas", "okrs", "obstacles", "strategies", "next_steps", "habits", "perfil", "book")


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
        "book": {"titulo": "", "dedicatoria": "", "epilogo": ""},
    }


def li(*texts):
    return [{"id": nid(), "texto": t} for t in texts]


def malu_plan() -> dict:
    """Primeira versão preenchida a partir da 'Jornada da Malu' (export do Notion)."""
    p = default_plan()
    p["profile"].update({"apelido": "Malu", "cidade": "Goiás", "cargo_atual": "Comercial",
                         "area": "Direito, políticas públicas e projetos culturais",
                         "sobre": "Formação jurídica, experiência com projetos culturais e políticas públicas. "
                                  "Em transição profissional, buscando uma direção entre advocacy, direito ambiental, "
                                  "terceiro setor, direito corporativo e outras possibilidades."})
    p["program"].update({"etapa": "T", "status": "concluído", "sessoes_previstas": 6,
                         "boas_vindas": "Malu, este espaço é seu para acompanhar sua transição profissional com clareza, "
                                        "autonomia e gentileza consigo mesma. Use-o para revisar objetivos, registrar "
                                        "aprendizados e escolher o próximo passo possível."})
    p["compass"].update({
        "frase": "Minha trajetória não é uma terra seca: é um terreno com repertório fértil que só precisa de cuidado para florescer.",
        "foco_mes": "Ler melhor os processos seletivos e direcionar as candidaturas.",
        "proximo_passo": "Comparar uma vaga de interesse com o currículo atual.",
        "lembrete": "A direção será construída por critérios e experimentos. Não precisa estar pronta antes do próximo passo.",
    })
    p["starting_point"] = {
        "conquistas": li(
            "Reconheceu que a formação jurídica pode ser usada em outras áreas e começou a romper com a ideia de uma única carreira jurídica.",
            "Mudou-se para Goiás para trabalhar com Comercial.",
            "Acumulou experiências com projetos culturais e políticas públicas.",
            "Demonstra grande capacidade de aprendizado e muita força para o trabalho."),
        "situacao": li(
            "Está frustrada com o trabalho atual e relata não gostar do que faz.",
            "Tem dificuldade para escolher uma direção entre advocacy, direito ambiental, terceiro setor, direito corporativo e outras possibilidades.",
            "Tem dificuldade para identificar vagas adequadas ao seu perfil e para narrar sua trajetória de forma coerente."),
    }
    p["vision"] = {
        "longo_prazo": li(
            "Promover trocas de conhecimento, possivelmente no ambiente acadêmico, dando aulas e fomentando debates.",
            "Alcançar autonomia profissional, de preferência sem depender de ambientes muito hierarquizados.",
            "Construir projetos e espaços de troca: criar um embrionário de projetos.",
            "Ter tranquilidade financeira, uma casa própria (de preferência no mato), liberdade para viajar e viver com mais calma."),
        "um_ano": li(
            "Entrar no mestrado no próximo ano.",
            "Criar uma rotina consistente de estudos e especializar-se em áreas que sustentem uma atuação autônoma.",
            "Ampliar experiências profissionais e entender onde aplicar melhor seus conhecimentos."),
    }
    p["ikigai"].update({
        "amo": li("Trocas de conhecimento e debates", "Projetos culturais", "Viver com calma, perto do mato"),
        "bom": li("Aprender rápido", "Força e constância para o trabalho", "Leitura jurídica e de políticas públicas"),
        "mundo": li("Políticas públicas mais justas", "Causas ambientais", "Fortalecimento do terceiro setor"),
        "pago": li("Advocacy e relações institucionais", "Direito ambiental", "Docência e pesquisa (após o mestrado)"),
        "sintese": "Usar a formação jurídica para causas públicas e ambientais, com espaço para ensinar e criar projetos.",
    })
    p["fulfillment"]["essenciais"] = {
        "sentido": {"nota": 3, "texto": "O trabalho comercial atual não conversa com as causas que me movem."},
        "fluxo": {"nota": 4, "texto": "Entro em fluxo quando estudo, debato e organizo projetos."},
        "liberdade": {"nota": 3, "texto": "Quero menos hierarquia e mais autonomia sobre o meu tempo."},
    }
    p["fulfillment"]["motivos"] = {"dinheiro": 6, "status": 2, "diferenca": 9, "paixao": 8, "talento": 7}
    p["fulfillment"]["valores"] = li("Autonomia", "Conhecimento compartilhado", "Calma", "Impacto público")
    p["fulfillment"]["eus_possiveis"] = [
        {"id": nid(), "nome": "Advocacy e relações institucionais", "atracao": 8, "evidencias": "Experiência com políticas públicas.", "proximo_teste": "Conversar com duas pessoas que atuam em advocacy."},
        {"id": nid(), "nome": "Direito ambiental", "atracao": 8, "evidencias": "Afinidade com causas ambientais.", "proximo_teste": "Mapear 5 vagas e comparar requisitos com o currículo."},
        {"id": nid(), "nome": "Terceiro setor", "atracao": 7, "evidencias": "Projetos culturais.", "proximo_teste": "Pesquisar oportunidades em sites de ONGs."},
        {"id": nid(), "nome": "Direito corporativo", "atracao": 4, "evidencias": "Formação jurídica.", "proximo_teste": "Avaliar se o ambiente combina com o desejo de autonomia."},
        {"id": nid(), "nome": "Docência e pesquisa", "atracao": 9, "evidencias": "Gosto por trocas de conhecimento.", "proximo_teste": "Preparar o projeto do mestrado."},
    ]
    p["canvas"].update({
        "problema": "Organizações e causas públicas precisam de quem traduza o jurídico para políticas, projetos e advocacy.",
        "publico": "Terceiro setor, organizações ambientais, projetos culturais e espaços acadêmicos.",
        "proposta": "Uma jurista que conecta direito, cultura e políticas públicas com energia para aprender e executar.",
        "solucao": "Pesquisa, articulação de projetos, leitura de políticas públicas, docência.",
        "canais": "LinkedIn, sites de vagas do terceiro setor, rede acadêmica, indicações.",
        "metricas": "Vagas analisadas por semana, candidaturas direcionadas, conversas com profissionais da área.",
        "vantagem": "Repertório diverso: jurídico, comercial, cultura e políticas públicas.",
        "custos": "Pouco tempo e energia por causa do trabalho atual e das tarefas de casa.",
        "receitas": "Emprego atual (transitório), futura atuação autônoma e acadêmica.",
    })
    p["okrs"] = [
        {"id": nid(), "objetivo": "Ler melhor os processos seletivos",
         "descricao": "Entender estilos de candidatura e avaliar se uma vaga realmente combina com seu perfil.",
         "krs": [{"id": nid(), "texto": "Analisar 10 vagas com o quadro de requisitos", "progresso": 60},
                 {"id": nid(), "texto": "Registrar quais requisitos já estão comprovados", "progresso": 40}]},
        {"id": nid(), "objetivo": "Direcionar as aplicações",
         "descricao": "Candidatar-se com mais intenção ao que se aproxima do objetivo profissional maior.",
         "krs": [{"id": nid(), "texto": "5 candidaturas alinhadas ao objetivo maior", "progresso": 40},
                 {"id": nid(), "texto": "Atualizar o LinkedIn com a nova narrativa", "progresso": 30}]},
        {"id": nid(), "objetivo": "Reconhecer vagas aderentes",
         "descricao": "Desenvolver critérios claros para identificar oportunidades adequadas.",
         "krs": [{"id": nid(), "texto": "Lista de 5 critérios de aderência escrita", "progresso": 70}]},
    ]
    p["obstacles"] = [
        {"id": nid(), "texto": "Storytelling profissional ainda pouco definido",
         "detalhe": "Dificuldade de se apresentar e transformar experiências diversas em uma narrativa compreensível."},
        {"id": nid(), "texto": "Pouco tempo para estudar",
         "detalhe": "Carreiras, vagas e referências teóricas ficam para depois; trabalho e tarefas de casa consomem energia."},
    ]
    p["strategies"] = [dict(it, feito=False) for it in li(
        "Trocar de emprego para recuperar tempo e energia.",
        "Consumir conteúdos sobre as carreiras de interesse.",
        "Traçar possibilidades de carreira e compará-las com evidências reais.",
        "Reservar 20 minutos por dia para uma leitura técnica.")]
    p["next_steps"] = [
        {"id": nid(), "texto": "Registrar quais requisitos já estão comprovados e quais precisam ser desenvolvidos.", "feito": False, "prazo": ""},
        {"id": nid(), "texto": "Reservar os próximos 20 minutos de estudo técnico.", "feito": False, "prazo": ""},
        {"id": nid(), "texto": "Comparar uma vaga de interesse com o currículo atual.", "feito": False, "prazo": ""},
        {"id": nid(), "texto": "Atualizar um elemento do LinkedIn alinhado à narrativa profissional desejada.", "feito": False, "prazo": ""},
    ]
    p["habits"] = [
        {"id": "h_leitura", "nome": "20 minutos de leitura técnica", "meta_semana": 5},
        {"id": "h_vagas", "nome": "Analisar uma vaga", "meta_semana": 2},
        {"id": "h_linkedin", "nome": "Cuidar do LinkedIn", "meta_semana": 1},
    ]
    p["book"] = {"titulo": "Jornada da Malu", "dedicatoria": "",
                 "epilogo": "A dúvida faz parte do processo. O objetivo é construir direção com ações práticas."}
    return p


def malu_entries() -> list:
    """(kind, data) para semear a jornada da Malu."""
    return [
        ("session", {"numero": 1, "etapa": "R", "titulo": "Realidade e objetivos", "data": "",
                     "foco": "Compreender a trajetória, definir visão de futuro e estabelecer objetivos para a transição profissional.",
                     "notas": "", "combinados": "", "avaliacao": None, "mentee_note": ""}),
        ("session", {"numero": 6, "etapa": "T", "titulo": "Retrospectiva e sustentação", "data": "",
                     "foco": "Avaliar o ciclo e definir como sustentar os avanços.",
                     "notas": "Os temas foram bem tratados e houve resultados positivos nos objetivos.",
                     "combinados": "Analisar melhor as vagas em comparação com o currículo, pesquisar oportunidades em outros sites e fortalecer o LinkedIn.",
                     "avaliacao": 8, "mentee_note": ""}),
        ("win", {"tipo": "aprendizado", "texto": "A formação jurídica cabe em muitos lugares além da carreira jurídica tradicional.", "data": ""}),
        ("win", {"tipo": "vitoria", "texto": "Fechou o ciclo de mentoria com objetivos e critérios claros para a transição.", "data": ""}),
        ("experiment", {"possibilidade": "Direito ambiental", "hipotese": "Meu repertório em políticas públicas é valorizado em vagas ambientais.",
                        "acao": "Comparar 5 vagas de direito ambiental com o meu currículo.", "metrica": "Quantos requisitos já comprovo em cada vaga.",
                        "aprendizado": "", "status": "em andamento"}),
        ("library", {"titulo": "Como encontrar o trabalho da sua vida (Roman Krznaric)", "tipo": "livro", "link": "", "status": "quero ler", "nota": ""}),
    ]
