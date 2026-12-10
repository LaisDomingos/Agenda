import { fromKey, type DateKey } from './dates'

/** Frases da agenda (escritas para ela). Uma por dia e uma por semana, sempre a mesma naquela data. */
export const QUOTES = [
  'Um passo de cada vez ainda é caminhar.',
  'Hoje é uma página em branco: escreva com calma.',
  'O que é feito com carinho dura mais.',
  'Devagar também se chega, e se chega bem.',
  'Faça o possível. O impossível pode esperar até amanhã.',
  'Pequenos riscos na lista, grandes mudanças no ano.',
  'Respire fundo. Tudo cabe na semana se você couber nela também.',
  'Não precisa ser perfeito, precisa ser seu.',
  'Descansar também está na lista.',
  'Coragem é começar mesmo sem saber o fim.',
  'Cuide do dia, e o ano cuida de si.',
  'O plano é um mapa, não uma prisão.',
  'Celebre o que já foi feito antes de olhar o que falta.',
  'Tem dias de florescer e dias de criar raiz.',
  'A constância vence a pressa.',
  'Seja gentil com quem está tentando: você também.',
  'O melhor momento para recomeçar é agora.',
  'Menos urgência, mais presença.',
  'Faça hoje algo de que o seu eu de amanhã vá gostar.',
  'Escolha três coisas. O resto é bônus.',
  'O caminho se faz caminhando, e anotando.',
  'Uma xícara de café, uma lista e muita vontade.',
  'O que importa merece um horário na agenda.',
  'Feito é melhor do que perfeito.',
  'Guarde espaço para o inesperado.',
  'Os dias comuns são onde a vida acontece.',
  'Sonho com data vira plano.',
  'Termine o dia agradecendo uma coisa pequena.',
  'Às vezes o mais produtivo é parar.',
  'Não existe atraso: existe o seu tempo.',
  'Plante hoje o que quer colher no fim do ano.',
  'Organizar a semana é um carinho no futuro.',
  'Ninguém risca tudo. Todo mundo risca alguma coisa.',
  'Mais leve, mais claro, mais seu.',
  'Que a semana tenha espaço para o que te faz bem.',
  'Disciplina é lembrar do que você quer.',
  'Toda grande meta começa com um quadradinho.',
  'O "não feito" também ensina.',
  'Um dia bom não precisa ser um dia cheio.',
  'Escreva, risque, recomece. Agenda é para isso.',
  'O tempo é seu: use com intenção.',
  'Hoje vale a pena.',
] as const

const dayIndex = (k: DateKey) => Math.floor(fromKey(k).getTime() / 86_400_000)

/** Frase do dia (muda todo dia, sem repetir em sequência). */
export const quoteOfDay = (k: DateKey) => QUOTES[((dayIndex(k) * 7) % QUOTES.length + QUOTES.length) % QUOTES.length]

/** Frase da semana (a partir da segunda-feira). */
export const quoteOfWeek = (week: DateKey) => QUOTES[((Math.floor(dayIndex(week) / 7) * 11 + 5) % QUOTES.length + QUOTES.length) % QUOTES.length]

/** Número estável para escolher um desenho por data. */
export const seedOf = (k: DateKey) => dayIndex(k)
